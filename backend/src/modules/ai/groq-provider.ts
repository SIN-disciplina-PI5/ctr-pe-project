import {
  APIError,
  APIConnectionTimeoutError,
  APIUserAbortError,
  Groq,
} from "groq-sdk";
import { z, type output, type ZodType } from "zod";
import {
  LlmProviderError,
  type LlmObservation,
  type LlmObserver,
  type LlmProvider,
  type LlmProviderErrorCode,
  type LlmProviderErrorMetadata,
  type StructuredGenerationRequest,
  type StructuredGenerationResult,
} from "./llm-provider.js";
import type { LlmRequestLimiter } from "./llm-request-limiter.js";

type GroqClient = Pick<Groq, "chat">;

export interface GroqProviderOptions {
  readonly apiKey: string;
  readonly model: string;
  readonly timeoutMs: number;
  readonly client?: GroqClient;
  readonly observer?: LlmObserver;
  readonly now?: () => number;
  readonly limiter?: LlmRequestLimiter;
  readonly transientRetries?: number;
  readonly retryBaseDelayMs?: number;
  readonly retryMaxDelayMs?: number;
  readonly sleep?: (delayMs: number) => Promise<void>;
}

const ERROR_MESSAGES: Record<LlmProviderErrorCode, string> = {
  TIMEOUT: "O provedor de IA excedeu o tempo limite.",
  RATE_LIMITED:
    "O serviço de IA está temporariamente ocupado. Aguarde um pouco e tente novamente.",
  EMPTY_RESPONSE: "O provedor de IA retornou uma resposta vazia.",
  INVALID_RESPONSE: "O provedor de IA retornou uma resposta inválida.",
  PROVIDER_ERROR: "Não foi possível obter resposta do provedor de IA.",
};

function classifyError(error: unknown): LlmProviderErrorCode {
  if (error instanceof LlmProviderError) return error.code;
  if (error instanceof APIError && error.status === 429) {
    return "RATE_LIMITED";
  }
  if (
    error instanceof APIConnectionTimeoutError ||
    error instanceof APIUserAbortError
  ) {
    return "TIMEOUT";
  }
  if (error instanceof SyntaxError || error instanceof z.ZodError) {
    return "INVALID_RESPONSE";
  }
  return "PROVIDER_ERROR";
}

function headerValue(headers: Headers | undefined, name: string): string | null {
  return headers?.get(name) ?? null;
}

function retryAfterMs(headers: Headers | undefined): number | null {
  const millisecondsValue = headerValue(headers, "retry-after-ms");
  if (millisecondsValue !== null) {
    const milliseconds = Number(millisecondsValue);
    if (Number.isFinite(milliseconds) && milliseconds >= 0) return milliseconds;
  }

  const value = headerValue(headers, "retry-after");
  if (!value) return null;

  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1_000;

  const date = Date.parse(value);
  return Number.isNaN(date) ? null : Math.max(0, date - Date.now());
}

function errorTypeOf(error: APIError): string | null {
  const body = error.error;
  if (!body || typeof body !== "object") return error.name || null;

  const directType = (body as Record<string, unknown>)["type"];
  if (typeof directType === "string") return directType;

  const nestedError = (body as Record<string, unknown>)["error"];
  if (nestedError && typeof nestedError === "object") {
    const nestedType = (nestedError as Record<string, unknown>)["type"];
    if (typeof nestedType === "string") return nestedType;
  }

  return error.name || null;
}

