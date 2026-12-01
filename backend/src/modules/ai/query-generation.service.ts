import { AppError } from "../../common/errors/AppError.js";
import { ErrorCode } from "../../common/errors/error-code.js";
import {
  LlmProviderError,
  type LlmProvider,
  type StructuredGenerationResult,
} from "./llm-provider.js";
import {
  queryCorrectionOutputSchema,
  queryGenerationOutputSchema,
  type QueryCorrectionOutput,
  type QueryGenerationOutput,
} from "./query-generation.js";
import { buildQueryContext } from "./query-context.js";
import {
  QUERY_CORRECTION_SYSTEM_PROMPT,
  QUERY_GENERATION_SYSTEM_PROMPT,
} from "./query-prompts.config.js";
import { inferRelevantViews } from "./relevant-views.js";
import type { AiViewName } from "./schema-context.js";
import { validateSql, type SqlValidationResult } from "./sql-validator.js";
import { validateQuerySemantics } from "./query-semantic-validator.js";

export interface GenerateQueryInput {
  readonly question: string;
  readonly empresaId: string | null;
}

export interface GenerationMetrics {
  readonly provider: string;
  readonly model: string;
  readonly latencyMs: number;
  readonly inputTokens: number | null;
  readonly outputTokens: number | null;
  readonly totalTokens: number | null;
}

export type QueryGenerationResult =
  | {
      readonly status: "generated";
      readonly sql: string;
      readonly explanation: string;
      readonly assumptions: readonly string[];
      readonly relevantViews: readonly AiViewName[];
      readonly validation: SqlValidationResult;
      readonly metrics: GenerationMetrics;
    }
  | {
      readonly status: "planned";
      readonly steps: readonly {
        readonly id: string;
        readonly purpose: string;
        readonly sql: string;
        readonly validation: SqlValidationResult;
      }[];
      readonly explanation: string;
      readonly assumptions: readonly string[];
      readonly relevantViews: readonly AiViewName[];
      readonly metrics: GenerationMetrics;
    }
  | {
      readonly status: "refused";
      readonly reason: string;
      readonly relevantViews: readonly AiViewName[];
      readonly metrics?: GenerationMetrics;
    };

