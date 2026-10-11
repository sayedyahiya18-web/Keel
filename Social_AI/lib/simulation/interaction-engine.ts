import type {
  Interaction,
  Persona,
  PersonaDecision,
  SimulationEvent,
} from "@/types";

/**
 * InteractionEngine — turns a persona's decision into a recorded Interaction and
 * a SimulationEvent on the shared timeline. Every decision, including IGNORE,
 * produces exactly one event.
 */
export class InteractionEngine {
  private clock = 0;
  readonly interactions: Interaction[] = [];
  readonly events: SimulationEvent[] = [];

  private tick(): number {
    // Monotonic virtual timestamp; spacing is arbitrary but ordered.
    this.clock += 40;
    return this.clock;
  }

  seed(persona: Persona, decision?: PersonaDecision): SimulationEvent {
    const event: SimulationEvent = {
      id: `ev-${this.events.length}`,
      round: 0,
      timestamp: this.tick(),
      personaId: persona.id,
      personaName: persona.name,
      action: "seed",
      rating: decision?.rating,
      customerReview: decision?.customerReview,
      sourcePersonaId: null,
      targetPersonaIds: [],
      reason: decision?.reason || `Initial beta rollout tester (${persona.name} · ${persona.profession}).`,
      probability: 1,
      decidedBy: "deterministic",
      sentiment: decision?.sentiment || "neutral",
      viralityScore: decision?.viralityScore || 0,
    };
    this.events.push(event);
    return event;
  }

  record(
    persona: Persona,
    decision: PersonaDecision,
    sourceId: string | null,
    round: number,
    newTargetIds: string[],
  ): { interaction: Interaction; event: SimulationEvent } {
    const interaction: Interaction = {
      id: `it-${this.interactions.length}`,
      round,
      personaId: persona.id,
      sourcePersonaId: sourceId,
      action: decision.action,
      rating: decision.rating,
      customerReview: decision.customerReview,
      watchedPct: decision.watchedPct,
      engagementScore: decision.engagementScore,
      probability: decision.probability,
      reason: decision.reason,
      decidedBy: decision.decidedBy,
      sentiment: decision.sentiment,
      viralityScore: decision.viralityScore,
      predictedShareProbability: decision.predictedShareProbability,
      createdAt: new Date().toISOString(),
    };
    this.interactions.push(interaction);

    const reason =
      (decision.action === "share" || decision.action === "adopt") && newTargetIds.length
        ? `${decision.reason} Shared with ${newTargetIds.length} team member${
            newTargetIds.length === 1 ? "" : "s"
          }.`
        : decision.reason;

    const event: SimulationEvent = {
      id: `ev-${this.events.length}`,
      round,
      timestamp: this.tick(),
      personaId: persona.id,
      personaName: persona.name,
      action: decision.action,
      rating: decision.rating,
      customerReview: decision.customerReview,
      sourcePersonaId: sourceId,
      targetPersonaIds: newTargetIds,
      reason,
      probability: decision.probability,
      decidedBy: decision.decidedBy,
      sentiment: decision.sentiment,
      viralityScore: decision.viralityScore,
    };
    this.events.push(event);

    return { interaction, event };
  }
}

function pct(v: number): string {
  return `${Math.round(v * 100)}%`;
}
