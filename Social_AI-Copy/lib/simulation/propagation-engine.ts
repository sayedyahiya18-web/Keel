import type {
  AppFileAsset,
  ContentProfile,
  Interaction,
  NetworkGraph,
  Persona,
  PersonaAction,
  PersonaConnection,
  PersonaDecision,
  PersonaState,
  SimulationConfig,
  SimulationEvent,
  SimulationRound,
} from "@/types";
import { clamp } from "@/lib/utils";
import {
  buildPersonaAgentContext,
  contextCacheKey,
} from "@/lib/agents/agent-context";
import type { AgentDecisionItem, PersonaAgentRuntime } from "@/lib/agents/agent-runtime";
import { ARCHETYPES } from "./archetypes";
import { PersonaDecisionEngine } from "./decision-engine";
import { InteractionEngine } from "./interaction-engine";
import { deriveSeed, hashSeed, Rng } from "./prng";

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

const ENGAGED_ACTIONS = new Set<PersonaAction>([
  "adopt",
  "praise",
  "critique",
  "report_issue",
  "like",
  "comment",
  "share",
  "save",
  "follow",
]);

interface ExposureTicket {
  sourceId: string | null;
  strength: number;
}

export interface PropagationInput {
  personas: Persona[];
  network: NetworkGraph;
  seedIds: string[];
  content: ContentProfile;
  config: SimulationConfig;
  appFiles?: AppFileAsset[];
}

export interface PropagationResult {
  personas: Persona[];
  network: NetworkGraph;
  rounds: SimulationRound[];
  events: SimulationEvent[];
  interactions: Interaction[];
}

export class PropagationEngine {
  run(input: PropagationInput): PropagationResult {
    const { content, config, appFiles } = input;
    const rng = new Rng(deriveSeed(config.randomSeed, "propagation"));
    const decisionEngine = new PersonaDecisionEngine(content, config, appFiles);
    const interactionEngine = new InteractionEngine();

    const personas = new Map(
      input.personas.map((p) => [
        p.id,
        { ...p, engagementHistory: [...p.engagementHistory], networkConnections: [...p.networkConnections] },
      ]),
    );
    const connections = input.network.connections.map((c) => ({
      ...c,
      activated: false,
      activatedRound: null,
    }));
    const outgoing = new Map<string, PersonaConnection[]>();
    for (const p of personas.values()) outgoing.set(p.id, []);
    for (const c of connections) outgoing.get(c.sourceId)?.push(c);

    const everExposed = new Set<string>();
    const rounds: SimulationRound[] = [];

    // ---- Round 0: seeding / beta rollout ----------------------------------
    let queue = new Map<string, ExposureTicket>();
    for (const id of input.seedIds) {
      const seed = personas.get(id);
      if (!seed) continue;
      seed.isSeed = true;
      everExposed.add(id);

      const decision = decisionEngine.decide(
        {
          persona: seed,
          source: null,
          relationshipStrength: 1.0,
          round: 0,
          previousExposure: 0,
        },
        rng,
      );

      interactionEngine.seed(seed, decision);
      seed.currentState = ACTION_STATE[decision.action] ?? "engaged";
      seed.engagementHistory.push({
        round: 0,
        action: decision.action,
        rating: decision.rating,
        customerReview: decision.customerReview,
        watchedPct: decision.watchedPct,
        engagementScore: decision.engagementScore,
        probability: decision.probability,
        reason: decision.reason,
        sourcePersonaId: null,
        factors: decision.factors,
        decidedBy: decision.decidedBy,
        sentiment: decision.sentiment,
        viralityScore: decision.viralityScore,
        predictedShareProbability: decision.predictedShareProbability,
      });

      enqueueShareTargets(seed, 0, {
        personas,
        outgoing,
        queue,
        everExposed,
        rng,
        connections,
      });
    }

    // ---- Cascade rounds / Progressive Rollout Waves ------------------------
    const maxRounds = Math.max(1, config.rounds);
    for (let r = 1; r <= maxRounds; r++) {
      // Progressive rollout: ensure each wave rolls out to a slice of the unreached user base
      const unreached = [...personas.values()].filter((p) => !everExposed.has(p.id) && !queue.has(p.id));
      if (unreached.length > 0) {
        const wavesRemaining = maxRounds - r + 1;
        const waveSliceSize = Math.max(1, Math.ceil(unreached.length / wavesRemaining));
        for (const nextP of unreached.slice(0, waveSliceSize)) {
          queue.set(nextP.id, { sourceId: null, strength: 0.5 });
        }
      }

      const batch = [...queue.entries()];
      queue = new Map();

      const round = emptyRound(r, maxRounds);
      if (batch.length === 0) {
        round.terminationReason = "rollout completed — no remaining cohorts to reach";
        rounds.push(round);
        break;
      }

      for (const [pid, ticket] of batch) {
        const persona = personas.get(pid);
        if (!persona || persona.isSeed) continue;

        const previousExposure = persona.exposureCount;
        persona.exposureCount += 1;
        if (!everExposed.has(pid)) {
          everExposed.add(pid);
          round.newlyExposed += 1;
        }
        if (persona.currentState === "neutral" || persona.currentState === "target") {
          persona.currentState = "exposed";
        }

        const source = ticket.sourceId ? personas.get(ticket.sourceId) ?? null : null;
        const decision = decisionEngine.decide(
          {
            persona,
            source,
            relationshipStrength: ticket.strength,
            round: r,
            previousExposure,
          },
          rng,
        );

        persona.engagementHistory.push({
          round: r,
          action: decision.action,
          rating: decision.rating,
          customerReview: decision.customerReview,
          watchedPct: decision.watchedPct,
          engagementScore: decision.engagementScore,
          probability: decision.probability,
          reason: decision.reason,
          sourcePersonaId: ticket.sourceId,
          factors: decision.factors,
          decidedBy: decision.decidedBy,
          sentiment: decision.sentiment,
          viralityScore: decision.viralityScore,
          predictedShareProbability: decision.predictedShareProbability,
        });

        let newTargetIds: string[] = [];
        if (decision.action !== "pass" && decision.action !== "ignore") {
          newTargetIds = enqueueShareTargets(persona, r, {
            personas,
            outgoing,
            queue,
            everExposed,
            rng,
            connections,
          });
        }
        if ((decision.action === "follow" || decision.action === "adopt") && source) {
          createFollowEdge(persona, source, r, { connections, outgoing });
        }

        const { interaction } = interactionEngine.record(
          persona,
          decision,
          ticket.sourceId,
          r,
          newTargetIds,
        );
        round.interactions.push(interaction);
        persona.currentState = ACTION_STATE[decision.action] ?? "engaged";

        tally(round, decision.action);
        if (ENGAGED_ACTIONS.has(decision.action)) round.engagements += 1;
      }

      // ---- termination conditions --------------------------------------
      const reached = everExposed.size;
      const pop = personas.size;
      if (r >= maxRounds) {
        round.terminationReason = "maximum rollout waves reached";
      } else if (reached / pop >= 0.98) {
        round.terminationReason = "rollout threshold reached (100% of user base)";
      }

      rounds.push(round);
      if (round.terminationReason) break;
    }

    return {
      personas: [...personas.values()],
      network: { ...input.network, connections },
      rounds,
      events: interactionEngine.events,
      interactions: interactionEngine.interactions,
    };
  }

