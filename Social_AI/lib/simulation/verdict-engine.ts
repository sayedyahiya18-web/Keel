import type {
  ContentProfile,
  Persona,
  SimulationConfig,
  SimulationMetric,
  Verdict,
  VerdictLabel,
  ViralityClass,
  ViralityProjection,
} from "@/types";
import { formatPct } from "@/lib/utils";

export interface VerdictInput {
  metrics: SimulationMetric;
  personas: Persona[];
  content: ContentProfile | null;
  config: SimulationConfig;
  projection: ViralityProjection;
}

export class VerdictEngine {
  generate({ metrics, content, projection }: VerdictInput): Verdict {
    const csat = metrics.csatScorePct;
    const friction = metrics.frictionIndexPct;
    const rating = metrics.avgCustomerRating;
    const dropoff = metrics.dropoffRatePct;

    let label: VerdictLabel = "READY TO SHIP";
    let headline = "Feature is production ready — strong customer adoption and glowing reviews.";
    let explanation = "";
    let recommendedAction: Verdict["recommendedAction"] = "ship";

    if (friction > 0.55 || rating < 2.5 || dropoff > 0.5) {
      label = "BLOCKED - CRITICAL ISSUES";
      headline = "Critical blockers detected — severe customer friction and high churn/abandonment risk.";
      recommendedAction = "fix_payment_auth";
      explanation = `Simulation revealed high friction (${formatPct(friction)}) and an average rating of ${rating}/5. Customer personas experienced drop-offs during core validation steps. Rollout should be halted until critical edge cases are resolved.`;
    } else if (friction > 0.38 || rating < 3.5 || dropoff > 0.3) {
      label = "HIGH FRICTION RISK";
      headline = "High friction risk — key customer segments encounter drop-offs in focus flows.";
      recommendedAction = "iterate_ui";
      explanation = `Customer satisfaction is moderate (${formatPct(csat)}, ${rating}/5 stars). While early adopters and power users adopted the feature, first-time or security-conscious personas encountered noticeable friction in requested focus areas.`;
    } else if (friction > 0.22 || rating < 4.2) {
      label = "NEEDS POLISH";
      headline = "Promising update — minor UX polish and feedback improvements recommended before full rollout.";
      recommendedAction = "iterate_ui";
      explanation = `Feature is well-received with a ${rating}/5 star average and ${formatPct(csat)} customer satisfaction. Minor feedback was noted regarding secondary discoverability and tooltips.`;
    } else {
      label = "READY TO SHIP";
      headline = "High customer adoption & satisfaction — ready for general availability release.";
      recommendedAction = "ship";
      explanation = `Excellent customer reception with ${formatPct(csat)} CSAT, ${rating}/5 star average rating, and minimal friction (${formatPct(friction)}). Personas across all customer segments reported smooth task completion.`;
    }

    const drivers = buildDrivers(metrics, content);

    return {
      label,
      headline,
      explanation,
      drivers,
      confidence: projection.calibratedConfidence || 0.88,
      csatScore: csat,
      frictionIndex: friction,
      recommendedAction,
      viralityClass: projection.viralityClass,
      classDistribution: projection.classDistribution,
      projectedViews: projection.projectedViews,
    };
  }
}

function buildDrivers(m: SimulationMetric, c: ContentProfile | null): string[] {
  const d: string[] = [];

  d.push(
    `Customer Satisfaction (CSAT): ${formatPct(m.csatScorePct)} · Avg Rating: ${m.avgCustomerRating.toFixed(1)} / 5.0 stars.`,
  );
  d.push(
    `Feature Adoption Rate: ${formatPct(m.adoptionRatePct)} across ${m.reachedCount} simulated customer personas (Drop-off Rate: ${formatPct(m.dropoffRatePct)}).`,
  );
  d.push(
    `Overall Friction Index: ${formatPct(m.frictionIndexPct)} · Net Promoter Score (NPS): ${m.netPromoterScore > 0 ? `+${m.netPromoterScore}` : m.netPromoterScore}.`,
  );

  if (m.focusAreaMetrics && m.focusAreaMetrics.length > 0) {
    for (const fa of m.focusAreaMetrics.slice(0, 2)) {
      d.push(
        `Focus Area [${fa.area}]: ${fa.avgRating.toFixed(1)}★ rating (${fa.positiveCount} positive, ${fa.negativeCount} negative reviews).`,
      );
    }
  }

  if (c?.focusAreas && c.focusAreas.length > 0) {
    d.push(`Evaluated PM Focus Areas: ${c.focusAreas.join(", ")}.`);
  }

  return d;
}
