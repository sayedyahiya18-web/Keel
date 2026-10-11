import type {
  AudienceConfig,
  ContentProfile,
  ContentSignalsExtended,
  ViralityClass,
} from "@/types";
import { DEFAULT_AUDIENCE } from "../constants";
import { blankContentSignals, deriveContentSignals } from "./content-signals";
import { CLASS_THRESHOLDS } from "./calibration-constants";
import { projectVirality } from "./virality-projection";

/**
 * CALIBRATION FRAMEWORK
 * =====================
 *
 * Ground-truth cases + an evaluator. The two Instagram Reels are VALIDATION
 * cases — the model is never fitted to them. A handful of synthetic anchor
 * outcomes stop the evaluation from being a 2-point line; replace them with real
 * measured data to tighten calibration.
 *
 * The evaluator runs the real model against each case's declared content signals
 * and reports MAE / MAPE / RMSE per per-10k metric, plus classification
 * precision / recall / F1 / confusion matrix and — specifically — the
 * false-negative rate for content that actually exceeded 1M and 10M views.
 */

export interface GroundTruthCase {
  id: string;
  kind: "validation" | "synthetic-anchor";
  description: string;
  audienceDescription: string;
  views: number;
  per10k: {
    likes: number;
    comments: number;
    shares: number;
    saves: number;
    reposts: number;
  };
  actualClass: ViralityClass;
  /** the content signals that describe this piece (overrides on the derived set) */
  signals: Partial<ContentSignalsExtended>;
}

export const GROUND_TRUTH: GroundTruthCase[] = [
  {
    id: "reel-13.1M",
    kind: "validation",
    description:
      "Visually funny / absurd Reel, broadly relatable, very high send rate. 13.15M views.",
    audienceDescription:
      "General entertainment audience — funny, relatable, absurd short-form video with broad appeal",
    views: 13_150_740,
    per10k: { likes: 602, comments: 3.47, shares: 614, saves: 52.5, reposts: 44.2 },
    actualClass: "viral",
    signals: {
      humor: 0.9,
      relatability: 0.85,
      absurdity: 0.85,
      surprise: 0.75,
      shareability: 0.9,
      socialCurrency: 0.7,
      visualImmediacy: 0.9,
      hookStrength: 0.85,
      replayability: 0.8,
      broadAppeal: 0.9,
      controversy: 0.05,
      commentability: 0.08,
      saveability: 0.14,
      utility: 0.1,
      identitySignaling: 0.5,
      emotionalIntensity: 0.6,
      novelty: 0.6,
    },
  },
  {
    id: "reel-14.5M",
    kind: "validation",
    description:
      "Broadly-appealing Reel, extremely high like rate, strong retention, moderate send rate. 14.54M views.",
    audienceDescription:
      "Broad audience — highly likeable, satisfying, replayable short-form video, moderate share intent",
    views: 14_540_742,
    per10k: { likes: 756.5, comments: 2.35, shares: 170.6, saves: 44.4, reposts: 27.2 },
    actualClass: "viral",
    signals: {
      humor: 0.6,
      relatability: 0.88,
      absurdity: 0.4,
      surprise: 0.45,
      shareability: 0.3,
      socialCurrency: 0.4,
      visualImmediacy: 0.92,
      hookStrength: 0.92,
      replayability: 0.9,
      broadAppeal: 0.93,
      controversy: 0.03,
      commentability: 0.05,
      saveability: 0.1,
      utility: 0.06,
      identitySignaling: 0.3,
      emotionalIntensity: 0.6,
      novelty: 0.45,
    },
  },
  // ---- synthetic anchors (typical outcomes, not measured) ----------------
  {
    id: "anchor-niche-tutorial-45k",
    kind: "synthetic-anchor",
    description: "Narrow, useful developer tutorial. ~45k views, high save rate, few sends.",
    audienceDescription:
      "Developers and technical founders interested in a specific tool tutorial",
    views: 45_000,
    per10k: { likes: 210, comments: 9, shares: 26, saves: 190, reposts: 8 },
    actualClass: "niche",
    signals: {
      humor: 0.05,
      relatability: 0.3,
      shareability: 0.22,
      broadAppeal: 0.18,
      utility: 0.85,
      saveability: 0.8,
      commentability: 0.2,
      controversy: 0.05,
      hookStrength: 0.5,
      visualImmediacy: 0.45,
      novelty: 0.4,
    },
  },
  {
    id: "anchor-failed-post-900",
    kind: "synthetic-anchor",
    description: "Low-quality promotional clip, weak hook. ~900 views.",
    audienceDescription: "Narrow B2B audience, promotional product clip, weak hook",
    views: 900,
    per10k: { likes: 60, comments: 2, shares: 5, saves: 8, reposts: 1 },
    actualClass: "weak",
    signals: {
      humor: 0.05,
      relatability: 0.15,
      shareability: 0.08,
      broadAppeal: 0.08,
      utility: 0.3,
      saveability: 0.15,
      hookStrength: 0.15,
      visualImmediacy: 0.2,
      novelty: 0.2,
      controversy: 0.05,
      surprise: 0.1,
      replayability: 0.12,
      emotionalIntensity: 0.15,
      socialCurrency: 0.1,
    },
  },
  {
    id: "anchor-mid-breakout-2.4M",
    kind: "synthetic-anchor",
    description: "Relatable lifestyle Reel that crossed into general audience. ~2.4M views.",
    audienceDescription: "Lifestyle / relatable audience, broadly appealing short video",
    views: 2_400_000,
    per10k: { likes: 480, comments: 7, shares: 260, saves: 60, reposts: 30 },
    actualClass: "breakout",
    signals: {
      humor: 0.55,
      relatability: 0.75,
      shareability: 0.62,
      broadAppeal: 0.68,
      surprise: 0.5,
      utility: 0.2,
      saveability: 0.25,
      commentability: 0.15,
      hookStrength: 0.7,
      visualImmediacy: 0.7,
      replayability: 0.6,
      novelty: 0.5,
      controversy: 0.05,
    },
  },
];