  async runWithAgents(
    input: PropagationInput,
    runtime: PersonaAgentRuntime,
  ): Promise<PropagationResult> {
    const { content, config, appFiles } = input;
    const rng = new Rng(deriveSeed(config.randomSeed, "propagation"));
    const decisionEngine = new PersonaDecisionEngine(content, config, appFiles);
    const interactionEngine = new InteractionEngine();

    const personas = new Map(
      input.personas.map((p) => [
        p.id,
        { ...p, engagementHistory: [...p.engagementHistory], networkConnections: [...p.networkConnections] },
      ]),
    );
    const connections = input.network.connections.map((c) => ({
      ...c,
      activated: false,
      activatedRound: null,
    }));
    const outgoing = new Map<string, PersonaConnection[]>();
    for (const p of personas.values()) outgoing.set(p.id, []);
    for (const c of connections) outgoing.get(c.sourceId)?.push(c);

    const everExposed = new Set<string>();
    const rounds: SimulationRound[] = [];

    let queue = new Map<string, ExposureTicket>();
    for (const id of input.seedIds) {
      const seed = personas.get(id);
      if (!seed) continue;
      seed.isSeed = true;
      everExposed.add(id);

      const decision = decisionEngine.decide(
        {
          persona: seed,
          source: null,
          relationshipStrength: 1.0,
          round: 0,
          previousExposure: 0,
        },
        rng,
      );

      interactionEngine.seed(seed, decision);
      seed.currentState = ACTION_STATE[decision.action] ?? "engaged";
      seed.engagementHistory.push({
        round: 0,
        action: decision.action,
        rating: decision.rating,
        customerReview: decision.customerReview,
        watchedPct: decision.watchedPct,
        engagementScore: decision.engagementScore,
        probability: decision.probability,
        reason: decision.reason,
        sourcePersonaId: null,
        factors: decision.factors,
        decidedBy: decision.decidedBy,
        sentiment: decision.sentiment,
        viralityScore: decision.viralityScore,
        predictedShareProbability: decision.predictedShareProbability,
      });

      enqueueShareTargets(seed, 0, { personas, outgoing, queue, everExposed, rng, connections });
    }

    const maxRounds = Math.max(1, config.rounds);
    for (let r = 1; r <= maxRounds; r++) {
      // Progressive rollout: ensure each wave rolls out to a slice of the unreached user base
      const unreached = [...personas.values()].filter((p) => !everExposed.has(p.id) && !queue.has(p.id));
      if (unreached.length > 0) {
        const wavesRemaining = maxRounds - r + 1;
        const waveSliceSize = Math.max(1, Math.ceil(unreached.length / wavesRemaining));
        for (const nextP of unreached.slice(0, waveSliceSize)) {
          queue.set(nextP.id, { sourceId: null, strength: 0.5 });
        }
      }

      const batch = [...queue.entries()];
      queue = new Map();

      const round = emptyRound(r, maxRounds);
      if (batch.length === 0) {
        round.terminationReason = "rollout completed — no remaining cohorts";
        rounds.push(round);
        break;
      }

      const items: AgentDecisionItem[] = [];
      const meta = new Map<
        string,
        { persona: Persona; sourceId: string | null; source: Persona | null; strength: number }
      >();

      for (const [pid, ticket] of batch) {
        const persona = personas.get(pid);
        if (!persona || persona.isSeed) continue;

        const previousExposure = persona.exposureCount;
        persona.exposureCount += 1;
        if (!everExposed.has(pid)) {
          everExposed.add(pid);
          round.newlyExposed += 1;
        }
        if (persona.currentState === "neutral" || persona.currentState === "target") {
          persona.currentState = "exposed";
        }

        const source = ticket.sourceId ? personas.get(ticket.sourceId) ?? null : null;
        const decisionCtx = {
          persona,
          source,
          relationshipStrength: ticket.strength,
          round: r,
          previousExposure,
        };
        const factors = decisionEngine.buildFactors(decisionCtx);
        const watchedPct = clamp(
          persona.behaviorProfile.attentionSpan * 0.35 +
            content.visualQuality * 0.3 +
            0.2 +
            rng.range(-0.05, 0.05),
        );
        const agentCtx = buildPersonaAgentContext(persona, content, source, r);
        const cacheKey = contextCacheKey(agentCtx);

        items.push({
          key: cacheKey,
          context: agentCtx,
          fallback: () => decisionEngine.decide(decisionCtx, rng),
          factors,
          watchedPct,
        });

        meta.set(cacheKey, {
          persona,
          sourceId: ticket.sourceId,
          source,
          strength: ticket.strength,
        });
      }

      const results = await runtime.decideRound(items);

      for (const [key, res] of results) {
        const m = meta.get(key);
        if (!m) continue;
        const { persona } = m;
        const decision = res.decision;

        persona.engagementHistory.push({
          round: r,
          action: decision.action,
          rating: decision.rating,
          customerReview: decision.customerReview,
          watchedPct: decision.watchedPct,
          engagementScore: decision.engagementScore,
          probability: decision.probability,
          reason: decision.reason,
          sourcePersonaId: m.sourceId,
          factors: decision.factors,
          decidedBy: decision.decidedBy,
          sentiment: decision.sentiment,
          viralityScore: decision.viralityScore,
          predictedShareProbability: decision.predictedShareProbability,
        });

        let newTargetIds: string[] = [];
        if (decision.action !== "pass" && decision.action !== "ignore") {
          newTargetIds = enqueueShareTargets(persona, r, {
            personas,
            outgoing,
            queue,
            everExposed,
            rng,
            connections,
          });
        }
        if ((decision.action === "follow" || decision.action === "adopt") && m.source) {
          createFollowEdge(persona, m.source, r, { connections, outgoing });
        }

        const { interaction } = interactionEngine.record(persona, decision, m.sourceId, r, newTargetIds);
        round.interactions.push(interaction);
        persona.currentState = ACTION_STATE[decision.action] ?? "engaged";
        tally(round, decision.action);
        if (ENGAGED_ACTIONS.has(decision.action)) round.engagements += 1;
      }

      const reached = everExposed.size;
      const pop = personas.size;
      if (r >= maxRounds) round.terminationReason = "maximum rollout waves reached";
      else if (reached / pop >= 0.98)
        round.terminationReason = "rollout threshold reached (100% of user base)";

      rounds.push(round);
      if (round.terminationReason) break;
    }

    return {
      personas: [...personas.values()],
      network: { ...input.network, connections },
      rounds,
      events: interactionEngine.events,
      interactions: interactionEngine.interactions,
    };
  }
}

