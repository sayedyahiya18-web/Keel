"use client";

import { MousePointerClick, Star, X, AlertTriangle, ThumbsUp, MessageSquare } from "lucide-react";
import type { DecisionFactors, Persona } from "@/types";
import { cn, formatPct, titleCase } from "@/lib/utils";
import { ARCHETYPES } from "@/lib/simulation/archetypes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { EvidenceBadge } from "@/features/evidence/evidence-badge";
import { EmptyState } from "@/components/common/states";

const ACTION_VARIANT: Record<
  string,
  "default" | "primary" | "success" | "warning" | "danger" | "outline"
> = {
  adopt: "success",
  praise: "success",
  critique: "warning",
  report_issue: "danger",
  abandon: "danger",
  churn: "danger",
  pass: "outline",
  like: "primary",
  save: "primary",
  follow: "primary",
  share: "success",
  comment: "warning",
  watch: "outline",
  ignore: "outline",
  seed: "default",
};

const FACTOR_LABELS: { key: keyof DecisionFactors; label: string; weight: number }[] = [
  { key: "audienceFit", label: "Target user fit", weight: 0.25 },
  { key: "contentUtility", label: "Feature utility", weight: 0.25 },
  { key: "interestMatch", label: "Workflow relevance", weight: 0.2 },
  { key: "contentAffinity", label: "Category affinity", weight: 0.15 },
  { key: "skepticism", label: "Friction vigilance", weight: 0.1 },
  { key: "socialActivity", label: "Feedback activity", weight: 0.05 },
];

