import type {
  AudienceConfig,
  ClassDistribution,
  ContentProfile,
  ReachEstimate,
  ViralityClass,
  ViralityProjection,
} from "@/types";
import { clamp } from "@/lib/utils";
import { Rng, deriveSeed } from "../prng";
import {
  CLASS_THRESHOLDS,
  DIFFUSION,
  HISTORICAL_CALIBRATION_FACTOR,
} from "./calibration-constants";
import { buildAudienceModel } from "./audience-model";
import {
  estimatePerExposureRates,
  per10kFromRates,
} from "./response-model";
import { estimateRecommendation } from "./recommendation-model";
import {
  deriveDiffusionParams,
  runDiffusionTrial,
} from "./diffusion-model";

export interface ProjectionInput {
  profile: ContentProfile;
  audience: AudienceConfig;
  randomSeed: number;
  /**
   * Optional evidence from the persona Monte-Carlo — used only to nudge the
   * satisfaction proxy, never to set the outcome.
   */
  sampleSignals?: {
    negativeSentimentShare: number;
    sampleShareOfReactors: number;
  };
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = clamp((p / 100) * (sorted.length - 1), 0, sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (idx - lo);
}

function classify(views: number): ViralityClass {
  if (views >= CLASS_THRESHOLDS.viral) return "viral";
  if (views >= CLASS_THRESHOLDS.breakout) return "breakout";
  if (views >= CLASS_THRESHOLDS.niche) return "niche";
  return "weak";
}

/**
 * Confidence in the classification. High when the mass concentrates on one class
 * OR on two ADJACENT classes (e.g. "definitely breakout-or-viral" is a confident
 * call even if the split within is uncertain).
 */
function classConfidence(dist: ClassDistribution): number {
  const ordered = [dist.weak, dist.niche, dist.breakout, dist.viral];
  const maxIdx = ordered.indexOf(Math.max(...ordered));
  const maxProb = ordered[maxIdx]!;
  const adjacent = Math.max(ordered[maxIdx - 1] ?? 0, ordered[maxIdx + 1] ?? 0);
  return clamp(0.45 * maxProb + 0.55 * Math.min(1, maxProb + adjacent));
}

/**
 * LAYER 7 — virality projection. Runs the diffusion Monte-Carlo and aggregates.
 * Deterministic given `randomSeed`.
 */
export function projectVirality(input: ProjectionInput): ViralityProjection {
  const { profile, audience } = input;
  const signals = profile.signals;
  const rng = new Rng(deriveSeed(input.randomSeed, "projection"));

  const audienceModel = buildAudienceModel(audience, signals);

  // ---- Layer 3: per-exposure response ---------------------------------
  const rates = estimatePerExposureRates({
    signals,
    affinity: audienceModel.effectiveAffinity,
    watchThrough: profile.estimatedWatchThrough,
  });
  const per10k = per10kFromRates(rates);

  // ---- Layer 5: recommendation amplification -------------------------
  const negSent = input.sampleSignals?.negativeSentimentShare ?? 0.1;
  const satisfaction = clamp(
    0.55 +
      signals.hookStrength * 0.25 +
      profile.estimatedWatchThrough * 0.25 -
      negSent * 0.6 -
      signals.controversy * 0.15,
  );
  const recommendation = estimateRecommendation({
    signals,
    rates,
    retention: profile.estimatedWatchThrough,
    satisfaction,
  });

  // ---- Layers 2/4/6: diffusion ------------------------------------
  const params = deriveDiffusionParams(
    signals,
    rates,
    recommendation.score,
    audienceModel,
  );

  const reachMultiples: number[] = [];
  let genSum = 0;
  let satSum = 0;
  let crossSum = 0;
  for (let i = 0; i < DIFFUSION.trials; i++) {
    const trial = runDiffusionTrial(params, audienceModel, rng);
    reachMultiples.push(trial.reachMultiple);
    genSum += trial.generations;
    satSum += trial.saturationPeriod;
    crossSum += trial.crossAudiencePenetration;
  }
  reachMultiples.sort((a, b) => a - b);

  const toViews = (m: number) => m * DIFFUSION.cohortViews;
  const reachMultiple: ReachEstimate = {
    p10: percentile(reachMultiples, 10),
    median: percentile(reachMultiples, 50),
    expected: reachMultiples.reduce((s, x) => s + x, 0) / reachMultiples.length,
    p90: percentile(reachMultiples, 90),
  };
  const projectedViews: ReachEstimate = {
    p10: Math.round(toViews(reachMultiple.p10)),
    median: Math.round(toViews(reachMultiple.median)),
    expected: Math.round(toViews(reachMultiple.expected)),
    p90: Math.round(toViews(reachMultiple.p90)),
  };

  // ---- Layer 7: class distribution -------------------------------
  const counts = { weak: 0, niche: 0, breakout: 0, viral: 0 };
  for (const m of reachMultiples) counts[classify(toViews(m))] += 1;
  const n = reachMultiples.length;
  const classDistribution: ClassDistribution = {
    weak: Number((counts.weak / n).toFixed(3)),
    niche: Number((counts.niche / n).toFixed(3)),
    breakout: Number((counts.breakout / n).toFixed(3)),
    viral: Number((counts.viral / n).toFixed(3)),
  };
  const breakoutProbability = Number(
    ((counts.breakout + counts.viral) / n).toFixed(3),
  );
  const viralProbability = Number((counts.viral / n).toFixed(3));

  const viralityClass: ViralityClass = (
    ["viral", "breakout", "niche", "weak"] as ViralityClass[]
  ).reduce((best, k) =>
    classDistribution[k] > classDistribution[best] ? k : best,
  );

  // ---- confidence calibration ----------------------------------
  // start from distribution concentration, then widen for a wide CI and for the
  // model's known validation error (see calibration.ts — MAPE ~0.4 → factor ~0.8).
  const concentration = classConfidence(classDistribution);
  const ciWidth =
    projectedViews.median > 0
      ? (projectedViews.p90 - projectedViews.p10) / projectedViews.median
      : 4;
  const ciPenalty = clamp(1 - Math.min(1, ciWidth / 6) * 0.4);
  const calibratedConfidence = Number(
    clamp(
      concentration * ciPenalty * HISTORICAL_CALIBRATION_FACTOR,
      0.15,
      0.85,
    ).toFixed(2),
  );

  const organicMultiplier = Number(
    Math.max(1, reachMultiple.median / Math.max(1, recommendation.multiplier * 0.001 + 1)).toFixed(
      2,
    ),
  );
  const algorithmicMultiplier = recommendation.multiplier;

  return {
    cohortViews: DIFFUSION.cohortViews,
    perExposureRates: rates,
    per10k,
    recommendation,
    projectedViews,
    reachMultiple,
    organicMultiplier: Number((1 + params.q * 6).toFixed(2)),
    algorithmicMultiplier,
    crossAudiencePenetration: Number((crossSum / n).toFixed(2)),
    expectedCascadeGenerations: Number((genSum / n).toFixed(1)),
    saturationPeriod: Math.round(satSum / n),
    decayHalfLifePeriods: Number(
      (Math.log(0.5) / Math.log(DIFFUSION.decayPerPeriod)).toFixed(1),
    ),
    breakoutProbability,
    viralProbability,
    classDistribution,
    viralityClass,
    calibratedConfidence,
    audienceTiers: audienceModel.tiers.map((t) => ({
      key: t.key,
      label: t.label,
      affinity: Number(t.affinity.toFixed(2)),
      reachedFraction: Number(
        clamp(reachMultiple.median / (t.size * params.marketPotentialMultiple + 1)).toFixed(2),
      ),
    })),
    bass: {
      p: Number(params.p.toFixed(4)),
      q: Number(params.q.toFixed(3)),
      marketPotentialMultiple: Number(params.marketPotentialMultiple.toFixed(0)),
    },
    assumptions: buildAssumptions(signals, recommendation, params),
  };
}

function buildAssumptions(
  signals: { shareability: number; broadAppeal: number; commentability: number; saveability: number },
  rec: { score: number; multiplier: number },
  params: { p: number; q: number; marketPotentialMultiple: number },
): string[] {
  return [
    `Shareability ${Math.round(signals.shareability * 100)} → send is the primary organic driver (q=${params.q.toFixed(2)}).`,
    `Recommendation score ${rec.score.toFixed(2)} → algorithmic multiplier ~${Math.round(rec.multiplier)}x (Bass p=${params.p.toFixed(3)}).`,
    `Broad appeal ${Math.round(signals.broadAppeal * 100)} → addressable audience ~${params.marketPotentialMultiple.toFixed(0)}x the 10k cohort.`,
    `Comments and saves modelled as rare (commentability ${Math.round(signals.commentability * 100)}, saveability ${Math.round(signals.saveability * 100)}) — not generic virality signals.`,
    "Algorithmic reach is a behavioural approximation, not Instagram's real ranker.",
  ];
}
