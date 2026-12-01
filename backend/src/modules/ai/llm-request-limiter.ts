export interface LlmRequestLimiter {
  run<T>(task: () => Promise<T>): Promise<T>;
}

interface PendingTask<T> {
  readonly task: () => Promise<T>;
  readonly resolve: (value: T | PromiseLike<T>) => void;
  readonly reject: (reason?: unknown) => void;
}

export class InMemoryLlmRequestLimiter implements LlmRequestLimiter {
  private activeRequests = 0;
  private readonly queue: PendingTask<unknown>[] = [];

  constructor(private readonly maxConcurrency: number) {
    if (!Number.isInteger(maxConcurrency) || maxConcurrency <= 0) {
      throw new Error("A concorrência máxima da IA deve ser um inteiro positivo.");
    }
  }

  run<T>(task: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      this.queue.push({
        task,
        resolve: resolve as PendingTask<unknown>["resolve"],
        reject,
      });
      this.drain();
    });
  }

  private drain(): void {
    while (
      this.activeRequests < this.maxConcurrency &&
      this.queue.length > 0
    ) {
      const pending = this.queue.shift();
      if (!pending) return;

      this.activeRequests += 1;
      void pending
        .task()
        .then(pending.resolve, pending.reject)
        .finally(() => {
          this.activeRequests -= 1;
          this.drain();
        });
    }
  }
}
