import { describe, expect, it, jest } from "@jest/globals";
import { z, type output, type ZodType } from "zod";
import { FallbackLlmProvider } from "./fallback-llm-provider.js";
import {
  LlmProviderError,
  type LlmProvider,
  type StructuredGenerationRequest,
  type StructuredGenerationResult,
} from "./llm-provider.js";

const schema = z.object({ sql: z.string() });
const request = {
  schemaName: "ctrpe_query_generation",
  schema,
  systemPrompt: "system",
  userPrompt: "user",
};

function provider(
  implementation: (
    request: StructuredGenerationRequest<ZodType>,
  ) => Promise<StructuredGenerationResult<unknown>>,
): LlmProvider {
  return {
    generateStructured: implementation as LlmProvider["generateStructured"],
  };
}

function success(model: string): StructuredGenerationResult<output<typeof schema>> {
  return {
    data: { sql: "SELECT 1" },
    provider: "groq",
    model,
    latencyMs: 10,
    inputTokens: 1,
    outputTokens: 1,
    totalTokens: 2,
  };
}

describe("FallbackLlmProvider", () => {
  it("usa o fallback permitido quando o provider principal está limitado", async () => {
    const primary = jest.fn(async () => {
      throw new LlmProviderError(
        "RATE_LIMITED",
        "O serviço de IA está temporariamente ocupado.",
      );
    });
    const fallback = jest.fn(async () => success("openai/gpt-oss-20b"));
    const service = new FallbackLlmProvider({
      primary: provider(primary),
      fallback: provider(fallback),
      schemaNames: ["ctrpe_query_generation"],
    });

    await expect(service.generateStructured(request)).resolves.toMatchObject({
      model: "openai/gpt-oss-20b",
    });
    expect(primary).toHaveBeenCalledTimes(1);
    expect(fallback).toHaveBeenCalledTimes(1);
  });

  it("não usa fallback para erro permanente", async () => {
    const primary = jest.fn(async () => {
      throw new LlmProviderError(
        "INVALID_RESPONSE",
        "Resposta inválida.",
      );
    });
    const fallback = jest.fn(async () => success("openai/gpt-oss-20b"));
    const service = new FallbackLlmProvider({
      primary: provider(primary),
      fallback: provider(fallback),
      schemaNames: ["ctrpe_query_generation"],
    });

    await expect(service.generateStructured(request)).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
    });
    expect(fallback).not.toHaveBeenCalled();
  });

  it("não usa fallback fora das operações autorizadas", async () => {
    const primary = jest.fn(async () => {
      throw new LlmProviderError("RATE_LIMITED", "Limite atingido.");
    });
    const fallback = jest.fn(async () => success("openai/gpt-oss-20b"));
    const service = new FallbackLlmProvider({
      primary: provider(primary),
      fallback: provider(fallback),
      schemaNames: ["ctrpe_query_generation"],
    });

    await expect(
      service.generateStructured({ ...request, schemaName: "ctrpe_report_plan" }),
    ).rejects.toMatchObject({ code: "RATE_LIMITED" });
    expect(fallback).not.toHaveBeenCalled();
  });
});
