import type { output, ZodType } from "zod";

export interface StructuredGenerationRequest<TSchema extends ZodType> {
  readonly schemaName: string;
  readonly schema: TSchema;
  readonly systemPrompt: string;
  readonly userPrompt: string;
}

export interface StructuredGenerationResult<T> {
  readonly data: T;
  readonly provider: string;
  readonly model: string;
  readonly latencyMs: number;
  readonly inputTokens: number | null;
  readonly outputTokens: number | null;
  readonly totalTokens: number | null;
}

export interface LlmProvider {
  generateStructured<TSchema extends ZodType>(
    request: StructuredGenerationRequest<TSchema>,
  ): Promise<StructuredGenerationResult<output<TSchema>>>;
}

export const LLM_PROVIDER_ERROR_CODES = [
  "TIMEOUT",
  "RATE_LIMITED",
  "EMPTY_RESPONSE",
  "INVALID_RESPONSE",
  "PROVIDER_ERROR",
] as const;

export type LlmProviderErrorCode = (typeof LLM_PROVIDER_ERROR_CODES)[number];

export interface LlmProviderErrorMetadata {
  readonly statusCode: number | null;
  readonly errorType: string | null;
  readonly requestId: string | null;
  readonly retryAfterMs: number | null;
  readonly rateLimitLimitRequests: string | null;
  readonly rateLimitLimitTokens: string | null;
  readonly rateLimitRemainingRequests: string | null;
  readonly rateLimitRemainingTokens: string | null;
  readonly rateLimitResetRequests: string | null;
  readonly rateLimitResetTokens: string | null;
}

interface LlmProviderErrorOptions extends ErrorOptions {
  readonly providerMetadata?: LlmProviderErrorMetadata;
}

export class LlmProviderError extends Error {
  public readonly providerMetadata: LlmProviderErrorMetadata | null;

  constructor(
    public readonly code: LlmProviderErrorCode,
    message: string,
    options?: LlmProviderErrorOptions,
  ) {
    super(message, options);
    this.name = "LlmProviderError";
    this.providerMetadata = options?.providerMetadata ?? null;
  }
}

interface LlmObservationBase {
  readonly operation: "generate_structured";
  readonly schemaName?: string;
  readonly provider: string;
  readonly model: string;
  readonly latencyMs: number;
}

export type LlmObservation =
  | (LlmObservationBase & {
      readonly status: "success";
      readonly inputTokens: number | null;
      readonly outputTokens: number | null;
      readonly totalTokens: number | null;
    })
  | (LlmObservationBase & {
      readonly status: "error";
      readonly errorCode: LlmProviderErrorCode;
      readonly providerMetadata?: LlmProviderErrorMetadata | null;
    });

export interface LlmObserver {
  record(observation: LlmObservation): void;
}
