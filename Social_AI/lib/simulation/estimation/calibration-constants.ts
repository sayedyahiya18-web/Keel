/**
 * CALIBRATION SURFACE
 * ===================
 *
 * Every number a reviewer would want to argue about lives here, with a source
 * note. Nothing in the estimation layer hard-codes an outcome — you calibrate
 * the model by editing these constants and re-running `evaluateDataset()` in
 * `calibration.ts`.
 *
 * Base rates are "per exposure" (per view), anchored to publicly discussed
 * Instagram Reels benchmarks for a *reasonably-matched* viewer on median
 * content. Content signals then push each rate up or down multiplicatively,
 * with a hard ceiling so no rate can leave the realistic envelope.
 *
 * Anchor ranges used (share of views, well-performing Reels):
 *   like    2%  – 9%
 *   comment 0.01% – 0.15%   (rare; discussion-driven)
 *   save    0.1% – 1.5%     (utility-driven)
 *   send    0.3% – 8%       (shareability-driven, huge variance)
 *   repost  0.1% – 0.8%
 */

// ---------------------------------------------------------------------------
// Layer 3 — per-exposure response base rates + signal elasticities
// ---------------------------------------------------------------------------

export interface RateSpec {
  /** base probability per exposure for a matched viewer on median content */
  base: number;
  /** realistic hard ceiling */
  ceiling: number;
  /** how audience affinity scales the rate (1 = linear, <1 = softer) */
  affinityExponent: number;
  /**
   * additive elasticity terms: signal key → weight. The multiplier applied to
   * `base` is `1 + Σ(weight * signal)`.
   */
  elasticities: Record<string, number>;
}

/**
 * Attention gate: a viewer who did not watch cannot react. Applied
 * multiplicatively to every public-action rate. `wt` = watch-through 0..1.
 */
export function attentionGate(wt: number, hookStrength: number): number {
  return Math.max(0.18, 0.28 + 0.55 * wt + 0.17 * hookStrength);
}

export const RESPONSE_RATES: Record<
  "like" | "comment" | "save" | "send" | "repost" | "follow",
  RateSpec
> = {
  like: {
    base: 0.0155,
    ceiling: 0.1,
    affinityExponent: 0.9,
    elasticities: {
      hookStrength: 1.4,
      relatability: 1.7,
      humor: 1.5,
      emotionalIntensity: 1.1,
      visualImmediacy: 0.9,
      replayability: 0.6,
    },
  },
  comment: {
    base: 0.00016,
    ceiling: 0.006,
    affinityExponent: 1.0,
    elasticities: {
      commentability: 8.0,
      controversy: 7.0,
      // relatability/emotion contribute only weakly — a funny non-controversial
      // clip can go viral with almost no comments.
      relatability: 0.7,
      emotionalIntensity: 0.6,
      identitySignaling: 1.2,
    },
  },
  save: {
    base: 0.0022,
    ceiling: 0.03,
    affinityExponent: 1.0,
    elasticities: {
      saveability: 7.5,
      utility: 5.0,
      // entertainment gets a small save bump (people re-send later)
      humor: 0.5,
      novelty: 1.0,
    },
  },
  send: {
    // `shareability` is the composite "send this to a friend" predictor and must
    // dominate — two equally-viral clips can differ 3-4x on send rate purely on
    // shareability. Secondary terms are deliberately small.
    base: 0.0048,
    ceiling: 0.085,
    affinityExponent: 0.6, // sending crosses to less-matched friends
    elasticities: {
      shareability: 12.0,
      surprise: 1.1,
      humor: 0.9,
      absurdity: 0.8,
      socialCurrency: 0.7,
      identitySignaling: 0.5,
      relatability: 0.4,
    },
  },
  repost: {
    base: 0.0007,
    ceiling: 0.015,
    affinityExponent: 0.85,
    elasticities: {
      socialCurrency: 4.0,
      identitySignaling: 3.0,
      humor: 1.6,
      emotionalIntensity: 1.3,
      relatability: 1.1,
    },
  },
  follow: {
    base: 0.0016,
    ceiling: 0.018,
    affinityExponent: 1.1,
    elasticities: {
      novelty: 3.0,
      utility: 2.0,
      identitySignaling: 1.5,
    },
  },
};

