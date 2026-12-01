import { ConsoleLlmObserver } from "./llm-console-observer.js";
import {
  createLlmProvider,
  createOrchestratorProvider,
  loadLlmConfig,
} from "./llm-config.js";
import { OrchestratorClassifierService } from "./orchestrator-classifier.service.js";
import { OrchestratorService } from "./orchestrator.service.js";
import { QueryAgentService } from "./query-agent.service.js";
import { QueryAnswerService } from "./query-answer.service.js";
import { createQueryExecutor } from "./query-executor.js";
import { QueryGenerationService } from "./query-generation.service.js";
import { ReportAgentService } from "./report-agent.service.js";
import { FallbackLlmProvider } from "./fallback-llm-provider.js";

const llmObserver = new ConsoleLlmObserver();

export function createOrchestratorService(): OrchestratorService {
  const config = loadLlmConfig();

  const primaryQueryProvider = createLlmProvider(config, llmObserver);
  const orchestratorProvider = createOrchestratorProvider(config, llmObserver);
  const queryProvider = new FallbackLlmProvider({
    primary: primaryQueryProvider,
    fallback: orchestratorProvider,
    schemaNames: ["ctrpe_query_generation", "ctrpe_query_correction"],
  });

  const queryAgent = new QueryAgentService(
    new QueryGenerationService(queryProvider),
    createQueryExecutor(),
    new QueryAnswerService(orchestratorProvider),
  );

  const classifier = new OrchestratorClassifierService(orchestratorProvider);

  const reportAgent = new ReportAgentService(primaryQueryProvider, queryAgent);

  return new OrchestratorService(classifier, queryAgent, reportAgent);
}