function providerMetadataOf(error: unknown): LlmProviderErrorMetadata | null {
  if (error instanceof LlmProviderError) return error.providerMetadata;
  if (!(error instanceof APIError)) return null;

  const headers = error.headers;
  return {
    statusCode: error.status ?? null,
    errorType: errorTypeOf(error),
    requestId:
      headerValue(headers, "x-request-id") ??
      headerValue(headers, "request-id"),
    retryAfterMs: retryAfterMs(headers),
    rateLimitLimitRequests: headerValue(
      headers,
      "x-ratelimit-limit-requests",
    ),
    rateLimitLimitTokens: headerValue(headers, "x-ratelimit-limit-tokens"),
    rateLimitRemainingRequests: headerValue(
      headers,
      "x-ratelimit-remaining-requests",
    ),
    rateLimitRemainingTokens: headerValue(
      headers,
      "x-ratelimit-remaining-tokens",
    ),
    rateLimitResetRequests: headerValue(
      headers,
      "x-ratelimit-reset-requests",
    ),
    rateLimitResetTokens: headerValue(headers, "x-ratelimit-reset-tokens"),
  };
}

function isTransientError(error: unknown): boolean {
  if (
    error instanceof APIConnectionTimeoutError ||
    error instanceof APIUserAbortError
  ) {
    return true;
  }
  if (!(error instanceof APIError)) return false;
  return error.status === 429 || (error.status !== undefined && error.status >= 500);
}

function defaultSleep(delayMs: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, delayMs));
}

function normalizeJsonSchemaForGroq<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(normalizeJsonSchemaForGroq) as T;
  }
  if (value === null || typeof value !== "object") return value;

  return Object.fromEntries(
    Object.entries(value).map(([key, nestedValue]) => [
      key === "oneOf" ? "anyOf" : key,
      normalizeJsonSchemaForGroq(nestedValue),
    ]),
  ) as T;
}

function prepareJsonSchemaForGroq<T>(value: T): {
  readonly schema: T;
  readonly usesEnvelope: boolean;
} {
  const normalized = normalizeJsonSchemaForGroq(value);
  if (
    normalized !== null &&
    typeof normalized === "object" &&
    !Array.isArray(normalized)
  ) {
    const root = normalized as Record<string, unknown>;
    const hasUnsupportedRootComposition = [
      "anyOf",
      "oneOf",
      "enum",
      "not",
    ].some((keyword) => keyword in root);

    if (root["type"] === "object" && !hasUnsupportedRootComposition) {
      return { schema: normalized, usesEnvelope: false };
    }

    const { $schema, $defs, ...innerSchema } = root;
    return {
      schema: {
        ...($schema === undefined ? {} : { $schema }),
        ...($defs === undefined ? {} : { $defs }),
        type: "object",
        properties: { result: innerSchema },
        required: ["result"],
        additionalProperties: false,
      } as unknown as T,
      usesEnvelope: true,
    };
  }

  return {
    schema: {
      type: "object",
      properties: { result: normalized },
      required: ["result"],
      additionalProperties: false,
    } as unknown as T,
    usesEnvelope: true,
  };
}

export class GroqProvider implements LlmProvider {
  private readonly client: GroqClient;
  private readonly observer: LlmObserver | undefined;
  private readonly now: () => number;
  private readonly limiter: LlmRequestLimiter | undefined;
  private readonly transientRetries: number;
  private readonly retryBaseDelayMs: number;
  private readonly retryMaxDelayMs: number;
  private readonly sleep: (delayMs: number) => Promise<void>;

  constructor(private readonly options: GroqProviderOptions) {
    if (!options.apiKey.trim()) {
      throw new Error("GROQ_API_KEY não definida.");
    }
    if (!options.model.trim()) {
      throw new Error("GROQ_MODEL não definido.");
    }
    if (!Number.isInteger(options.timeoutMs) || options.timeoutMs <= 0) {
      throw new Error("O timeout do provedor deve ser um inteiro positivo.");
    }
    if (
      options.transientRetries !== undefined &&
      (!Number.isInteger(options.transientRetries) || options.transientRetries < 0)
    ) {
      throw new Error("A quantidade de retries deve ser um inteiro não negativo.");
    }

    this.client =
      options.client ??
      new Groq({
        apiKey: options.apiKey,
        timeout: options.timeoutMs,
        maxRetries: 0,
      });
    this.observer = options.observer;
    this.now = options.now ?? performance.now.bind(performance);
    this.limiter = options.limiter;
    this.transientRetries = options.transientRetries ?? 0;
    this.retryBaseDelayMs = options.retryBaseDelayMs ?? 1_000;
    this.retryMaxDelayMs = options.retryMaxDelayMs ?? 15_000;
    this.sleep = options.sleep ?? defaultSleep;
  }

