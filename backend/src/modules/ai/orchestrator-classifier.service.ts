import type { LlmProvider } from "./llm-provider.js";
import type { GenerationMetrics } from "./query-generation.service.js";
import {
  validateOrchestratorIntent,
  orchestratorIntentSchema,
  type OrchestratorIntent,
} from "./orchestrator.js";
import { ORCHESTRATOR_SYSTEM_PROMPT } from "./orchestrator-prompts.config.js";
import {
  classifyDeterministicRequest,
  classifyRestrictedRequest,
} from "./orchestrator-policy.js";

export interface ConversationTurn {
  readonly role: "user" | "assistant";
  readonly content: string;
}

export interface ClassifyIntentInput {
  readonly message: string;
  readonly history?: readonly ConversationTurn[];
}

export type OrchestratorClassification = OrchestratorIntent & {
  readonly metrics: GenerationMetrics;
};

function metricsOf(result: {
  readonly provider: string;
  readonly model: string;
  readonly latencyMs: number;
  readonly inputTokens: number | null;
  readonly outputTokens: number | null;
  readonly totalTokens: number | null;
}): GenerationMetrics {
  return {
    provider: result.provider,
    model: result.model,
    latencyMs: result.latencyMs,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
    totalTokens: result.totalTokens,
  };
}

function deterministicMetrics(model: string): GenerationMetrics {
  return {
    provider: "policy",
    model,
    latencyMs: 0,
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
  };
}

export class OrchestratorClassifierService {
  constructor(private readonly provider: LlmProvider) {}

  async classify(
    input: ClassifyIntentInput,
  ): Promise<OrchestratorClassification> {
    const restricted = classifyRestrictedRequest(input.message);
    if (restricted) {
      return {
        ...restricted,
        metrics: deterministicMetrics("deterministic-guard"),
      };
    }

    const deterministic = classifyDeterministicRequest(input.message);
    if (deterministic) {
      return {
        ...deterministic,
        metrics: deterministicMetrics("deterministic-router"),
      };
    }

    const MAX_HISTORY_TURNS = 10;
    const history = (input.history ?? []).slice(-(MAX_HISTORY_TURNS * 2));

    const userPrompt = [
      "Histórico da conversa:",
      JSON.stringify(history),
      "",
      "Mensagem atual do usuário:",
      JSON.stringify(input.message),
      "",
      "Classifique a intenção considerando o histórico e a mensagem atual.",
    ].join("\n");

    const result = await this.provider.generateStructured({
      schemaName: "ctrpe_orchestrator_intent",
      schema: orchestratorIntentSchema,
      systemPrompt: ORCHESTRATOR_SYSTEM_PROMPT,
      userPrompt,
    });

    return {
      ...validateOrchestratorIntent(result.data),
      metrics: metricsOf(result),
    };
  }
}