// ---------------------------------------------------------------------------

function minimalProfile(signals: ContentSignalsExtended): ContentProfile {
  return {
    contentType: "entertainment",
    topics: ["general"],
    keywords: [],
    productCategory: null,
    audienceSignals: [],
    targetAudienceSignals: [],
    technicalComplexity: 1 - signals.relatability * 0.5,
    novelty: signals.novelty,
    utility: signals.utility,
    emotionalIntensity: signals.emotionalIntensity,
    credibility: 0.6,
    visualQuality: signals.visualClarity,
    callToAction: 0.3,
    signals,
    summary: "calibration case",
    hook: "",
    tone: "entertaining",
    estimatedWatchThrough: signals.replayability * 0.5 + signals.hookStrength * 0.4 + 0.1,
    analyzedBy: "calibration",
  };
}

function audienceFor(description: string): AudienceConfig {
  const broad = /general|broad|entertainment|relatable|lifestyle/i.test(description);
  return {
    ...DEFAULT_AUDIENCE,
    targetDescription: description,
    audienceSize: broad ? 10_000 : 500,
    dimensionWeights: {
      ...DEFAULT_AUDIENCE.dimensionWeights,
      interests: broad ? 0.4 : 0.85,
      profession: broad ? 0.3 : 0.8,
      technicalSophistication: broad ? 0.3 : 0.8,
    },
  };
}

export interface CasePrediction {
  id: string;
  actualClass: ViralityClass;
  predictedClass: ViralityClass;
  actualViews: number;
  predictedViews: number;
  per10k: GroundTruthCase["per10k"];
  predictedPer10k: GroundTruthCase["per10k"];
}

export function predictCase(gt: GroundTruthCase): CasePrediction {
  const signals = deriveContentSignals(
    {
      contentType: "entertainment",
      tone: "entertaining",
      technicalComplexity: 1 - (gt.signals.relatability ?? 0.5) * 0.5,
      novelty: gt.signals.novelty ?? 0.5,
      utility: gt.signals.utility ?? 0.3,
      emotionalIntensity: gt.signals.emotionalIntensity ?? 0.5,
      credibility: 0.6,
      visualQuality: gt.signals.visualClarity ?? gt.signals.visualImmediacy ?? 0.6,
      callToAction: 0.3,
      estimatedWatchThrough:
        (gt.signals.replayability ?? 0.4) * 0.5 + (gt.signals.hookStrength ?? 0.5) * 0.4 + 0.1,
      topics: ["general"],
    },
    { ...blankContentSignals(), ...gt.signals },
  );
  const profile = minimalProfile(signals);
  const projection = projectVirality({
    profile,
    audience: audienceFor(gt.audienceDescription),
    randomSeed: 42,
  });

  return {
    id: gt.id,
    actualClass: gt.actualClass,
    predictedClass: projection.viralityClass,
    actualViews: gt.views,
    predictedViews: projection.projectedViews.median,
    per10k: gt.per10k,
    predictedPer10k: {
      likes: projection.per10k.likes,
      comments: projection.per10k.comments,
      shares: projection.per10k.shares,
      saves: projection.per10k.saves,
      reposts: projection.per10k.reposts,
    },
  };
}

