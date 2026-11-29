import { z, type output } from "zod";
import {
  LlmProviderError,
  type LlmProvider,
  type StructuredGenerationResult,
} from "./llm-provider.js";
import type { GenerationMetrics } from "./query-generation.service.js";
import { QUERY_ANSWER_SYSTEM_PROMPT } from "./query-prompts.config.js";
import type { QueryRow } from "./query-executor.js";

const queryAnswerOutputSchema = z
  .object({ answer: z.string().trim().min(1) })
  .strict();

type QueryAnswerOutput = output<typeof queryAnswerOutputSchema>;

export interface QueryAnswerSource {
  readonly purpose: string;
  readonly rows: readonly QueryRow[];
}

export interface QueryAnswerInput {
  readonly question: string;
  readonly sources: readonly QueryAnswerSource[];
}

export interface QueryAnswerResult {
  readonly answer: string;
  readonly metrics: GenerationMetrics | null;
}

export interface QueryAnswerer {
  answer(input: QueryAnswerInput): Promise<QueryAnswerResult>;
}

function metricsOf(
  generation: StructuredGenerationResult<unknown>,
): GenerationMetrics {
  return {
    provider: generation.provider,
    model: generation.model,
    latencyMs: generation.latencyMs,
    inputTokens: generation.inputTokens,
    outputTokens: generation.outputTokens,
    totalTokens: generation.totalTokens,
  };
}

function scalarAnswerOf(input: QueryAnswerInput): string | null {
  if (input.sources.length !== 1 || input.sources[0]?.rows.length !== 1) {
    return null;
  }

  const entries = Object.entries(input.sources[0].rows[0] ?? {});
  if (entries.length !== 1) return null;

  const [label, value] = entries[0]!;
  if (
    value === null ||
    (typeof value !== "string" &&
      typeof value !== "number" &&
      typeof value !== "boolean")
  ) {
    return null;
  }

  const displayLabel = `${label.charAt(0).toUpperCase()}${label.slice(1)}`;
  return `${displayLabel}: ${String(value)}`;
}

export class QueryAnswerService implements QueryAnswerer {
  constructor(private readonly provider: LlmProvider) {}

  async answer(input: QueryAnswerInput): Promise<QueryAnswerResult> {
    const rowCount = input.sources.reduce(
      (total, source) => total + source.rows.length,
      0,
    );
    if (rowCount === 0) {
      return {
        answer: "Nenhum dado foi encontrado para a pergunta nesta empresa.",
        metrics: null,
      };
    }

    const scalarAnswer = scalarAnswerOf(input);
    if (scalarAnswer !== null) {
      return { answer: scalarAnswer, metrics: null };
    }

    let generation: StructuredGenerationResult<QueryAnswerOutput>;
    try {
      generation = await this.provider.generateStructured({
        schemaName: "ctrpe_query_answer",
        schema: queryAnswerOutputSchema,
        systemPrompt: QUERY_ANSWER_SYSTEM_PROMPT,
        userPrompt: JSON.stringify({
          question: input.question,
          sources: input.sources,
        }),
      });
    } catch (error) {
      if (error instanceof LlmProviderError) {
        return {
          answer: "Consulta concluída. Veja os dados encontrados abaixo.",
          metrics: null,
        };
      }
      throw error;
    }

    const data: QueryAnswerOutput = generation.data;
    return { answer: data.answer, metrics: metricsOf(generation) };
  }
}