export function PersonaInspector({
  persona,
  personasById,
  onClose,
}: {
  persona: Persona | null;
  personasById: Map<string, Persona>;
  onClose: () => void;
}) {
  if (!persona) {
    return (
      <EmptyState
        icon={MousePointerClick}
        title="No customer selected"
        description="Click any persona node in the cohort network to inspect their review, 1-5 star rating, and focus area feedback."
        className="h-full border-0 bg-transparent"
      />
    );
  }

  const archetype = ARCHETYPES[persona.archetype] ?? ARCHETYPES.power_user;
  const lastEvent = [...persona.engagementHistory]
    .reverse()
    .find((e) => e.action !== "exposed");
  const factors = lastEvent?.factors ?? null;
  const source = lastEvent?.sourcePersonaId
    ? personasById.get(lastEvent.sourcePersonaId)
    : null;

  const review = lastEvent?.customerReview;
  const rating = lastEvent?.rating ?? review?.rating ?? (lastEvent?.sentiment === "positive" ? 5 : lastEvent?.sentiment === "negative" ? 2 : 3);

  return (
    <div className="flex h-full flex-col">
      {/* Persona Header */}
      <div className="flex items-start justify-between gap-2 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-[13px] font-semibold uppercase tracking-wide">
              {persona.name}
            </h3>
            {persona.isSeed && <Badge variant="default">Beta Cohort</Badge>}
          </div>
          <p className="mt-0.5 text-2xs text-muted-foreground">
            {archetype.label} · {persona.profession} · {titleCase(persona.currentState)}
          </p>
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose}>
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="space-y-4 px-4 py-3">
          <p className="text-2xs italic text-muted-foreground">{archetype.description}</p>

          <Row label="Role" value={persona.profession} />
          <Row label="Location" value={persona.location} />
          <Row label="Age" value={String(persona.age)} />
          <div className="space-y-1">
            <Label>Daily Workflows &amp; Interests</Label>
            <div className="flex flex-wrap gap-1">
              {persona.interests.map((i) => (
                <Badge key={i} variant="outline" className="text-2xs">
                  {i}
                </Badge>
              ))}
            </div>
          </div>

          {/* Customer Traits */}
          <Section title="Customer Persona Traits">
            <Meter label="Tech literacy" value={persona.technicalLevel} />
            <Meter label="Security &amp; friction vigilance" value={persona.skepticism} />
            <Meter label="Feedback &amp; review propensity" value={persona.socialActivity} />
            <Meter label="Target segment match" value={persona.audienceFit} />
          </Section>

          {/* Customer Review & Reaction */}
          <Section title="Customer Review &amp; Decision">
            {lastEvent && lastEvent.action !== "seed" ? (
              <div className="space-y-2.5">
                {/* Action & Star Rating with Grounded Evidence Badge */}
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={cn(
                            "h-3.5 w-3.5",
                            idx < rating
                              ? "fill-amber-400 text-amber-400"
                              : "fill-muted text-muted-foreground/30",
                          )}
                        />
                      ))}
                      <span className="ml-1 text-xs font-semibold">{rating}.0 / 5.0</span>
                    </div>

                    {review?.evidence && (
                      <EvidenceBadge
                        evidence={review.evidence}
                        personaName={persona.name}
                        rating={rating}
                        reviewTitle={review?.title}
                        reviewText={review?.review || lastEvent.reason}
                      />
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant={
                        lastEvent.decidedBy === "agent"
                          ? "primary"
                          : lastEvent.decidedBy === "fallback"
                            ? "warning"
                            : "outline"
                      }
                    >
                      {lastEvent.decidedBy === "agent" ? "AI Customer" : "Deterministic"}
                    </Badge>
                    <Badge variant={ACTION_VARIANT[lastEvent.action] ?? "outline"}>
                      {lastEvent.action.replace("_", " ")}
                    </Badge>
                  </div>
                </div>

                {/* Review Text Box */}
                <div className="rounded border border-border bg-card p-3 shadow-sm space-y-1.5">
                  <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5 text-primary shrink-0" />
                    &ldquo;{review?.title || "Customer Feedback"}&rdquo;
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground italic">
                    &ldquo;{lastEvent.reason}&rdquo;
                  </p>
                </div>

                {/* Focus Area Specific Feedback */}
                {review?.focusAreaFeedback && review.focusAreaFeedback.length > 0 && (
                  <div className="space-y-1.5 rounded border border-border bg-subtle p-2.5">
                    <p className="text-2xs font-semibold uppercase tracking-wide text-foreground">
                      Focus Area Feedback
                    </p>
                    {review.focusAreaFeedback.map((fa, i) => (
                      <div key={i} className="text-2xs border-b border-border/50 pb-1 last:border-0 last:pb-0">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-foreground">{fa.area}</span>
                          <span
                            className={cn(
                              "font-semibold",
                              fa.sentiment === "positive"
                                ? "text-emerald-600 dark:text-emerald-400"
                                : fa.sentiment === "negative"
                                  ? "text-destructive"
                                  : "text-muted-foreground",
                            )}
                          >
                            {fa.rating}★ · {fa.sentiment}
                          </span>
                        </div>
                        {fa.comment && <p className="mt-0.5 text-muted-foreground">{fa.comment}</p>}
                      </div>
                    ))}
                  </div>
                )}

                <Meter
                  label="Friction score"
                  value={(review?.frictionScore ?? (1 - lastEvent.engagementScore) * 100) / 100}
                />
                <Meter
                  label="Feature adoption probability"
                  value={(review?.adoptionProbability ?? lastEvent.viralityScore) / 100}
                />

                {source && <Row label="Referred by" value={source.name} />}
                <Row label="Exposure count" value={String(persona.exposureCount)} />
              </div>
            ) : persona.isSeed ? (
              <p className="text-xs text-muted-foreground">
                Beta Cohort User — tested the feature in initial wave.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                This persona has not yet tested the feature in this rollout simulation.
              </p>
            )}
          </Section>

          {/* Decision Factors */}
          {factors && (
            <Section title="Decision Factors Breakdown">
              <p className="mb-1 text-2xs text-muted-foreground">
                Evaluated based on persona traits and feature value fit.
              </p>
              {FACTOR_LABELS.map((f) => (
                <div key={f.key} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label>
                      {f.label}{" "}
                      <span className="normal-case text-muted-foreground/60">
                        ×{f.weight}
                      </span>
                    </Label>
                    <span className="tabular text-2xs font-medium">
                      {formatPct(factors[f.key])}
                    </span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.round(factors[f.key] * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </Section>
          )}

          {/* Rollout Engagement History */}
          {persona.engagementHistory.length > 0 && (
            <Section title="Rollout Wave History">
              <div className="space-y-1">
                {persona.engagementHistory.map((e, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between border-b border-border/60 py-1 text-2xs"
                  >
                    <span className="text-muted-foreground">
                      {e.round === 0 ? "Wave 0 (Beta)" : `Wave ${e.round}`}
                    </span>
                    <span className="font-medium capitalize">{e.action.replace("_", " ")}</span>
                  </div>
                ))}
              </div>
            </Section>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-2xs font-medium uppercase tracking-wide text-muted-foreground">
      {children}
    </span>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Label>{label}</Label>
      <span className="text-xs font-medium">{value}</span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2 border-t border-border pt-3">
      <p className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </p>
      {children}
    </div>
  );
}

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <span className="tabular text-2xs font-medium">{formatPct(value)}</span>
      </div>
      <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full bg-primary")}
          style={{ width: `${Math.round(value * 100)}%` }}
        />
      </div>
    </div>
  );
}