export interface DatasetEvaluation {
  cases: CasePrediction[];
  perMetric: Record<
    "likes" | "comments" | "shares" | "saves" | "reposts",
    { mae: number; mape: number; rmse: number }
  >;
  viewsMape: number;
  classAccuracy: number;
  confusion: Record<ViralityClass, Record<ViralityClass, number>>;
  precision: Record<ViralityClass, number>;
  recall: Record<ViralityClass, number>;
  f1: Record<ViralityClass, number>;
  falseNegativeOver1M: number;
  falseNegativeOver10M: number;
}

const CLASSES: ViralityClass[] = ["weak", "niche", "breakout", "viral"];
const VIRAL_ISH = new Set<ViralityClass>(["breakout", "viral"]);

export function evaluateDataset(
  cases: GroundTruthCase[] = GROUND_TRUTH,
): DatasetEvaluation {
  const preds = cases.map(predictCase);
  const metricKeys = ["likes", "comments", "shares", "saves", "reposts"] as const;

  const perMetric = {} as DatasetEvaluation["perMetric"];
  for (const key of metricKeys) {
    let absSum = 0;
    let pctSum = 0;
    let sqSum = 0;
    let pctN = 0;
    for (const p of preds) {
      const a = p.per10k[key];
      const e = p.predictedPer10k[key];
      absSum += Math.abs(e - a);
      sqSum += (e - a) ** 2;
      if (a > 0.5) {
        pctSum += Math.abs(e - a) / a;
        pctN += 1;
      }
    }
    perMetric[key] = {
      mae: Number((absSum / preds.length).toFixed(2)),
      mape: Number((pctN ? pctSum / pctN : 0).toFixed(3)),
      rmse: Number(Math.sqrt(sqSum / preds.length).toFixed(2)),
    };
  }

  const viewsMape =
    preds.reduce(
      (s, p) => s + Math.abs(p.predictedViews - p.actualViews) / p.actualViews,
      0,
    ) / preds.length;

  const confusion = Object.fromEntries(
    CLASSES.map((a) => [a, Object.fromEntries(CLASSES.map((b) => [b, 0]))]),
  ) as DatasetEvaluation["confusion"];
  for (const p of preds) confusion[p.actualClass][p.predictedClass] += 1;

  const precision = {} as Record<ViralityClass, number>;
  const recall = {} as Record<ViralityClass, number>;
  const f1 = {} as Record<ViralityClass, number>;
  for (const c of CLASSES) {
    const tp = confusion[c][c];
    const predictedC = CLASSES.reduce((s, a) => s + confusion[a][c], 0);
    const actualC = CLASSES.reduce((s, b) => s + confusion[c][b], 0);
    const pr = predictedC ? tp / predictedC : 0;
    const rc = actualC ? tp / actualC : 0;
    precision[c] = Number(pr.toFixed(2));
    recall[c] = Number(rc.toFixed(2));
    f1[c] = Number((pr + rc ? (2 * pr * rc) / (pr + rc) : 0).toFixed(2));
  }

  const classAccuracy =
    preds.filter((p) => p.predictedClass === p.actualClass).length / preds.length;

  const over1M = preds.filter((p) => p.actualViews >= 1_000_000);
  const over10M = preds.filter((p) => p.actualViews >= 10_000_000);
  const falseNegativeOver1M = over1M.length
    ? over1M.filter((p) => !VIRAL_ISH.has(p.predictedClass)).length / over1M.length
    : 0;
  const falseNegativeOver10M = over10M.length
    ? over10M.filter((p) => p.predictedClass !== "viral").length / over10M.length
    : 0;

  return {
    cases: preds,
    perMetric,
    viewsMape: Number(viewsMape.toFixed(3)),
    classAccuracy: Number(classAccuracy.toFixed(2)),
    confusion,
    precision,
    recall,
    f1,
    falseNegativeOver1M: Number(falseNegativeOver1M.toFixed(2)),
    falseNegativeOver10M: Number(falseNegativeOver10M.toFixed(2)),
  };
}

export { CLASS_THRESHOLDS };