  async generateStructured<TSchema extends ZodType>(
    request: StructuredGenerationRequest<TSchema>,
  ): Promise<StructuredGenerationResult<output<TSchema>>> {
    const startedAt = this.now();

    try {
      const preparedSchema = prepareJsonSchemaForGroq(
        z.toJSONSchema(request.schema),
      );
      const requestCompletion = () =>
        this.client.chat.completions.create(
          {
          model: this.options.model,
          temperature: 0,
          messages: [
            { role: "system", content: request.systemPrompt },
            { role: "user", content: request.userPrompt },
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: request.schemaName,
              strict: true,
              schema: preparedSchema.schema,
            },
          },
          },
          {
            timeout: this.options.timeoutMs,
            maxRetries: 0,
          },
        );
      const completion = await this.executeWithRetry(requestCompletion);

      const content = completion.choices[0]?.message.content;
      if (!content) {
        throw new LlmProviderError(
          "EMPTY_RESPONSE",
          ERROR_MESSAGES.EMPTY_RESPONSE,
        );
      }

      const parsedContent: unknown = JSON.parse(content);
      const responseData =
        preparedSchema.usesEnvelope &&
        parsedContent !== null &&
        typeof parsedContent === "object" &&
        !Array.isArray(parsedContent)
          ? (parsedContent as Record<string, unknown>)["result"]
          : parsedContent;
      const result: StructuredGenerationResult<output<TSchema>> = {
        data: request.schema.parse(responseData),
        provider: "groq",
        model: this.options.model,
        latencyMs: Math.max(0, Math.round(this.now() - startedAt)),
        inputTokens: completion.usage?.prompt_tokens ?? null,
        outputTokens: completion.usage?.completion_tokens ?? null,
        totalTokens: completion.usage?.total_tokens ?? null,
      };

      this.observe({
        operation: "generate_structured",
        schemaName: request.schemaName,
        provider: result.provider,
        model: result.model,
        status: "success",
        latencyMs: result.latencyMs,
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        totalTokens: result.totalTokens,
      });

      return result;
    } catch (error) {
      const code = classifyError(error);
      const providerMetadata = providerMetadataOf(error);
      const latencyMs = Math.max(0, Math.round(this.now() - startedAt));

      this.observe({
        operation: "generate_structured",
        schemaName: request.schemaName,
        provider: "groq",
        model: this.options.model,
        status: "error",
        latencyMs,
        errorCode: code,
        providerMetadata,
      });

      if (error instanceof LlmProviderError) throw error;
      throw new LlmProviderError(code, ERROR_MESSAGES[code], {
        cause: error,
        ...(providerMetadata === null ? {} : { providerMetadata }),
      });
    }
  }

  private async executeWithRetry<T>(task: () => Promise<T>): Promise<T> {
    let attempt = 0;

    while (true) {
      try {
        return await (this.limiter ? this.limiter.run(task) : task());
      } catch (error) {
        if (attempt >= this.transientRetries || !isTransientError(error)) {
          throw error;
        }

        const retryAfter = providerMetadataOf(error)?.retryAfterMs;
        const exponentialDelay = this.retryBaseDelayMs * 2 ** attempt;
        const delayMs = Math.min(
          retryAfter ?? exponentialDelay,
          this.retryMaxDelayMs,
        );
        attempt += 1;
        await this.sleep(delayMs);
      }
    }
  }

  private observe(observation: LlmObservation): void {
    try {
      this.observer?.record(observation);
    } catch {
      // Falhas de telemetria não podem interromper uma consulta do usuário.
    }
  }
}
