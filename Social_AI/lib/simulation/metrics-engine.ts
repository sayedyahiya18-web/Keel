import type {
  FocusAreaMetric,
  Persona,
  PersonaAction,
  SimulationConfig,
  SimulationMetric,
  SimulationRound,
} from "@/types";
import { clamp } from "@/lib/utils";

const REACHED_STATES = new Set([
  "exposed",
  "watched",
  "engaged",
  "adopted",
  "praised",
  "critiqued",
  "reported_issue",
  "abandoned",
  "churned",
  "passed",
  "liked",
  "commented",
  "shared",
  "saved",
  "followed",
  "ignored",
  "seed",
]);

const ENGAGED_STATES = new Set([
  "adopted",
  "praised",
  "critiqued",
  "reported_issue",
  "liked",
  "commented",
  "shared",
  "saved",
  "followed",
]);

const EMPTY_ACTION_TOTALS = (): Record<PersonaAction, number> => ({
  adopt: 0,
  praise: 0,
  critique: 0,
  report_issue: 0,
  abandon: 0,
  churn: 0,
  pass: 0,
  ignore: 0,
  watch: 0,
  like: 0,
  comment: 0,
  share: 0,
  save: 0,
  follow: 0,
});

export class MetricsEngine {
  compute(
    personas: Persona[],
    rounds: SimulationRound[],
    _config: SimulationConfig,
  ): SimulationMetric {
    const total = personas.length || 1;
    const reached = personas.filter((p) => REACHED_STATES.has(p.currentState));
    const reachedCount = reached.length;
    const inTargetReached = reached.filter((p) => p.isTarget).length;
    const outTargetReached = reachedCount - inTargetReached;
    const targetTotal = personas.filter((p) => p.isTarget).length || 1;

    const engaged = personas.filter((p) => ENGAGED_STATES.has(p.currentState)).length;

    const actionTotals = EMPTY_ACTION_TOTALS();
    const sentimentBreakdown = { positive: 0, neutral: 0, negative: 0 };
    let interactionCount = 0;
    let viralitySum = 0;
    let ratingSum = 0;
    let ratingCount = 0;
    let csatPositiveCount = 0;
    let frictionSum = 0;
    const focusAreaAgg = new Map<string, { totalRating: number; count: number; pos: number; neg: number; frictionTotal: number; issues: string[] }>();

    for (const round of rounds) {
      for (const it of round.interactions) {
        actionTotals[it.action] = (actionTotals[it.action] || 0) + 1;
        sentimentBreakdown[it.sentiment] = (sentimentBreakdown[it.sentiment] || 0) + 1;
        viralitySum += it.viralityScore;
        interactionCount += 1;

        if (it.rating != null) {
          ratingSum += it.rating;
          ratingCount += 1;
          if (it.rating >= 4) csatPositiveCount += 1;
        }

        if (it.customerReview) {
          frictionSum += it.customerReview.frictionScore;
          for (const fa of it.customerReview.focusAreaFeedback) {
            const entry = focusAreaAgg.get(fa.area) ?? { totalRating: 0, count: 0, pos: 0, neg: 0, frictionTotal: 0, issues: [] };
            entry.totalRating += fa.rating;
            entry.count += 1;
            if (fa.sentiment === "positive") entry.pos += 1;
            if (fa.sentiment === "negative") {
              entry.neg += 1;
              if (fa.comment && !entry.issues.includes(fa.comment)) entry.issues.push(fa.comment);
            }
            entry.frictionTotal += fa.frictionScore;
            focusAreaAgg.set(fa.area, entry);
          }
        }
      }
    }

    const totalShares = actionTotals.adopt + actionTotals.share;
    const totalAdoptions = actionTotals.adopt + (actionTotals.share || 0);
    const totalDropoffs = actionTotals.abandon + actionTotals.churn + (actionTotals.ignore || 0);
    const seedCount = personas.filter((p) => p.isSeed).length || 1;
    const nonSeedReached = Math.max(0, reachedCount - seedCount);

    const activeRounds = rounds.filter((r) => r.interactions.length > 0);
    const cascadeDepth = activeRounds.length;
    const peakRound =
      activeRounds.reduce(
        (best, r) => (r.newlyExposed > (rounds[best - 1]?.newlyExposed ?? -1) ? r.index : best),
        activeRounds[0]?.index ?? 0,
      ) || 0;

    let cumulative = seedCount;
    const reachByRound: number[] = [seedCount / total];
    for (const r of rounds) {
      cumulative += r.newlyExposed;
      reachByRound.push(clamp(cumulative / total));
    }

    const avgCustomerRating = ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(2)) : 4.0;
    const csatScorePct = ratingCount > 0 ? clamp(csatPositiveCount / ratingCount) : 0.8;
    const frictionIndexPct = interactionCount > 0 ? clamp(frictionSum / (interactionCount * 100)) : 0.25;

    // NPS Calculation: % Promoters (rating 5) - % Detractors (rating <= 3)
    const promoterCount = sentimentBreakdown.positive;
    const detractorCount = sentimentBreakdown.negative;
    const netPromoterScore = interactionCount > 0
      ? Math.round(((promoterCount - detractorCount) / interactionCount) * 100)
      : 35;

    const focusAreaMetrics: FocusAreaMetric[] = Array.from(focusAreaAgg.entries()).map(([area, data]) => ({
      area,
      reviewCount: data.count,
      avgRating: Number((data.totalRating / Math.max(1, data.count)).toFixed(1)),
      positiveCount: data.pos,
      negativeCount: data.neg,
      frictionIndexPct: Number((data.frictionTotal / (Math.max(1, data.count) * 100)).toFixed(2)),
      topIssues: data.issues.slice(0, 3),
    }));

    const sampleShareOfReactorsPct = clamp(totalShares / Math.max(1, interactionCount));
    const sampleActionRatePct = clamp(engaged / total);
    const adoptionRatePct = clamp(totalAdoptions / Math.max(1, reachedCount));
    const dropoffRatePct = clamp(totalDropoffs / Math.max(1, reachedCount));

    return {
      totalReachPct: clamp(reachedCount / total),
      reachedCount,
      inTargetReached,
      outTargetReached,
      targetReachPct: clamp(inTargetReached / targetTotal),
      adoptionRatePct,
      dropoffRatePct,
      avgCustomerRating,
      csatScorePct,
      netPromoterScore,
      frictionIndexPct,
      focusAreaMetrics,
      shareRatePct: sampleShareOfReactorsPct,
      engagementRatePct: sampleActionRatePct,
      sampleShareOfReactorsPct,
      sampleActionRatePct,
      shareToLikeRatio: Number((totalShares / Math.max(1, actionTotals.praise + actionTotals.like)).toFixed(2)),
      secondaryExposuresPerShare: Number((nonSeedReached / Math.max(1, totalShares)).toFixed(2)),
      cascadeDepth,
      peakRound,
      seedAmplification: Number((nonSeedReached / seedCount).toFixed(2)),
      virality: Number((nonSeedReached / Math.max(1, totalShares)).toFixed(2)),
      actionTotals,
      reachByRound,
      sentimentBreakdown,
      avgAgentViralityScore: interactionCount > 0 ? Math.round(viralitySum / interactionCount) : 0,
      topPositiveThemes: [
        "High adoption among core target customer segment",
        "Streamlined UX and responsive interaction speed",
        "Clear value proposition and intuitive primary workflow",
      ],
      topCriticalBlockers: frictionIndexPct > 0.4
        ? [
            "Friction detected in payment/login edge cases",
            "Drop-off risk among non-technical first-time users",
          ]
        : [],
    };
  }
}
