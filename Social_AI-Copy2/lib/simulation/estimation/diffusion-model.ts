import type { ContentSignalsExtended, PerExposureRates } from "@/types";
import { clamp } from "@/lib/utils";
import type { Rng } from "../prng";
import { DIFFUSION } from "./calibration-constants";
import type { AudienceModel } from "./audience-model";

/**
 * LAYERS 2 / 4 / 6 / 7 — propagation, saturation, decay and reach projection.
 *
 * A discrete Bass diffusion:
 *   Δadopters(t) = [ p + q · F(t-1) ] · (M − adopters(t-1))
 * where
 *   p  = innovation coefficient  ≈ ALGORITHMIC PUSH  (from recommendation score)
 *   q  = imitation coefficient   ≈ FRIEND SHARING    (from send + repost rates)
 *   M  = market potential        ≈ ADDRESSABLE AUDIENCE (from broad appeal)
 *
 * p and q decay each period (content goes stale, the algo moves on). Reach is
 * reported as a multiple of the normalised exposure cohort.
 */

export interface DiffusionParams {
  /** innovation coefficient (algorithmic) */
  p: number;
  /** imitation coefficient (social) */
  q: number;
  /** market potential as a multiple of the cohort */
  marketPotentialMultiple: number;
}

export interface DiffusionTrial {
  reachMultiple: number; // cumulative adopters ÷ cohort
  generations: number; // periods with meaningful new adoption
  saturationPeriod: number; // period cumulative reach crossed 90% of M
  peakGrowthPeriod: number;
  crossAudiencePenetration: number; // 0..1, how deep into the tier stack
}

export function deriveDiffusionParams(
  signals: ContentSignalsExtended,
  rates: PerExposureRates,
  recommendationScore: number,
  audience: AudienceModel,
): DiffusionParams {
  const p =
    DIFFUSION.pBase *
    Math.pow(clamp(recommendationScore), DIFFUSION.pExponent);
  const pClamped = clamp(p, 0.00004, DIFFUSION.pMax);

  const socialPush =
    rates.send * DIFFUSION.recipientsPerSend +
    rates.repost * DIFFUSION.viewersPerRepost * 0.05; // reposts reach a feed, discounted
  const q = clamp(
    DIFFUSION.qBase * socialPush * (0.6 + audience.effectiveAffinity * 0.6),
    0.02,
    DIFFUSION.qMax,
  );

  const mp = DIFFUSION.marketPotential;
  const marketPotentialMultiple =
    mp.minMultiple +
    (mp.maxMultiple - mp.minMultiple) * Math.pow(clamp(signals.broadAppeal), mp.exponent);

  return { p: pClamped, q, marketPotentialMultiple };
}

export function runDiffusionTrial(
  params: DiffusionParams,
  audience: AudienceModel,
  rng: Rng,
  noise = DIFFUSION.noiseSigma,
): DiffusionTrial {
  // log-normal perturbation per trial
  const jitter = (v: number) => v * Math.exp((rng.next() - 0.5) * 2 * noise);
  let p = clamp(jitter(params.p), 0.00002, 0.2);
  let q = clamp(jitter(params.q), 0.01, 1.1);
  const M = Math.max(1, jitter(params.marketPotentialMultiple));

  let adopters = 1; // the cohort itself (1× cohort)
  let generations = 0;
  let saturationPeriod: number = DIFFUSION.periods;
  let peakGrowth = 0;
  let peakGrowthPeriod = 0;

  for (let t = 1; t <= DIFFUSION.periods; t++) {
    const F = adopters / M;
    const growth = (p + q * clamp(F)) * Math.max(0, M - adopters);
    if (growth > peakGrowth) {
      peakGrowth = growth;
      peakGrowthPeriod = t;
    }
    if (growth > 0.02 * M || growth > 0.5) generations = t;
    adopters += growth;
    if (adopters / M >= 0.9 && saturationPeriod === DIFFUSION.periods) {
      saturationPeriod = t;
    }
    // decay
    p *= DIFFUSION.decayPerPeriod;
    q *= DIFFUSION.decayPerPeriod;
  }

  const reachMultiple = Math.max(1, adopters);

  // cross-audience penetration: how far the reach implies we travelled through
  // the tier stack (log scale of reach vs. primary-tier size).
  let cumSize = 0;
  let cumCross = 1;
  let penetration = 0;
  for (let i = 0; i < audience.tiers.length; i++) {
    const tier = audience.tiers[i]!;
    cumCross *= tier.crossInProbability;
    cumSize += tier.size * cumCross;
    // if reachMultiple exceeds what the tiers up to here could hold (scaled), we crossed
    const capacityHere = cumSize * M * 0.6 + 1;
    if (reachMultiple >= capacityHere * 0.5) penetration = (i + 1) / audience.tiers.length;
  }

  return {
    reachMultiple,
    generations: Math.max(generations, 1),
    saturationPeriod,
    peakGrowthPeriod,
    crossAudiencePenetration: clamp(penetration || (reachMultiple > 30 ? 0.5 : 0.2)),
  };
}
