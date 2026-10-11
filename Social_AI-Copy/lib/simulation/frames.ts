import type {
  NetworkGraph,
  Persona,
  PersonaAction,
  PersonaState,
  SimulationEvent,
  SimulationFrame,
} from "@/types";

const ACTION_STATE: Record<PersonaAction, PersonaState> = {
  adopt: "adopted",
  praise: "praised",
  critique: "critiqued",
  report_issue: "reported_issue",
  abandon: "abandoned",
  churn: "churned",
  pass: "passed",
  ignore: "ignored",
  watch: "watched",
  like: "liked",
  comment: "commented",
  share: "shared",
  save: "saved",
  follow: "followed",
};

const ENGAGED = new Set<PersonaState>([
  "adopted",
  "praised",
  "critiqued",
  "reported_issue",
  "liked",
  "commented",
  "shared",
  "saved",
  "followed",
]);

const REACHED = new Set<PersonaState>([
  "exposed",
  "watched",
  "engaged",
  "adopted",
  "praised",
  "critiqued",
  "reported_issue",
  "abandoned",
  "churned",
  "passed",
  "liked",
  "commented",
  "shared",
  "saved",
  "followed",
  "ignored",
  "seed",
]);

/** Resolve a persona's visible state at a given playback round. */
function stateAtRound(persona: Persona, round: number): PersonaState {
  const history = persona.engagementHistory;
  let applied: PersonaState | null = null;
  let exposedSoon = false;

  for (const e of history) {
    if (e.round <= round) {
      if (e.action === "seed") applied = "seed";
      else if (e.action === "exposed") applied = "exposed";
      else applied = ACTION_STATE[e.action];
    } else if (e.round === round + 1) {
      // queued this round, acts next round → show as exposed now
      exposedSoon = true;
    }
  }

  if (applied) return applied;
  if (exposedSoon) return "exposed";
  return persona.isTarget ? "target" : "neutral";
}

/**
 * Reconstruct every playback frame from the persisted event log + final state.
 * Pure and cheap; the store rebuilds this on load and after a run.
 */
export function buildFrames(
  personas: Persona[],
  network: NetworkGraph | null,
  events: SimulationEvent[],
  maxRound: number,
): SimulationFrame[] {
  const frames: SimulationFrame[] = [];
  const connections = network?.connections ?? [];

  for (let round = 0; round <= maxRound; round++) {
    const states: Record<string, PersonaState> = {};
    const exposedIds: string[] = [];
    let reached = 0;
    let engaged = 0;

    for (const p of personas) {
      const st = stateAtRound(p, round);
      states[p.id] = st;
      if (REACHED.has(st)) {
        reached += 1;
        exposedIds.push(p.id);
      }
      if (ENGAGED.has(st)) engaged += 1;
    }

    const activeEdgeIds = connections
      .filter((c) => c.activatedRound != null && c.activatedRound <= round)
      .map((c) => c.id);

    const roundEvents = events.filter((e) => e.round === round);
    const shares = events.filter((e) => e.action === "share" && e.round <= round).length;

    frames.push({
      round,
      states,
      activeEdgeIds,
      exposedIds,
      eventIds: roundEvents.map((e) => e.id),
      cumulative: { reached, engaged, shares },
    });
  }

  return frames;
}

export function maxRoundOf(events: SimulationEvent[]): number {
  return events.reduce((m, e) => Math.max(m, e.round), 0);
}
