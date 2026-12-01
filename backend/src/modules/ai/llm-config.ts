import { z } from "zod";
import { GroqProvider } from "./groq-provider.js";
import type { LlmObserver, LlmProvider } from "./llm-provider.js";
import { InMemoryLlmRequestLimiter } from "./llm-request-limiter.js";

export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
export const DEFAULT_ORCHESTRATOR_MODEL = "openai/gpt-oss-20b";
export const DEFAULT_LLM_TIMEOUT_MS = 30_000;
export const DEFAULT_LLM_MAX_CONCURRENCY = 1;
export const DEFAULT_LLM_TRANSIENT_RETRIES = 1;
export const DEFAULT_LLM_RETRY_BASE_DELAY_MS = 1_000;
export const DEFAULT_LLM_RETRY_MAX_DELAY_MS = 15_000;

const llmEnvironmentSchema = z.object({
  GROQ_API_KEY: z.string().trim().min(1, "GROQ_API_KEY não definida."),
  GROQ_MODEL: z.string().trim().min(1).default(DEFAULT_GROQ_MODEL),
  GROQ_ORCHESTRATOR_MODEL: z.string()
    .trim()
    .min(1)
    .default(DEFAULT_ORCHESTRATOR_MODEL),
  AI_LLM_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .min(1_000)
    .max(120_000)
    .default(DEFAULT_LLM_TIMEOUT_MS),
  AI_LLM_MAX_CONCURRENCY: z.coerce
    .number()
    .int()
    .min(1)
    .max(10)
    .default(DEFAULT_LLM_MAX_CONCURRENCY),
  AI_LLM_TRANSIENT_RETRIES: z.coerce
    .number()
    .int()
    .min(0)
    .max(3)
    .default(DEFAULT_LLM_TRANSIENT_RETRIES),
  AI_LLM_RETRY_BASE_DELAY_MS: z.coerce
    .number()
    .int()
    .min(0)
    .max(30_000)
    .default(DEFAULT_LLM_RETRY_BASE_DELAY_MS),
  AI_LLM_RETRY_MAX_DELAY_MS: z.coerce
    .number()
    .int()
    .min(0)
    .max(60_000)
    .default(DEFAULT_LLM_RETRY_MAX_DELAY_MS),
});

export interface LlmConfig {
  readonly apiKey: string;
  readonly model: string;
  readonly orchestratorModel: string;
  readonly timeoutMs: number;
  readonly maxConcurrency: number;
  readonly transientRetries: number;
  readonly retryBaseDelayMs: number;
  readonly retryMaxDelayMs: number;
}

let sharedLimiter: InMemoryLlmRequestLimiter | undefined;
let sharedLimiterConcurrency: number | undefined;

function getSharedLimiter(maxConcurrency: number): InMemoryLlmRequestLimiter {
  if (!sharedLimiter || sharedLimiterConcurrency !== maxConcurrency) {
    sharedLimiter = new InMemoryLlmRequestLimiter(maxConcurrency);
    sharedLimiterConcurrency = maxConcurrency;
  }
  return sharedLimiter;
}

export function loadLlmConfig(
  environment: NodeJS.ProcessEnv = process.env,
): LlmConfig {
  if (!environment["GROQ_API_KEY"]?.trim()) {
    throw new Error("GROQ_API_KEY não definida.");
  }

  const parsed = llmEnvironmentSchema.parse(environment);
  return {
    apiKey: parsed.GROQ_API_KEY,
    model: parsed.GROQ_MODEL,
    orchestratorModel: parsed.GROQ_ORCHESTRATOR_MODEL,
    timeoutMs: parsed.AI_LLM_TIMEOUT_MS,
    maxConcurrency: parsed.AI_LLM_MAX_CONCURRENCY,
    transientRetries: parsed.AI_LLM_TRANSIENT_RETRIES,
    retryBaseDelayMs: parsed.AI_LLM_RETRY_BASE_DELAY_MS,
    retryMaxDelayMs: parsed.AI_LLM_RETRY_MAX_DELAY_MS,
  };

}

export function createLlmProvider(
  config: LlmConfig = loadLlmConfig(),
  observer?: LlmObserver,
): LlmProvider {
  return new GroqProvider({
    ...config,
    limiter: getSharedLimiter(config.maxConcurrency),
    ...(observer === undefined ? {} : { observer }),
  });
}

export function createOrchestratorProvider(
  config: LlmConfig = loadLlmConfig(),
  observer?: LlmObserver,
): LlmProvider {
  return new GroqProvider({
    ...config,
    model: config.orchestratorModel,
    limiter: getSharedLimiter(config.maxConcurrency),
    ...(observer === undefined ? {} : { observer }),
  });
}
