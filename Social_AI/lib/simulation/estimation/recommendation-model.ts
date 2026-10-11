import type {
  ContentSignalsExtended,
  PerExposureRates,
  RecommendationEstimate,
} from "@/types";
import { clamp } from "@/lib/utils";
import { RECOMMENDATION } from "./calibration-constants";
import { engagementVelocity } from "./response-model";

/**
 * LAYER 5 — platform amplification (behavioural approximation, NOT Instagram's
 * real ranker).
 *
 * The premise the audit demands: a Reel does not go viral because every viewer
 * shares it. It goes viral because a recommendation system observes strong
 * quality signals on a first cohort and pushes it to progressively colder,
 * larger audiences. Moderate sharing + strong retention + broad appeal can
 * therefore still produce tens of millions of views.
 *
 * We compute a `score` in [0,1] via a logistic over normalised quality signals,
 * then map it to an organic→total reach multiplier with a deliberately heavy
 * tail: only genuinely excellent content unlocks the large multipliers.
 */

export interface RecommendationInput {
  signals: ContentSignalsExtended;
  rates: PerExposureRates;
  /** 0..1 completion / retention */
  retention: number;
  /** 0..1 — 1 means viewers rarely scroll away fast or react negatively */
  satisfaction: number;
}

function logistic(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

export function estimateRecommendation(
  input: RecommendationInput,
): RecommendationEstimate {
  const { signals, rates } = input;
  const W = RECOMMENDATION.weights;

  const retention = clamp(input.retention * (0.7 + 0.3 * signals.replayability));
  const engVel = engagementVelocity(rates, RECOMMENDATION.actionWeights);
  const shareVel = clamp((rates.send * 12 + rates.repost * 16) / 1.1);
  const satisfaction = clamp(input.satisfaction);
  const breadth = signals.broadAppeal;
  const novelty = signals.novelty;

  const linear =
    W.retention * (retention - 0.5) +
    W.engagementVelocity * (engVel - 0.35) +
    W.shareVelocity * (shareVel - 0.3) +
    W.satisfaction * (satisfaction - 0.6) +
    W.breadth * (breadth - 0.4) +
    W.novelty * (novelty - 0.45) -
    (RECOMMENDATION.bias - 3.2);

  const score = clamp(logistic(linear));

  const multiplier =
    1 + (RECOMMENDATION.maxMultiplier - 1) * Math.pow(score, RECOMMENDATION.gamma);

  const drivers: { label: string; value: number }[] = [
    { label: "Retention / replay", value: Number(retention.toFixed(2)) },
    { label: "Engagement velocity", value: Number(engVel.toFixed(2)) },
    { label: "Share velocity", value: Number(shareVel.toFixed(2)) },
    { label: "Audience satisfaction", value: Number(satisfaction.toFixed(2)) },
    { label: "Broad appeal", value: Number(breadth.toFixed(2)) },
    { label: "Novelty", value: Number(novelty.toFixed(2)) },
  ];

  return { score: Number(score.toFixed(3)), multiplier: Number(multiplier.toFixed(1)), drivers };
}
