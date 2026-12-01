import { describe, expect, it, jest } from "@jest/globals";
import { InMemoryLlmRequestLimiter } from "./llm-request-limiter.js";

describe("InMemoryLlmRequestLimiter", () => {
  it("executa somente o número configurado de chamadas simultâneas", async () => {
    const limiter = new InMemoryLlmRequestLimiter(1);
    let releaseFirst: (() => void) | undefined;
    const firstTask = jest.fn(
      () =>
        new Promise<string>((resolve) => {
          releaseFirst = () => resolve("primeira");
        }),
    );
    const secondTask = jest.fn(async () => "segunda");

    const first = limiter.run(firstTask);
    const second = limiter.run(secondTask);

    expect(firstTask).toHaveBeenCalledTimes(1);
    expect(secondTask).not.toHaveBeenCalled();

    releaseFirst?.();
    await expect(first).resolves.toBe("primeira");
    await expect(second).resolves.toBe("segunda");
    expect(secondTask).toHaveBeenCalledTimes(1);
  });

  it("libera a próxima chamada quando a anterior falha", async () => {
    const limiter = new InMemoryLlmRequestLimiter(1);
    const first = limiter.run(async () => {
      throw new Error("falha");
    });
    const second = limiter.run(async () => "ok");

    await expect(first).rejects.toThrow("falha");
    await expect(second).resolves.toBe("ok");
  });
});
