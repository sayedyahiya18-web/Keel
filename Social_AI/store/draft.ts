import type {
  AppFileAsset,
  AudienceConfig,
  ContentProfile,
  FeatureChangeType,
  PersonaDimensionKey,
  Simulation,
  SimulationConfig,
  VideoAsset,
} from "@/types";
import { DEFAULT_AUDIENCE, DEFAULT_SIM_CONFIG } from "@/lib/simulation/constants";

export interface DraftState {
  name: string;
  featureName: string;
  applicationCategory: string;
  changeType: FeatureChangeType;
  focusAreas: string[];
  pmPrompt: string;
  appFiles: AppFileAsset[];
  video: VideoAsset | null;
  contentProfile: ContentProfile | null;
  audience: AudienceConfig;
  config: SimulationConfig;
}

export function createEmptyDraft(): DraftState {
  return {
    name: "",
    featureName: "",
    applicationCategory: "B2B SaaS / Web App",
    changeType: "new_feature",
    focusAreas: ["Payment Gateway & Checkout Flow", "Login, SSO & Authentication"],
    pmPrompt: "Focus on testing whether customers find the payment checkout frictionless, any login redirect issues or confusion during authentication, and overall ease of navigation.",
    appFiles: [],
    video: null,
    contentProfile: null,
    audience: structuredClone(DEFAULT_AUDIENCE),
    config: { ...DEFAULT_SIM_CONFIG },
  };
}

export function applyProfileToConfig(
  config: SimulationConfig,
  profile: ContentProfile,
): SimulationConfig {
  return {
    ...config,
    contentQuality: Number(
      ((profile.visualQuality + profile.estimatedWatchThrough) / 2).toFixed(2),
    ),
    audienceRelevance: Number(
      (profile.utility * 0.5 + profile.credibility * 0.3 + profile.novelty * 0.2).toFixed(2),
    ),
  };
}

export function draftToSimulation(draft: DraftState, id: string): Simulation {
  const now = new Date().toISOString();
  return {
    id,
    name: draft.name.trim() || draft.featureName.trim() || "Feature review test",
    createdAt: now,
    updatedAt: now,
    status: "draft",
    appFiles: draft.appFiles,
    video: draft.video,
    focusAreas: draft.focusAreas,
    pmPrompt: draft.pmPrompt,
    contentProfile: draft.contentProfile,
    audience: structuredClone(draft.audience),
    config: { ...draft.config },
    personas: [],
    network: null,
    seedIds: [],
    rounds: [],
    events: [],
    metrics: null,
    verdict: null,
    projection: null,
    agentRun: null,
    phase: {
      status: "draft",
      message: "Not started",
      currentRound: 0,
      totalRounds: draft.config.rounds,
      progress: 0,
    },
  };
}

export type DimensionWeightPatch = {
  key: PersonaDimensionKey;
  value: number;
};
