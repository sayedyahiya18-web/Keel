import type {
  AgentRunMeta,
  AppFileAsset,
  AudienceConfig,
  ContentProfile,
  NetworkGraph,
  Persona,
  SimulationConfig,
  SimulationEvent,
  SimulationMetric,
  SimulationRound,
  SimulationStatus,
  VideoAsset,
  Verdict,
  ViralityProjection,
} from "@/types";
import type { PersonaAgentRuntime } from "@/lib/agents/agent-runtime";
import { ARCHETYPES } from "./archetypes";
import {
  type ContentAnalyzer,
  getContentAnalyzer,
} from "./content-analyzer";
import { AI_AGENT_HARD_CAP, MATERIALIZE_CAP } from "./constants";
import { deriveContentSignals } from "./estimation/content-signals";
import { projectVirality } from "./estimation/virality-projection";
import { MetricsEngine } from "./metrics-engine";
import { NetworkGenerator } from "./network-generator";
import { PopulationGenerator, populationBreakdown } from "./population-generator";
import { PropagationEngine } from "./propagation-engine";
import { deriveSeed, Rng } from "./prng";
import { VerdictEngine } from "./verdict-engine";

export interface SimulateInput {
  audience: AudienceConfig;
  config: SimulationConfig;
  featureName?: string;
  appFiles?: AppFileAsset[];
  pmPrompt?: string;
  focusAreas?: string[];
  video?: VideoAsset | null;
  /** reuse an already-analyzed profile (replay / re-run) */
  contentProfile?: ContentProfile | null;
  /** AI mode: a configured runtime enables LLM-driven persona agents */
  agentRuntime?: PersonaAgentRuntime;
}

export interface SimulationOutput {
  contentProfile: ContentProfile;
  personas: Persona[];
  network: NetworkGraph;
  seedIds: string[];
  rounds: SimulationRound[];
  events: SimulationEvent[];
  metrics: SimulationMetric;
  verdict: Verdict;
  projection: ViralityProjection;
  agentRun: AgentRunMeta | null;
}

export interface PhaseUpdate {
  status: SimulationStatus;
  message: string;
  progress: number;
}

export type PhaseHook = (phase: PhaseUpdate) => void | Promise<void>;

/**
 * SimulationEngine — the top-level orchestrator. It owns no UI concerns and
 * composes the specialised sub-engines:
 *
 *   ContentAnalyzer → PopulationGenerator → NetworkGenerator
 *   → seed selection → PropagationEngine → MetricsEngine → VerdictEngine
 */
export class SimulationEngine {
  private analyzer: ContentAnalyzer;

  constructor(deps: { analyzer?: ContentAnalyzer } = {}) {
    this.analyzer = deps.analyzer ?? getContentAnalyzer();
  }