function emptyRound(index: number, maxRounds: number): SimulationRound {
  return {
    index,
    label: `Rollout Wave ${index} / ${maxRounds}`,
    newlyExposed: 0,
    engagements: 0,
    watches: 0,
    likes: 0,
    comments: 0,
    shares: 0,
    saves: 0,
    follows: 0,
    ignores: 0,
    adoptions: 0,
    abandonments: 0,
    issuesReported: 0,
    interactions: [],
    terminationReason: null,
  };
}

interface ShareCtx {
  personas: Map<string, Persona>;
  outgoing: Map<string, PersonaConnection[]>;
  queue: Map<string, ExposureTicket>;
  everExposed: Set<string>;
  rng: Rng;
  connections: PersonaConnection[];
}

function enqueueShareTargets(
  persona: Persona,
  round: number,
  ctx: ShareCtx,
): string[] {
  const spec = ARCHETYPES[persona.archetype] ?? ARCHETYPES.power_user;
  const conns = ctx.outgoing.get(persona.id) ?? [];
  if (conns.length === 0) return [];

  const ranked = conns
    .map((c) => ({
      c,
      score:
        c.strength * 0.7 +
        (ctx.everExposed.has(c.targetId) ? -0.4 : 0.35) +
        ctx.rng.next() * 0.15,
    }))
    .sort((a, b) => b.score - a.score);

  const reachFactor = persona.isSeed ? Math.min(1, spec.outboundReach + 0.3) : spec.outboundReach;
  const budget = Math.max(persona.isSeed ? 3 : 1, Math.round(conns.length * reachFactor));
  const newlyReached: string[] = [];

  for (const { c } of ranked.slice(0, budget)) {
    const target = ctx.personas.get(c.targetId);
    if (!target || target.isSeed) continue;

    c.activated = true;
    if (c.activatedRound == null) c.activatedRound = round + 1;

    const strength = clamp(c.strength * (0.6 + persona.influenceScore * 0.6));
    const existing = ctx.queue.get(c.targetId);
    if (!existing || existing.strength < strength) {
      ctx.queue.set(c.targetId, { sourceId: persona.id, strength });
    }
    if (!ctx.everExposed.has(c.targetId)) newlyReached.push(c.targetId);
  }

  return newlyReached;
}

