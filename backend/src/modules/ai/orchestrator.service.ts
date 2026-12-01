import type {
  QueryAgentResult,
  QueryAgentService,
} from "./query-agent.service.js";
import type { OrchestratorClassifierService } from "./orchestrator-classifier.service.js";
import type { ConversationTurn } from "./orchestrator-classifier.service.js";
import type { GenerationMetrics } from "./query-generation.service.js";
import type { GeneratedReport, ReportAgent } from "./report-agent.service.js";
import type { ConversationMemory } from "./conversation-memory.js";

interface OrchestratorMetrics {
  readonly classificationMetrics: GenerationMetrics | null;
}

export interface OrchestratorInput {
  readonly message: string;
  readonly empresaId: string;
  readonly history?: readonly ConversationTurn[];
  readonly memory?: ConversationMemory;
}

export type OrchestratorResult =
  | (OrchestratorMetrics & {
      readonly status: "answered";
      readonly intent: "data_question";
      readonly resolvedQuestion: string;
      readonly result: Extract<QueryAgentResult, { status: "answered" }>;
    })
  | (OrchestratorMetrics & {
      readonly status: "refused";
      readonly intent: "data_question";
      readonly resolvedQuestion: string;
      readonly result: Extract<QueryAgentResult, { status: "refused" }>;
    })
  | (OrchestratorMetrics & {
      readonly status: "report_pending";
      readonly intent: "report_request";
      readonly message: string;
    })
  | (OrchestratorMetrics & {
      readonly status: "report_generated";
      readonly intent: "report_request";
      readonly message: string;
      readonly report: GeneratedReport;
    })
  | (OrchestratorMetrics & {
      readonly status: "clarification";
      readonly intent: "unclear";
      readonly message: string;
    })
  | (OrchestratorMetrics & {
      readonly status: "refused";
      readonly intent: "write_request" | "out_of_domain";
      readonly message: string;
    });

export class OrchestratorService {
  constructor(
    private readonly classifier: OrchestratorClassifierService,
    private readonly queryAgent: QueryAgentService,
    private readonly reportAgent?: ReportAgent,
  ) {}

  async handle(input: OrchestratorInput): Promise<OrchestratorResult> {
    const classification = await this.classifier.classify({
      message: input.message,
      ...(input.history === undefined ? {} : { history: input.history }),
      ...(input.memory === undefined ? {} : { memory: input.memory }),
    });
    const classificationMetrics = classification.metrics ?? null;

    switch (classification.intent) {
      case "data_question": {
        const resolvedQuestion =
          classification.contextualizedQuestion ?? input.message;
        const result = await this.queryAgent.query({
          question: resolvedQuestion,
          empresaId: input.empresaId,
        });

        if (result.status === "refused") {
          return {
            status: "refused",
            intent: "data_question",
            resolvedQuestion,
            result,
            classificationMetrics,
          };
        }

        return {
          status: "answered",
          intent: "data_question",
          resolvedQuestion,
          result,
          classificationMetrics,
        };
      }

      case "report_request": {
        if (this.reportAgent) {
          const report = await this.reportAgent.generate({
            request: input.message,
            empresaId: input.empresaId,
          });
          return {
            status: "report_generated",
            intent: "report_request",
            message: `Relatório \"${report.title}\" gerado com sucesso.`,
            report,
            classificationMetrics,
          };
        }

        return {
          status: "report_pending",
          intent: "report_request",
          message:
            "A funcionalidade de geração de relatórios ainda não está disponível.",
          classificationMetrics,
        };
      }

      case "unclear":
        return {
          status: "clarification",
          intent: "unclear",
          message:
            classification.clarification ?? "Pode esclarecer sua solicitação?",
          classificationMetrics,
        };

      case "write_request":
      case "out_of_domain":
        return {
          status: "refused",
          intent: classification.intent,
          message:
            classification.refusalReason ??
            "Não posso atender a essa solicitação.",
          classificationMetrics,
        };
    }
  }
}