  async simulate(input: SimulateInput, onPhase?: PhaseHook): Promise<SimulationOutput> {
    const { audience, config, video } = input;

    // ---- content analysis --------------------------------------------
    await onPhase?.({ status: "analyzing", message: "Analyzing feature specifications & focus areas...", progress: 0.06 });
    const rawProfile =
      input.contentProfile ??
      (await this.analyzer.analyze({
        featureName: input.featureName,
        appFiles: input.appFiles,
        pmPrompt: input.pmPrompt,
        focusAreas: input.focusAreas,
        video: video
          ? { fileName: video.fileName, duration: video.duration, mimeType: video.mimeType }
          : null,
        targetDescription: audience.targetDescription,
        hints: {
          contentQuality: config.contentQuality,
          audienceRelevance: config.audienceRelevance,
          signalOverrides: config.contentSignalOverrides,
        },
      }));
    // Back-compat + calibration overrides applied to the final signal set.
    const contentProfile: ContentProfile = {
      ...rawProfile,
      signals: deriveContentSignals(rawProfile, {
        ...(rawProfile.signals ?? {}),
        ...(config.contentSignalOverrides ?? {}),
      }),
    };
    await onPhase?.({
      status: "analyzing",
      message: `Content profile — ${contentProfile.contentType.replace(/_/g, " ")} · ${contentProfile.topics
        .slice(0, 2)
        .join(", ")}`,
      progress: 0.15,
    });

    const aiActive = Boolean(config.aiMode && input.agentRuntime?.available);

    // ---- population --------------------------------------------------
    await onPhase?.({ status: "populating", message: "Creating persona population...", progress: 0.22 });
    const cap = aiActive
      ? Math.min(config.maxAgents, AI_AGENT_HARD_CAP, MATERIALIZE_CAP)
      : MATERIALIZE_CAP;
    const count = Math.min(audience.audienceSize, cap);
    const generated = new PopulationGenerator().generate({ audience, config, count });
    const breakdown = populationBreakdown(generated);
    await onPhase?.({
      status: "populating",
      message: `${generated.length} personas · ${breakdown.target} in-target · ${
        Object.keys(breakdown.byArchetype).length
      } archetypes`,
      progress: 0.36,
    });

    // ---- network ---------------------------------------------------
    await onPhase?.({ status: "networking", message: "Generating social network...", progress: 0.44 });
    const { personas: networked, network } = new NetworkGenerator().generate(generated, config);
    await onPhase?.({
      status: "networking",
      message: `${network.connections.length} relationships across ${network.clusterCount} communities`,
      progress: 0.56,
    });

    // ---- seeding -------------------------------------------------
    await onPhase?.({ status: "seeding", message: "Seeding initial agents...", progress: 0.62 });
    const seedIds = selectSeeds(networked, config);
    await onPhase?.({
      status: "seeding",
      message: `${seedIds.length} seed agents selected by influence and audience fit`,
      progress: 0.68,
    });

    // ---- propagation ------------------------------------------
    const propEngine = new PropagationEngine();
    const propInput = {
      personas: networked,
      network,
      seedIds,
      content: contentProfile,
      config,
      appFiles: input.appFiles,
    };
    let agentRun: AgentRunMeta | null = null;

    let propagation;
    if (aiActive && input.agentRuntime) {
      const startedAt = new Date().toISOString();
      await onPhase?.({
        status: "running",
        message: `Running ${count} persona agents on ${input.agentRuntime.client.provider} / ${input.agentRuntime.client.model}...`,
        progress: 0.74,
      });
      propagation = await propEngine.runWithAgents(propInput, input.agentRuntime);
      agentRun = input.agentRuntime.meta(startedAt);
    } else {
      await onPhase?.({
        status: "running",
        message: config.aiMode
          ? "AI mode requested but no LLM provider is configured — running the deterministic engine."
          : "Propagating through the network...",
        progress: 0.74,
      });
      propagation = propEngine.run(propInput);
      if (config.aiMode) {
        agentRun = {
          mode: "deterministic",
          provider: "none",
          model: "deterministic",
          requested: 0,
          llmCalls: 0,
          fallbacks: 0,
          cacheHits: 0,
          promptTokens: 0,
          completionTokens: 0,
          estimatedCostUsd: 0,
          startedAt: new Date().toISOString(),
          finishedAt: new Date().toISOString(),
          note: "No LLM provider configured. Set LLM_PROVIDER + an API key to run real agents.",
        };
      }
    }
    await onPhase?.({
      status: "running",
      message: `Cascade ran ${propagation.rounds.length} round${
        propagation.rounds.length === 1 ? "" : "s"
      } · ${propagation.events.length} events${
        agentRun && agentRun.mode === "ai"
          ? ` · ${agentRun.llmCalls} agent calls, ${agentRun.fallbacks} fallbacks`
          : ""
      }`,
      progress: 0.9,
    });

    // ---- sample metrics ------------------------------------
    const metrics = new MetricsEngine().compute(propagation.personas, propagation.rounds, config);

    // ---- Layers 3/5/2/4/6/7 — platform-level projection ---------------
    await onPhase?.({
      status: "running",
      message: "Projecting per-exposure response, recommendation reach and diffusion...",
      progress: 0.94,
    });
    const negativeSentimentShare =
      metrics.sentimentBreakdown.positive +
        metrics.sentimentBreakdown.neutral +
        metrics.sentimentBreakdown.negative >
      0
        ? metrics.sentimentBreakdown.negative /
          (metrics.sentimentBreakdown.positive +
            metrics.sentimentBreakdown.neutral +
            metrics.sentimentBreakdown.negative)
        : 0.1;
    const projection = projectVirality({
      profile: contentProfile,
      audience,
      randomSeed: config.randomSeed,
      sampleSignals: {
        negativeSentimentShare,
        sampleShareOfReactors: metrics.sampleShareOfReactorsPct,
      },
    });

    // ---- verdict (probabilistic, projection-driven) ---------------
    const verdict = new VerdictEngine().generate({
      metrics,
      personas: propagation.personas,
      content: contentProfile,
      config,
      projection,
    });
    await onPhase?.({ status: "running", message: "Computing virality classification and verdict...", progress: 0.98 });

    return {
      contentProfile,
      personas: propagation.personas,
      network: propagation.network,
      seedIds,
      rounds: propagation.rounds,
      events: propagation.events,
      metrics,
      verdict,
      projection,
      agentRun,
    };
  }
}

/** Seed selection: high influence, strong audience fit, content-aligned archetypes. */
export function selectSeeds(personas: Persona[], config: SimulationConfig): string[] {
  const rng = new Rng(deriveSeed(config.randomSeed, "seeds"));
  return [...personas]
    .map((p) => ({
      id: p.id,
      score:
        p.influenceScore * 0.45 +
        p.audienceFit * 0.25 +
        p.contentAffinity * 0.15 +
        ARCHETYPES[p.archetype].outboundReach * 0.1 +
        rng.next() * 0.1,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(1, config.seedCount))
    .map((r) => r.id);
}