function metricsOf<T>(
  generation: StructuredGenerationResult<T>,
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

function providerStatusCode(error: LlmProviderError): number {
  if (error.code === "TIMEOUT") return 504;
  if (error.code === "RATE_LIMITED") return 503;
  return 502;
}

function canAttemptValidationCorrection(
  validation: SqlValidationResult,
): boolean {
  const nonCorrectableViolations = [
    "A consulta deve possuir exatamente uma instrução.",
    "Somente uma instrução SELECT é permitida.",
    "SELECT INTO não é permitido.",
    "Bloqueios de linha não são permitidos.",
  ];
  const hasCteViolation = validation.violations.includes(
    "CTEs não são permitidas.",
  );

  return (
    validation.violations.length > 0 &&
    !validation.violations.some(
      (violation) =>
        nonCorrectableViolations.includes(violation) ||
        (violation.startsWith("View não autorizada:") &&
          !hasCteViolation) ||
        violation === "Função SQL não autorizada: set_config." ||
        violation.startsWith("Valor SQL de sistema não autorizado:") ||
        (violation.startsWith("Construção SQL proibida:") &&
          !violation.includes("CTE")),
    )
  );
}

function validationFeedback(validation: SqlValidationResult): string {
  return `A consulta não passou pela validação: ${validation.violations.join(" ")}`;
}

async function validateGeneratedSql(
  question: string,
  sql: string,
  relevantViews: readonly AiViewName[],
): Promise<SqlValidationResult> {
  const structural = await validateSql(sql, {
    allowedViews: relevantViews,
    requiredSchema: "ai",
    maxRows: 100,
  });
  const violations = [
    ...structural.violations,
    ...validateQuerySemantics(question, sql),
  ];

  return {
    ...structural,
    valid: violations.length === 0,
    violations,
  };
}

export class QueryGenerationService {
  constructor(private readonly provider: LlmProvider) {}

  async generate(input: GenerateQueryInput): Promise<QueryGenerationResult> {
    if (!input.empresaId?.trim()) {
      throw new AppError({
        message: "É necessário selecionar uma empresa para consultar a IA.",
        statusCode: 403,
        errorCode: ErrorCode.FORBIDDEN,
      });
    }

    const relevantViews = inferRelevantViews(input.question);
    if (relevantViews.length === 0) {
      return {
        status: "refused",
        reason:
          "A pergunta não está relacionada aos dados de manutenção disponíveis.",
        relevantViews,
      };
    }

    const context = buildQueryContext({
      question: input.question,
      relevantViews,
    });
    let generation: StructuredGenerationResult<QueryGenerationOutput>;
    try {
      generation = await this.provider.generateStructured({
        schemaName: "ctrpe_query_generation",
        schema: queryGenerationOutputSchema,
        systemPrompt: QUERY_GENERATION_SYSTEM_PROMPT,
        userPrompt: `${context}\n\nPergunta:\n${input.question}`,
      });
    } catch (error) {
      if (error instanceof LlmProviderError) {
        throw new AppError({
          message: error.message,
          statusCode: providerStatusCode(error),
          errorCode: ErrorCode.INTERNAL_SERVER_ERROR,
          details: { providerErrorCode: error.code },
        });
      }
      throw error;
    }

    if (generation.data.type === "refusal") {
      return {
        status: "refused",
        reason: generation.data.reason,
        relevantViews,
        metrics: metricsOf(generation),
      };
    }

    if (generation.data.type === "query_plan") {
      const ids = new Set<string>();
      const queries = new Set<string>();
      const steps = [];

      for (const step of generation.data.steps) {
        if (ids.has(step.id)) {
          throw new AppError({
            message: "O plano de consulta contém identificadores duplicados.",
            statusCode: 422,
            errorCode: ErrorCode.VALIDATION_ERROR,
          });
        }
        ids.add(step.id);

        const normalizedSql = step.sql.replace(/\s+/g, " ").trim();
        if (queries.has(normalizedSql)) {
          throw new AppError({
            message: "O plano de consulta contém etapas duplicadas.",
            statusCode: 422,
            errorCode: ErrorCode.VALIDATION_ERROR,
          });
        }
        queries.add(normalizedSql);

        let sql = step.sql;
        let explanation = step.purpose;
        let validation = await validateGeneratedSql(
          input.question,
          sql,
          relevantViews,
        );
        if (!validation.valid && canAttemptValidationCorrection(validation)) {
          const correction = await this.correct({
            question: input.question,
            empresaId: input.empresaId,
            failedSql: sql,
            safeFeedback: validationFeedback(validation),
            relevantViews,
          });
          sql = correction.sql;
          explanation = correction.explanation;
          validation = correction.validation;
        }
        if (!validation.valid) {
          throw new AppError({
            message:
              "Uma etapa do plano não passou pelas barreiras de segurança.",
            statusCode: 422,
            errorCode: ErrorCode.VALIDATION_ERROR,
            details: { stepId: step.id, violations: validation.violations },
          });
        }
        steps.push({
          ...step,
          purpose: explanation,
          sql,
          validation,
        });
      }

      return {
        status: "planned",
        steps,
        explanation: generation.data.explanation,
        assumptions: generation.data.assumptions,
        relevantViews,
        metrics: metricsOf(generation),
      };
    }

    let sql = generation.data.sql;
    let explanation = generation.data.explanation;
    let validation = await validateGeneratedSql(
      input.question,
      sql,
      relevantViews,
    );

    if (!validation.valid && canAttemptValidationCorrection(validation)) {
      const correction = await this.correct({
        question: input.question,
        empresaId: input.empresaId,
        failedSql: sql,
        safeFeedback: validationFeedback(validation),
        relevantViews,
      });
      sql = correction.sql;
      explanation = correction.explanation;
      validation = correction.validation;
    }

    if (!validation.valid) {
      throw new AppError({
        message: "A consulta gerada não passou pelas barreiras de segurança.",
        statusCode: 422,
        errorCode: ErrorCode.VALIDATION_ERROR,
        details: { violations: validation.violations },
      });
    }

    return {
      status: "generated",
      sql,
      explanation,
      assumptions: generation.data.assumptions,
      relevantViews,
      validation,
      metrics: metricsOf(generation),
    };
  }

  async correct(input: {
    readonly question: string;
    readonly empresaId: string;
    readonly failedSql: string;
    readonly safeFeedback: string;
    readonly relevantViews: readonly AiViewName[];
  }): Promise<{
    readonly sql: string;
    readonly explanation: string;
    readonly validation: SqlValidationResult;
    readonly metrics: GenerationMetrics;
  }> {
    if (!input.empresaId.trim()) {
      throw new AppError({
        message: "É necessário selecionar uma empresa para consultar a IA.",
        statusCode: 403,
        errorCode: ErrorCode.FORBIDDEN,
      });
    }

    const context = buildQueryContext({
      question: input.question,
      relevantViews: input.relevantViews,
    });
    const failedSql = input.failedSql
      .replace(/[\u0000-\u001f\u007f]/g, " ")
      .slice(0, 4_000);
    const safeFeedback = input.safeFeedback
      .replace(/[\u0000-\u001f\u007f]/g, " ")
      .slice(0, 500);

    let correction: StructuredGenerationResult<QueryCorrectionOutput>;
    try {
      correction = await this.provider.generateStructured({
        schemaName: "ctrpe_query_correction",
        schema: queryCorrectionOutputSchema,
        systemPrompt: QUERY_CORRECTION_SYSTEM_PROMPT,
        userPrompt: [
          context,
          `Pergunta: ${JSON.stringify(input.question)}`,
          `SQL que falhou: ${JSON.stringify(failedSql)}`,
          `Feedback seguro: ${JSON.stringify(safeFeedback)}`,
        ].join("\n\n"),
      });
    } catch (error) {
      if (error instanceof LlmProviderError) {
        throw new AppError({
          message: "Não foi possível corrigir a consulta com segurança.",
          statusCode: providerStatusCode(error),
          errorCode: ErrorCode.INTERNAL_SERVER_ERROR,
          details: { providerErrorCode: error.code },
        });
      }
      throw error;
    }

    if (correction.data.sql.trim() === input.failedSql.trim()) {
      throw new AppError({
        message: "A correção não produziu uma consulta diferente.",
        statusCode: 422,
        errorCode: ErrorCode.VALIDATION_ERROR,
      });
    }

    const validation = await validateGeneratedSql(
      input.question,
      correction.data.sql,
      input.relevantViews,
    );
    if (!validation.valid) {
      throw new AppError({
        message:
          "A consulta corrigida não passou pelas barreiras de segurança.",
        statusCode: 422,
        errorCode: ErrorCode.VALIDATION_ERROR,
        details: { violations: validation.violations },
      });
    }

    return {
      sql: correction.data.sql,
      explanation: correction.data.explanation,
      validation,
      metrics: metricsOf(correction),
    };
  }
}
