import type {
  ContentSignalsExtended,
  Per10kPrediction,
  PerExposureRates,
} from "@/types";
import { clamp } from "@/lib/utils";
import {
  attentionGate,
  DIFFUSION,
  RESPONSE_RATES,
  type RateSpec,
} from "./calibration-constants";

/**
 * LAYER 3 — initial response.
 *
 * Models P(action | exposure) separately for each observable action, as
 *   rate = clamp( base · affinity^k · (1 + Σ elasticity_i · signal_i) , 0, ceiling )
 *
 * Rates are per view. `affinity` is the mean audience match of the viewers being
 * modelled (Layer 2). The elasticities and bases are the calibration surface
 * (`calibration-constants.ts`) — no action is a generic "virality" signal.
 *
 * Design notes addressing the audited biases:
 *  - COMMENT base is ~90x smaller than LIKE and only lifts on controversy /
 *    commentability, so a funny non-controversial clip generates almost none.
 *  - SAVE lifts only on utility / saveability — near-zero for pure entertainment.
 *  - LIKE is the lowest-friction positive action and dominates the engaged mix.
 *  - SEND is driven by the `shareability` composite, not a global constant, so
 *    two equally-viral clips can differ 3-4x in send rate.
 */

function rateFor(
  spec: RateSpec,
  affinity: number,
  signals: ContentSignalsExtended,
): number {
  let mult = 1;
  const sigRecord = signals as unknown as Record<string, number>;
  for (const [key, weight] of Object.entries(spec.elasticities)) {
    const s = sigRecord[key];
    if (typeof s === "number") mult += weight * s;
  }
  const raw = spec.base * Math.pow(clamp(affinity, 0.02, 1), spec.affinityExponent) * mult;
  return clamp(raw, 0, spec.ceiling);
}

export interface ResponseModelInput {
  signals: ContentSignalsExtended;
  /** mean audience affinity of the exposed viewers */
  affinity: number;
  /** 0..1 completion / retention proxy */
  watchThrough: number;
}

export function estimatePerExposureRates(
  input: ResponseModelInput,
): PerExposureRates {
  const { signals, affinity } = input;
  const gate = attentionGate(clamp(input.watchThrough), signals.hookStrength);
  const like = clamp(rateFor(RESPONSE_RATES.like, affinity, signals) * gate, 0, RESPONSE_RATES.like.ceiling);
  const comment = clamp(
    rateFor(RESPONSE_RATES.comment, affinity, signals) * gate,
    0,
    RESPONSE_RATES.comment.ceiling,
  );
  const save = clamp(rateFor(RESPONSE_RATES.save, affinity, signals) * gate, 0, RESPONSE_RATES.save.ceiling);
  const send = clamp(rateFor(RESPONSE_RATES.send, affinity, signals) * gate, 0, RESPONSE_RATES.send.ceiling);
  const repost = clamp(
    rateFor(RESPONSE_RATES.repost, affinity, signals) * gate,
    0,
    RESPONSE_RATES.repost.ceiling,
  );
  const follow = rateFor(RESPONSE_RATES.follow, affinity, signals);

  // ignore = did not take ANY public action. Most exposures are ignores.
  const anyAction = clamp(like + comment + save + send + repost + follow);
  const attention = clamp(0.25 + 0.75 * clamp(input.watchThrough)) * clamp(0.4 + 0.6 * affinity);
  const ignore = clamp(1 - Math.max(anyAction, attention * (like + send) * 4), 0.4, 0.999);

  return { like, comment, save, send, repost, follow, ignore };
}

/** Convert per-exposure probabilities to the per-10k-views prediction. */
export function per10kFromRates(rates: PerExposureRates): Per10kPrediction {
  const N = 10_000;
  return {
    likes: Math.round(rates.like * N),
    comments: Math.round(rates.comment * N),
    shares: Math.round(rates.send * N),
    saves: Math.round(rates.save * N),
    reposts: Math.round(rates.repost * N),
  };
}

/**
 * "Engagement velocity" as a ranking system would weigh it — comments/sends/
 * saves count for far more than a like. Normalised to ~0..1.
 */
export function engagementVelocity(
  rates: PerExposureRates,
  weights: { like: number; comment: number; save: number; send: number; repost: number; follow: number },
): number {
  const weighted =
    rates.like * weights.like +
    rates.comment * weights.comment +
    rates.save * weights.save +
    rates.send * weights.send +
    rates.repost * weights.repost +
    rates.follow * weights.follow;
  // a very strong Reel sits around weighted ≈ 0.6-0.9; normalise against 1.2
  return clamp(weighted / 1.2);
}

export const COHORT_VIEWS = DIFFUSION.cohortViews;
