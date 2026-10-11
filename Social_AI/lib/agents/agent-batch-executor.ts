export interface BatchTask<T> {
  /** stable key — identical keys reuse a cached result */
  key: string;
  /** the work; receives the shared abort signal */
  run: (signal: AbortSignal) => Promise<{ value: T; usedLlm: boolean }>;
  /** deterministic fallback used when `run` throws or the call budget is spent */
  fallback: () => T;
}

export interface BatchProgress {
  completed: number;
  total: number;
  cacheHits: number;
  fallbacks: number;
  llmCalls: number;
  label: string;
}

export interface BatchStats {
  completed: number;
  cacheHits: number;
  fallbacks: number;
  llmCalls: number;
}

/**
 * AgentBatchExecutor — runs hundreds of agent decisions with a fixed concurrency
 * budget, result caching, a hard LLM-call ceiling, per-task deterministic
 * fallback, and streaming progress.
 */
export class AgentBatchExecutor {
  private cache = new Map<string, unknown>();
  private stats: BatchStats = { completed: 0, cacheHits: 0, fallbacks: 0, llmCalls: 0 };

  private totalHint = 0;

  constructor(
    private readonly opts: {
      concurrency: number;
      maxCalls: number;
      onProgress?: (p: BatchProgress) => void;
      signal?: AbortSignal;
    },
  ) {}

  /** Update the known total (grows as more personas are exposed each round). */
  setTotalHint(n: number): void {
    this.totalHint = Math.max(this.totalHint, n);
  }

  get callBudgetRemaining(): number {
    return Math.max(0, this.opts.maxCalls - this.stats.llmCalls);
  }

  getStats(): BatchStats {
    return { ...this.stats };
  }

  /** Run one batch of independent tasks. Resolves a key→result map. */
  async run<T>(tasks: BatchTask<T>[]): Promise<Map<string, T>> {
    const results = new Map<string, T>();
    const controller = new AbortController();
    this.opts.signal?.addEventListener("abort", () => controller.abort());

    this.setTotalHint(this.stats.completed + tasks.length);
    let cursor = 0;

    const worker = async () => {
      for (;;) {
        if (controller.signal.aborted) return;
        const index = cursor++;
        if (index >= tasks.length) return;
        const task = tasks[index]!;

        if (this.cache.has(task.key)) {
          results.set(task.key, this.cache.get(task.key) as T);
          this.stats.cacheHits += 1;
          this.finish();
          continue;
        }

        if (this.callBudgetRemaining <= 0) {
          const value = task.fallback();
          results.set(task.key, value);
          this.cache.set(task.key, value);
          this.stats.fallbacks += 1;
          this.finish();
          continue;
        }

        try {
          const { value, usedLlm } = await task.run(controller.signal);
          if (usedLlm) this.stats.llmCalls += 1;
          results.set(task.key, value);
          this.cache.set(task.key, value);
        } catch {
          const value = task.fallback();
          results.set(task.key, value);
          this.cache.set(task.key, value);
          this.stats.fallbacks += 1;
        }
        this.finish();
      }
    };

    const pool = Array.from(
      { length: Math.max(1, Math.min(this.opts.concurrency, tasks.length)) },
      () => worker(),
    );
    await Promise.all(pool);
    return results;
  }

  private finish(): void {
    this.stats.completed += 1;
    const total = Math.max(this.totalHint, this.stats.completed);
    this.opts.onProgress?.({
      completed: this.stats.completed,
      total,
      cacheHits: this.stats.cacheHits,
      fallbacks: this.stats.fallbacks,
      llmCalls: this.stats.llmCalls,
      label: `Simulating agent ${this.stats.completed} / ${total}`,
    });
  }
}
