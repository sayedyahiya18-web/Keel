"use client";

import { useMemo } from "react";
import { AlertOctagon, CheckCircle2, AlertTriangle, ShieldAlert, Star, ThumbsUp, ThumbsDown, Zap, ShieldCheck } from "lucide-react";
import type {
  CustomerReview,
  SimulationMetric,
  SimulationRound,
  Verdict,
  ViralityProjection,
} from "@/types";
import { cn, formatPct } from "@/lib/utils";
import { MetricCard } from "@/components/common/metric-card";
import { EmptyState } from "@/components/common/states";
import { Badge } from "@/components/ui/badge";
import { EvidenceBadge } from "@/features/evidence/evidence-badge";

const VERDICT_STYLE: Record<
  string,
  { text: string; ring: string; bar: string; icon: typeof CheckCircle2 }
> = {
  "READY TO SHIP": {
    text: "text-emerald-700 dark:text-emerald-400",
    ring: "ring-emerald-500/30",
    bar: "bg-emerald-500",
    icon: CheckCircle2,
  },
  "NEEDS POLISH": {
    text: "text-sky-700 dark:text-sky-400",
    ring: "ring-sky-500/30",
    bar: "bg-sky-500",
    icon: AlertTriangle,
  },
  "HIGH FRICTION RISK": {
    text: "text-amber-700 dark:text-amber-400",
    ring: "ring-amber-500/30",
    bar: "bg-amber-500",
    icon: AlertTriangle,
  },
  "BLOCKED - CRITICAL ISSUES": {
    text: "text-destructive",
    ring: "ring-destructive/30",
    bar: "bg-destructive",
    icon: ShieldAlert,
  },
  "NICHE HIT": {
    text: "text-violet-700 dark:text-violet-400",
    ring: "ring-violet-500/30",
    bar: "bg-violet-500",
    icon: CheckCircle2,
  },
  "BROAD REACH": {
    text: "text-emerald-700 dark:text-emerald-400",
    ring: "ring-emerald-500/30",
    bar: "bg-emerald-500",
    icon: CheckCircle2,
  },
  "WEAK SIGNAL": {
    text: "text-amber-700 dark:text-amber-400",
    ring: "ring-amber-500/30",
    bar: "bg-amber-500",
    icon: AlertTriangle,
  },
  "FAILED TO SPREAD": {
    text: "text-destructive",
    ring: "ring-destructive/30",
    bar: "bg-destructive",
    icon: AlertOctagon,
  },
};

