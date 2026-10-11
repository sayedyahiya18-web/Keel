import type { DecisionFactors, PersonaDecision } from "@/types";
import type { LLMClient, LLMUsage } from "@/lib/llm";
import { LLMError } from "@/lib/llm";
import {
  LenientAgentDecisionSchema,
  agentDecisionToPersonaDecision,
} from "./agent-response-schema";
import { buildPersonaAgentMessages } from "./agent-prompt";
import type { PersonaAgentContext } from "./agent-context";

export interface PersonaAgentResult {
  decision: PersonaDecision;
  source: "agent" | "fallback";
  usage: LLMUsage;
  error?: string;
}

export interface PersonaAgentDeps {
  client: LLMClient;
  /** deterministic decision used when the agent path fails */
  fallback: () => PersonaDecision;
  /** factors + watched% carried through from the deterministic model for parity */
  factors: DecisionFactors;
  watchedPct: number;
}

/**
 * PersonaAgent — one autonomous LLM-driven persona.
 *
 * `decide()` asks the model for a structured decision, validates it with Zod
 * (the LLM client retries once on malformed JSON), and falls back to the
 * deterministic engine on any failure so a run can never stall.
 */
export class PersonaAgent {
  constructor(
    readonly context: PersonaAgentContext,
    private readonly deps: PersonaAgentDeps,
  ) {}

  async decide(signal?: AbortSignal): Promise<PersonaAgentResult> {
    const messages = buildPersonaAgentMessages(this.context);
    try {
      const result = await this.deps.client.structuredOutput(
        { messages, maxTokens: 320, temperature: 0.8, signal },
        LenientAgentDecisionSchema,
        { retries: 1 },
      );
      return {
        decision: agentDecisionToPersonaDecision(
          result.data,
          this.deps.factors,
          this.deps.watchedPct,
        ),
        source: "agent",
        usage: result.usage,
      };
    } catch (err) {
      const decision = this.deps.fallback();
      return {
        decision: { ...decision, decidedBy: "fallback" },
        source: "fallback",
        usage: { promptTokens: 0, completionTokens: 0 },
        error: err instanceof LLMError ? err.message : "agent decision failed",
      };
    }
  }
}
