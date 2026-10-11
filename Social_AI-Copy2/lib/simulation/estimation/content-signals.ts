import type { ContentProfile, ContentSignalsExtended } from "@/types";
import { clamp } from "@/lib/utils";

/**
 * LAYER 1 — content analysis.
 *
 * Derives the behavioural signal set from the base `ContentProfile` dimensions
 * plus content-type / tone heuristics. This is deterministic; an LLM analyzer
 * can override any field. The signals are the ONLY content-side input to the
 * response and diffusion models — no downstream code reads raw tone strings.
 */

const ENTERTAINMENT_TYPES = new Set(["entertainment", "story"]);

export function deriveContentSignals(
  base: Pick<
    ContentProfile,
    | "contentType"
    | "tone"
    | "technicalComplexity"
    | "novelty"
    | "utility"
    | "emotionalIntensity"
    | "credibility"
    | "visualQuality"
    | "callToAction"
    | "estimatedWatchThrough"
    | "topics"
  >,
  hints?: Partial<ContentSignalsExtended>,
): ContentSignalsExtended {
  const isEnt = ENTERTAINMENT_TYPES.has(base.contentType);
  const isEducational =
    base.contentType === "tutorial" || base.contentType === "case_study";
  const tone = base.tone;

  // primitives ----------------------------------------------------------
  const relatability = clamp(
    (1 - base.technicalComplexity) * 0.55 +
      (isEnt ? 0.3 : 0.05) +
      (tone === "inspirational" || tone === "entertaining" ? 0.15 : 0) +
      base.emotionalIntensity * 0.15,
  );
  const humor = clamp(
    (isEnt ? 0.45 : 0.05) +
      (tone === "entertaining" ? 0.35 : 0) +
      base.emotionalIntensity * 0.2 +
      (1 - base.technicalComplexity) * 0.1,
  );
  const surprise = clamp(base.novelty * 0.55 + humor * 0.3 + base.emotionalIntensity * 0.2);
  const absurdity = clamp(humor * 0.55 + surprise * 0.3 + (isEnt ? 0.15 : 0));
  const visualImmediacy = clamp(
    base.visualQuality * 0.6 + (1 - base.technicalComplexity) * 0.3 + 0.1,
  );
  const hookStrength = clamp(
    base.estimatedWatchThrough * 0.55 + surprise * 0.2 + visualImmediacy * 0.25,
  );
  const replayability = clamp(
    base.estimatedWatchThrough * 0.4 + humor * 0.3 + surprise * 0.2 + visualImmediacy * 0.1,
  );
  const identitySignaling = clamp(
    base.novelty * 0.3 +
      (base.topics.length <= 2 ? 0.25 : 0.1) + // tighter topic = stronger identity signal
      (tone === "inspirational" ? 0.2 : 0) +
      humor * 0.2,
  );
  const socialCurrency = clamp(
    base.novelty * 0.35 + identitySignaling * 0.3 + humor * 0.2 + surprise * 0.15,
  );

  // controversy: default LOW — only promotional/low-credibility/opinion tone lifts it
  const controversy = clamp(
    (tone === "promotional" ? 0.15 : 0) +
      (1 - base.credibility) * 0.25 +
      base.emotionalIntensity * 0.15 -
      humor * 0.15,
    0,
    0.85,
  );
  const commentability = clamp(
    controversy * 0.55 +
      base.emotionalIntensity * 0.2 +
      (isEducational ? 0.15 : 0) + // "how did you do that?"
      relatability * 0.15,
  );
  const saveability = clamp(
    base.utility * 0.55 +
      (isEducational ? 0.25 : 0) +
      (tone === "inspirational" ? 0.2 : 0) +
      base.novelty * 0.1,
  );

  const shareability = clamp(
    humor * 0.24 +
      surprise * 0.18 +
      relatability * 0.16 +
      absurdity * 0.12 +
      socialCurrency * 0.12 +
      identitySignaling * 0.09 +
      visualImmediacy * 0.09,
  );

  const broadAppeal = clamp(
    relatability * 0.32 +
      (1 - base.technicalComplexity) * 0.24 +
      humor * 0.16 +
      visualImmediacy * 0.14 +
      (isEnt ? 0.14 : 0),
  );

  const derived: ContentSignalsExtended = {
    hookStrength,
    novelty: base.novelty,
    visualClarity: base.visualQuality,
    humor,
    emotionalIntensity: base.emotionalIntensity,
    surprise,
    relatability,
    replayability,
    utility: base.utility,
    controversy,
    socialCurrency,
    shareability,
    commentability,
    saveability,
    absurdity,
    identitySignaling,
    visualImmediacy,
    broadAppeal,
  };

  if (!hints) return derived;
  const out = { ...derived };
  for (const [k, v] of Object.entries(hints)) {
    if (typeof v === "number" && Number.isFinite(v)) {
      (out as Record<string, number>)[k] = clamp(v);
    }
  }
  // re-derive the two composites if a primitive was overridden but the composite wasn't
  if (hints.shareability === undefined) {
    out.shareability = clamp(
      out.humor * 0.24 +
        out.surprise * 0.18 +
        out.relatability * 0.16 +
        out.absurdity * 0.12 +
        out.socialCurrency * 0.12 +
        out.identitySignaling * 0.09 +
        out.visualImmediacy * 0.09,
    );
  }
  if (hints.broadAppeal === undefined) {
    out.broadAppeal = clamp(
      out.relatability * 0.32 +
        (1 - base.technicalComplexity) * 0.24 +
        out.humor * 0.16 +
        out.visualImmediacy * 0.14 +
        (isEnt ? 0.14 : 0),
    );
  }
  return out;
}

export function blankContentSignals(): ContentSignalsExtended {
  const zero = 0.4;
  return {
    hookStrength: zero,
    novelty: zero,
    visualClarity: zero,
    humor: 0.2,
    emotionalIntensity: zero,
    surprise: 0.3,
    relatability: zero,
    replayability: 0.3,
    utility: zero,
    controversy: 0.1,
    socialCurrency: 0.3,
    shareability: 0.3,
    commentability: 0.2,
    saveability: 0.3,
    absurdity: 0.15,
    identitySignaling: 0.3,
    visualImmediacy: zero,
    broadAppeal: 0.35,
  };
}

/** Human-readable list of the signal keys, for UI. */
export const CONTENT_SIGNAL_KEYS: (keyof ContentSignalsExtended)[] = [
  "hookStrength",
  "novelty",
  "visualClarity",
  "humor",
  "emotionalIntensity",
  "surprise",
  "relatability",
  "replayability",
  "utility",
  "controversy",
  "socialCurrency",
  "shareability",
  "commentability",
  "saveability",
  "absurdity",
  "identitySignaling",
  "visualImmediacy",
  "broadAppeal",
];

export const CONTENT_SIGNAL_LABELS: Record<keyof ContentSignalsExtended, string> = {
  hookStrength: "Hook strength",
  novelty: "Novelty",
  visualClarity: "Visual clarity",
  humor: "Humor",
  emotionalIntensity: "Emotional intensity",
  surprise: "Surprise",
  relatability: "Relatability",
  replayability: "Replayability",
  utility: "Utility",
  controversy: "Controversy",
  socialCurrency: "Social currency",
  shareability: "Shareability (send potential)",
  commentability: "Commentability (discussion)",
  saveability: "Saveability (reference value)",
  absurdity: "Absurdity",
  identitySignaling: "Identity signaling",
  visualImmediacy: "Visual immediacy",
  broadAppeal: "Broad appeal",
};