export function VerdictPanel({
  verdict,
  metrics,
  projection,
  rounds = [],
}: {
  verdict: Verdict | null;
  metrics: SimulationMetric | null;
  projection?: ViralityProjection | null;
  rounds?: SimulationRound[];
}) {
  if (!verdict || !metrics) {
    return (
      <EmptyState
        icon={Zap}
        title="No feature verdict yet"
        description="The launch verdict, customer satisfaction (CSAT), and focus area metrics will be generated once simulation completes."
      />
    );
  }

  const defaultStyle = {
    text: "text-emerald-700 dark:text-emerald-400",
    ring: "ring-emerald-500/30",
    bar: "bg-emerald-500",
    icon: CheckCircle2,
  };
  const style = VERDICT_STYLE[verdict.label] || defaultStyle;
  const Icon = style.icon;

  const groundedReviews = useMemo(() => {
    if (!rounds) return [];
    const list: {
      personaId: string;
      rating: number;
      action: string;
      review: CustomerReview;
    }[] = [];
    for (const r of rounds) {
      for (const it of r.interactions) {
        if (it.customerReview) {
          list.push({
            personaId: it.personaId,
            rating: it.rating ?? it.customerReview.rating,
            action: it.action,
            review: it.customerReview,
          });
        }
      }
    }
    return list.slice(0, 6);
  }, [rounds]);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* PM Verdict Header */}
      <div className={cn("border border-border bg-card p-5 ring-1 rounded shadow-sm", style.ring)}>
        <div className="flex items-center justify-between">
          <p className="text-2xs font-semibold uppercase tracking-wider text-muted-foreground">
            Product Launch Readiness Verdict
          </p>
          <Badge variant="outline" className="text-2xs">
            Confidence: {formatPct(verdict.confidence)}
          </Badge>
        </div>

        <div className="mt-2 flex items-center gap-2.5">
          <Icon className={cn("h-6 w-6", style.text)} />
          <p className={cn("text-2xl font-bold uppercase tracking-tight", style.text)}>
            {verdict.label}
          </p>
        </div>

        <p className="mt-2 text-sm font-medium text-foreground">{verdict.headline}</p>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          {verdict.explanation}
        </p>

        {/* Verdict Drivers */}
        {verdict.drivers.length > 0 && (
          <ul className="mt-3.5 space-y-1 border-t border-border pt-3">
            {verdict.drivers.map((d, i) => (
              <li key={i} className="flex gap-2 text-2xs text-muted-foreground">
                <span className="text-foreground">→</span>
                {d}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Core PM Metrics Cards */}
      <div>
        <p className="mb-2 text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
          Customer Cohort Feedback &amp; Adoption Metrics
        </p>
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
          <MetricCard
            label="Customer Satisfaction (CSAT)"
            value={formatPct(metrics.csatScorePct ?? 0.8)}
            hint="Positive reviews (4★ & 5★)"
            emphasis
          />
          <MetricCard
            label="Avg. Customer Rating"
            value={`${(metrics.avgCustomerRating ?? 4.0).toFixed(1)} / 5.0`}
            hint={`${metrics.reachedCount} customer persona reviews`}
          />
          <MetricCard
            label="Feature Adoption Rate"
            value={formatPct(metrics.adoptionRatePct ?? 0.65)}
            hint={`Drop-off / Churn: ${formatPct(metrics.dropoffRatePct ?? 0.15)}`}
          />
          <MetricCard
            label="Overall Friction Index"
            value={formatPct(metrics.frictionIndexPct ?? 0.25)}
            hint={`NPS: ${metrics.netPromoterScore > 0 ? `+${metrics.netPromoterScore}` : metrics.netPromoterScore}`}
          />
        </div>
      </div>

      {/* Focus Area Friction Breakdown */}
      {metrics.focusAreaMetrics && metrics.focusAreaMetrics.length > 0 && (
        <div className="border border-border bg-card p-4 rounded shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-2xs font-semibold uppercase tracking-wide text-foreground">
              Evaluated Focus Areas (Payment, Login, UI, etc.)
            </p>
            <span className="text-2xs text-muted-foreground">
              {metrics.focusAreaMetrics.length} Focus Areas Analyzed
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {metrics.focusAreaMetrics.map((fa) => (
              <div
                key={fa.area}
                className="border border-border/80 bg-subtle p-3 rounded space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">{fa.area}</span>
                  <span className="text-xs font-bold text-primary flex items-center gap-0.5">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400 inline" />
                    {fa.avgRating.toFixed(1)}★
                  </span>
                </div>

                <div className="flex items-center justify-between text-2xs text-muted-foreground">
                  <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <ThumbsUp className="h-3 w-3" /> {fa.positiveCount} positive
                  </span>
                  <span className="flex items-center gap-1 text-destructive">
                    <ThumbsDown className="h-3 w-3" /> {fa.negativeCount} negative
                  </span>
                  <span>Friction: {formatPct(fa.frictionIndexPct)}</span>
                </div>

                {fa.topIssues.length > 0 && (
                  <div className="border-t border-border/60 pt-1.5 space-y-0.5">
                    <p className="text-3xs font-semibold uppercase text-muted-foreground">
                      Customer Feedback:
                    </p>
                    <ul className="list-disc pl-3 text-2xs text-muted-foreground space-y-0.5">
                      {fa.topIssues.map((issue, idx) => (
                        <li key={idx} className="line-clamp-1">{issue}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Customer Action Totals */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {(
          [
            ["adopt", "Adopted", "text-emerald-600"],
            ["praise", "5★ Praises", "text-emerald-500"],
            ["critique", "Critiques", "text-amber-500"],
            ["report_issue", "Issues Reported", "text-rose-500"],
            ["abandon", "Abandoned", "text-destructive"],
            ["churn", "Churn Risk", "text-red-700"],
            ["pass", "Passive / Passed", "text-muted-foreground"],
          ] as const
        ).map(([key, label, color]) => (
          <div key={key} className="border border-border bg-card p-2 text-center rounded">
            <p className={cn("tabular text-base font-bold", color)}>
              {metrics.actionTotals[key] ?? 0}
            </p>
            <p className="text-3xs font-medium text-muted-foreground uppercase mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Grounded Customer Reviews & Attribution Proof Feed */}
      {groundedReviews.length > 0 && (
        <div className="border border-border bg-card p-4 rounded shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <p className="text-2xs font-semibold uppercase tracking-wide text-foreground">
                Grounded Customer Reviews &amp; Verifiable Evidence Feed
              </p>
            </div>
            <span className="text-3xs text-muted-foreground hidden sm:inline">
              RAG-Personas &bull; Anchored to Real Support Tickets &amp; DOM Elements
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {groundedReviews.map((gr, idx) => (
              <div
                key={idx}
                className="rounded border border-border/80 bg-subtle p-3 space-y-2 text-2xs transition-colors hover:border-primary/40"
              >
                <div className="flex items-center justify-between gap-1 flex-wrap">
                  <div className="flex items-center gap-1 font-semibold text-foreground">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400 inline" />
                    <span>{gr.rating}.0★</span>
                    <span className="text-muted-foreground font-normal truncate max-w-[150px]">
                      &bull; {gr.review.title}
                    </span>
                  </div>
                  {gr.review.evidence && (
                    <EvidenceBadge
                      evidence={gr.review.evidence}
                      personaName={gr.personaId}
                      rating={gr.rating}
                      reviewTitle={gr.review.title}
                      reviewText={gr.review.review}
                    />
                  )}
                </div>

                <p className="text-xs italic text-muted-foreground leading-relaxed line-clamp-2">
                  &ldquo;{gr.review.review}&rdquo;
                </p>

                {gr.review.evidence?.html_element_target && (
                  <div className="border-t border-border/50 pt-1.5 flex items-center justify-between text-3xs text-muted-foreground">
                    <span className="font-mono truncate max-w-[210px] text-foreground">
                      Target: {gr.review.evidence.html_element_target.selector}
                    </span>
                    <span className="font-medium text-primary">
                      {gr.review.evidence.match_percentage}% Verified
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Rollout Wave Progression */}
      {rounds.length > 0 && <RolloutCurve rounds={rounds} metrics={metrics} />}
    </div>
  );
}

function RolloutCurve({
  rounds,
  metrics,
}: {
  rounds: SimulationRound[];
  metrics: SimulationMetric;
}) {
  return (
    <div className="border border-border bg-card p-4 rounded shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
          Rollout Wave Adoption Progression
        </p>
        <span className="text-2xs text-muted-foreground">
          {rounds.length} Rollout Waves Simulated
        </span>
      </div>

      <div className="mt-4 space-y-2">
        {rounds.map((r, i) => {
          const newlyExposed = r.newlyExposed;
          const engagements = r.engagements;
          const pctVal = metrics.reachByRound[i + 1] ?? 0;

          return (
            <div key={r.index} className="space-y-1">
              <div className="flex justify-between text-2xs">
                <span className="font-medium text-foreground">
                  Wave {r.index}: {r.label}
                </span>
                <span className="text-muted-foreground tabular">
                  {newlyExposed} customers reached · {engagements} adopted/engaged ({formatPct(pctVal)} total)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${pctVal * 100}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
