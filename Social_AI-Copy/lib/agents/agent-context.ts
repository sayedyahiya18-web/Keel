import type { ContentProfile, Persona } from "@/types";
import { ARCHETYPES } from "@/lib/simulation/archetypes";

export interface PersonaAgentContext {
  persona: {
    id: string;
    name: string;
    archetype: string;
    archetypeDescription: string;
    age: number;
    location: string;
    profession: string;
    interests: string[];
    traits: {
      technicalLevel: number;
      socialActivity: number;
      influenceScore: number;
      skepticism: number;
      audienceFit: number;
      contentAffinity: number;
      noveltySeeking: number;
    };
    isTarget: boolean;
  };
  network: {
    connectionCount: number;
    exposureCount: number;
  };
  content: {
    featureName?: string;
    type: string;
    summary: string;
    hook: string;
    tone: string;
    topics: string[];
    focusAreas?: string[];
    pmPrompt?: string;
    potentialFrictionPoints?: string[];
    detectedIssues?: string[];
    detectedSuccesses?: string[];
    executionVerified?: boolean;
    executionQuality?: number;
    isFlaky?: boolean;
    issueSeverity?: number;
    novelty: number;
    utility: number;
    credibility: number;
    technicalComplexity: number;
    visualQuality: number;
    callToAction: number;
    productCategory: string | null;
  };
  sharedBy: { name: string; archetype: string; influence: number } | null;
  round: number;
  priorActions: { round: number; action: string }[];
}

function pct(v: number): number {
  return Math.round(v * 100);
}

export function buildPersonaAgentContext(
  persona: Persona,
  content: ContentProfile,
  source: Persona | null,
  round: number,
): PersonaAgentContext {
  const spec = ARCHETYPES[persona.archetype] ?? ARCHETYPES.power_user;
  const sourceSpec = source ? (ARCHETYPES[source.archetype] ?? ARCHETYPES.power_user) : null;

  return {
    persona: {
      id: persona.id,
      name: persona.name,
      archetype: spec.label,
      archetypeDescription: spec.description,
      age: persona.age,
      location: persona.location,
      profession: persona.profession,
      interests: persona.interests,
      traits: {
        technicalLevel: pct(persona.technicalLevel),
        socialActivity: pct(persona.socialActivity),
        influenceScore: pct(persona.influenceScore),
        skepticism: pct(persona.skepticism),
        audienceFit: pct(persona.audienceFit),
        contentAffinity: pct(persona.contentAffinity),
        noveltySeeking: pct(persona.behaviorProfile.noveltySeeking),
      },
      isTarget: persona.isTarget,
    },
    network: {
      connectionCount: persona.networkConnections.length,
      exposureCount: persona.exposureCount,
    },
    content: {
      featureName: content.featureName,
      type: content.contentType.replace(/_/g, " "),
      summary: content.summary,
      hook: content.hook,
      tone: content.tone,
      topics: content.topics,
      focusAreas: content.focusAreas,
      pmPrompt: content.pmPrompt,
      potentialFrictionPoints: content.potentialFrictionPoints,
      detectedIssues: content.detectedIssues,
      detectedSuccesses: content.detectedSuccesses,
      executionVerified: content.executionVerified,
      executionQuality: content.executionQuality,
      isFlaky: content.isFlaky,
      issueSeverity: content.issueSeverity != null ? pct(content.issueSeverity) : 0,
      novelty: pct(content.novelty),
      utility: pct(content.utility),
      credibility: pct(content.credibility),
      technicalComplexity: pct(content.technicalComplexity),
      visualQuality: pct(content.visualQuality),
      callToAction: pct(content.callToAction),
      productCategory: content.productCategory,
    },
    sharedBy: source && sourceSpec
      ? {
          name: source.name,
          archetype: sourceSpec.label,
          influence: pct(source.influenceScore),
        }
      : null,
    round,
    priorActions: persona.engagementHistory
      .filter((e) => e.action !== "exposed")
      .map((e) => ({ round: e.round, action: e.action })),
  };
}

export function contextCacheKey(ctx: PersonaAgentContext): string {
  const p = ctx.persona;
  return [
    "pm-v1",
    p.id,
    p.archetype,
    p.traits.audienceFit,
    p.traits.skepticism,
    p.traits.socialActivity,
    ctx.content.featureName ?? "feature",
    (ctx.content.focusAreas ?? []).join(","),
    ctx.content.summary.length,
    ctx.content.topics.join(","),
    ctx.content.utility,
    ctx.content.credibility,
    ctx.round,
    ctx.network.exposureCount,
    ctx.sharedBy?.name ?? "seed",
  ].join("|");
}
