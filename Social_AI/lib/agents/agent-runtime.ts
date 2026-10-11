import type { AgentRunMeta, DecisionFactors, PersonaDecision } from "@/types";
import { LLMClient, readLLMConfig, type LLMConfig } from "@/lib/llm";
import {
  COST_PER_1K_TOKENS,
  TOKENS_PER_AGENT_CALL,
} from "@/lib/simulation/constants";
import {
  AgentBatchExecutor,
  type BatchProgress,
} from "./agent-batch-executor";
import { PersonaAgent, type PersonaAgentResult } from "./persona-agent";
import type { PersonaAgentContext } from "./agent-context";

export interface AgentDecisionItem {
  key: string;
  context: PersonaAgentContext;
  factors: DecisionFactors;
  watchedPct: number;
  fallback: () => PersonaDecision;
}

export interface AgentRuntimeOptions {
  config?: LLMConfig;
  maxCalls?: number;
  onProgress?: (p: BatchProgress) => void;
  signal?: AbortSignal;
}

/**
 * PersonaAgentRuntime — the bridge between the propagation engine and the LLM
 * layer. Owns one LLM client and one batch executor for the whole cascade so
 * caching and the call budget span every round.
 */
export class PersonaAgentRuntime {
  readonly client: LLMClient;
  private readonly executor: AgentBatchExecutor;
  private promptTokens = 0;
  private completionTokens = 0;
  private requested = 0;
  private fallbackCount = 0;
  private agentCount = 0;

  constructor(opts: AgentRuntimeOptions = {}) {
    const config = opts.config ?? readLLMConfig();
    this.client = new LLMClient(config);
    this.executor = new AgentBatchExecutor({
      concurrency: config.concurrency,
      maxCalls: Math.min(opts.maxCalls ?? config.maxCallsPerRun, config.maxCallsPerRun),
      onProgress: opts.onProgress,
      signal: opts.signal,
    });
  }

  get available(): boolean {
    return this.client.configured;
  }

  setKnownExposure(total: number): void {
    this.executor.setTotalHint(total);
  }

  /** Decide a round's worth of exposed personas in parallel. */
  async decideRound(
    items: AgentDecisionItem[],
  ): Promise<Map<string, PersonaAgentResult>> {
    this.requested += items.length;
    const results = await this.executor.run<PersonaAgentResult>(
      items.map((item) => ({
        key: item.key,
        fallback: () => ({
          decision: { ...item.fallback(), decidedBy: "fallback" as const },
          source: "fallback" as const,
          usage: { promptTokens: 0, completionTokens: 0 },
        }),
        run: async (signal) => {
          const agent = new PersonaAgent(item.context, {
            client: this.client,
            fallback: item.fallback,
            factors: item.factors,
            watchedPct: item.watchedPct,
          });
          const result = await agent.decide(signal);
          this.promptTokens += result.usage.promptTokens;
          this.completionTokens += result.usage.completionTokens;
          if (result.source === "agent") this.agentCount += 1;
          else this.fallbackCount += 1;
          return { value: result, usedLlm: result.source === "agent" };
        },
      })),
    );
    return results;
  }

  meta(startedAt: string): AgentRunMeta {
    const stats = this.executor.getStats();
    const fallbacks = this.fallbackCount + stats.fallbacks;
    const tokens =
      this.promptTokens + this.completionTokens ||
      this.agentCount * TOKENS_PER_AGENT_CALL;
    const rate = COST_PER_1K_TOKENS[this.client.provider] ?? 0;
    return {
      mode: "ai",
      provider: this.client.provider,
      model: this.client.model,
      requested: this.requested,
      llmCalls: stats.llmCalls,
      fallbacks,
      cacheHits: stats.cacheHits,
      promptTokens: this.promptTokens,
      completionTokens: this.completionTokens,
      estimatedCostUsd: Number(((tokens / 1000) * rate).toFixed(4)),
      startedAt,
      finishedAt: new Date().toISOString(),
      note:
        fallbacks > 0
          ? `${fallbacks} of ${this.requested} agent decision(s) fell back to the deterministic engine`
          : null,
    };
  }
}

/** Pre-run cost/scale estimate for the UI warning. */
export function estimateAgentRun(
  personaCount: number,
  rounds: number,
  provider: string,
): { estimatedCalls: number; estimatedTokens: number; estimatedCostUsd: number } {
  // most personas are exposed once; assume ~65% of the population gets a decision
  const estimatedCalls = Math.round(personaCount * 0.65);
  const estimatedTokens = estimatedCalls * TOKENS_PER_AGENT_CALL;
  const rate = COST_PER_1K_TOKENS[provider] ?? 0;
  return {
    estimatedCalls,
    estimatedTokens,
    estimatedCostUsd: Number(((estimatedTokens / 1000) * rate).toFixed(3)),
  };
}
