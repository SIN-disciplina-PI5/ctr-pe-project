import type { output, ZodType } from "zod";
import {
  LlmProviderError,
  type LlmProvider,
  type StructuredGenerationRequest,
  type StructuredGenerationResult,
} from "./llm-provider.js";

export interface FallbackLlmProviderOptions {
  readonly primary: LlmProvider;
  readonly fallback: LlmProvider;
  readonly schemaNames: readonly string[];
}

function isTransient(error: LlmProviderError): boolean {
  if (error.code === "TIMEOUT" || error.code === "RATE_LIMITED") return true;
  const statusCode = error.providerMetadata?.statusCode;
  return statusCode !== null && statusCode !== undefined && statusCode >= 500;
}

export class FallbackLlmProvider implements LlmProvider {
  private readonly schemaNames: ReadonlySet<string>;

  constructor(private readonly options: FallbackLlmProviderOptions) {
    this.schemaNames = new Set(options.schemaNames);
  }

  async generateStructured<TSchema extends ZodType>(
    request: StructuredGenerationRequest<TSchema>,
  ): Promise<StructuredGenerationResult<output<TSchema>>> {
    try {
      return await this.options.primary.generateStructured(request);
    } catch (error) {
      if (
        !(error instanceof LlmProviderError) ||
        !isTransient(error) ||
        !this.schemaNames.has(request.schemaName)
      ) {
        throw error;
      }

      return this.options.fallback.generateStructured(request);
    }
  }
}