function createFollowEdge(
  follower: Persona,
  target: Persona,
  round: number,
  ctx: { connections: PersonaConnection[]; outgoing: Map<string, PersonaConnection[]> },
): void {
  const exists = (ctx.outgoing.get(follower.id) ?? []).some(
    (c) => c.targetId === target.id,
  );
  if (exists) return;

  const edge: PersonaConnection = {
    id: `e-${follower.id}-${target.id}`,
    sourceId: follower.id,
    targetId: target.id,
    type: "follows",
    strength: clamp(0.45 + target.influenceScore * 0.4),
    activated: true,
    activatedRound: round,
    createdRound: round,
  };
  ctx.connections.push(edge);
  ctx.outgoing.get(follower.id)?.push(edge);
  follower.networkConnections.push(target.id);
}

function tally(round: SimulationRound, action: PersonaAction): void {
  switch (action) {
    case "adopt":
      round.adoptions = (round.adoptions || 0) + 1;
      round.shares += 1;
      break;
    case "praise":
      round.likes += 1;
      break;
    case "critique":
      round.comments += 1;
      break;
    case "report_issue":
      round.issuesReported = (round.issuesReported || 0) + 1;
      round.comments += 1;
      break;
    case "abandon":
      round.abandonments = (round.abandonments || 0) + 1;
      round.ignores += 1;
      break;
    case "churn":
      round.abandonments = (round.abandonments || 0) + 1;
      round.ignores += 1;
      break;
    case "pass":
      round.ignores += 1;
      break;
    case "watch":
      round.watches += 1;
      break;
    case "like":
      round.likes += 1;
      break;
    case "comment":
      round.comments += 1;
      break;
    case "share":
      round.shares += 1;
      break;
    case "save":
      round.saves += 1;
      break;
    case "follow":
      round.follows += 1;
      break;
    case "ignore":
      round.ignores += 1;
      break;
  }
}