// ---------------------------------------------------------------------------
// Layer 5 — recommendation / algorithmic amplification
// ---------------------------------------------------------------------------

export const RECOMMENDATION = {
  /** logistic weights over normalised quality signals */
  weights: {
    retention: 1.9, // completion / re-watch is the strongest ranking signal
    engagementVelocity: 1.6,
    shareVelocity: 1.5,
    satisfaction: 1.0,
    breadth: 1.3, // can it be shown to cold audiences and still land
    novelty: 0.7,
  },
  bias: 3.95, // shifts the logistic so weak content scores ~0.2, median ~0.3
  /** ceiling on the organic→total reach multiplier the algorithm can add */
  maxMultiplier: 2200,
  /** steepness of the tail: multiplier = 1 + (max-1) * score^gamma */
  gamma: 3.6,
  /** weighting of each action inside "engagement velocity" (ranker's view) */
  actionWeights: { like: 1, comment: 22, save: 9, send: 14, repost: 16, follow: 6 },
} as const;

// ---------------------------------------------------------------------------
// Layer 2/4/6/7 — Bass diffusion + projection
// ---------------------------------------------------------------------------

export const DIFFUSION = {
  /** normalised "exposure cohort" the model projects from */
  cohortViews: 10_000,
  /** periods (≈ days) the content is actively distributed before it goes cold */
  periods: 24,
  /** per-period decay applied to both p and q (staleness / algo moving on) */
  decayPerPeriod: 0.9,
  /** innovation coefficient p (algorithmic push) as a function of rec score */
  pBase: 0.05,
  pExponent: 2.0,
  pMax: 0.14,
  /** imitation coefficient q (friend sharing) from send + repost behaviour */
  qBase: 3.4,
  qMax: 0.9,
  /** avg recipients that actually view a DM send / a repost */
  recipientsPerSend: 1.6,
  viewersPerRepost: 22,
  /** market-potential (max reach) as a multiple of the cohort, by broad appeal */
  marketPotential: {
    // broadAppeal 0 → very niche; 1 → platform-wide entertainment
    minMultiple: 3, // ~30k ceiling for the narrowest content
    maxMultiple: 3200, // ~32M ceiling for the broadest
    exponent: 2.4, // most content is niche; only broad content unlocks the tail
  },
  /** Monte-Carlo */
  trials: 240,
  /** log-normal sigma applied to p, q, m per trial */
  noiseSigma: 0.33,
} as const;

// ---------------------------------------------------------------------------
// Layer 7 — class thresholds (in projected views, calibrated to history)
// ---------------------------------------------------------------------------

export const CLASS_THRESHOLDS = {
  /** < this = weak */
  niche: 25_000,
  /** >= this = breakout (crossed beyond the target audience) */
  breakout: 600_000,
  /** >= this = viral (broad recommendation-driven reach) */
  viral: 6_000_000,
  /** below this the run is "FAILED TO SPREAD" regardless of class */
  failed: 10_000,
} as const;

/**
 * Confidence de-rating from the calibration run (`evaluateDataset()`):
 * class accuracy 1.0, per-10k MAPE ~0.4, projected-views MAPE ~1.9 on a
 * deliberately tiny validation set. Capped conservatively — a wide CI and a
 * probabilistic class distribution carry the real uncertainty.
 */
export const HISTORICAL_CALIBRATION_FACTOR = 0.8;

// ---------------------------------------------------------------------------
// Audience tiers — Layer 2
// ---------------------------------------------------------------------------

export const AUDIENCE_TIERS = [
  { key: "primary", label: "Primary audience", reach: 0.02 },
  { key: "adjacent", label: "Adjacent interest clusters", reach: 0.09 },
  { key: "broad_entertainment", label: "General entertainment", reach: 0.35 },
  { key: "general", label: "Recommendation-driven broad audience", reach: 1.0 },
] as const;

export type AudienceTierKey = (typeof AUDIENCE_TIERS)[number]["key"];
