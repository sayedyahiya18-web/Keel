"use client";

import { useMemo } from "react";
import type { Persona, SimulationEvent, SimulationRound } from "@/types";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Star } from "lucide-react";

import { EvidenceBadge } from "@/features/evidence/evidence-badge";

const ACTION_MAP: Record<
  string,
  { label: string; variant: "default" | "primary" | "success" | "warning" | "danger" | "outline" }
> = {
  seed: { label: "Beta Seed", variant: "default" },
  watch: { label: "Evaluating", variant: "outline" },
  adopt: { label: "Adopted", variant: "success" },
  adopted: { label: "Adopted", variant: "success" },
  praise: { label: "5★ Loved", variant: "success" },
  praised: { label: "5★ Loved", variant: "success" },
  like: { label: "5★ Loved", variant: "success" },
  critique: { label: "3★ Feedback", variant: "warning" },
  critiqued: { label: "3★ Feedback", variant: "warning" },
  comment: { label: "3★ Feedback", variant: "warning" },
  report_issue: { label: "1-2★ Friction", variant: "danger" },
  reported_issue: { label: "1-2★ Friction", variant: "danger" },
  abandon: { label: "Abandoned", variant: "danger" },
  abandoned: { label: "Abandoned", variant: "danger" },
  churn: { label: "Churned", variant: "danger" },
  churned: { label: "Churned", variant: "danger" },
  share: { label: "Recommended", variant: "primary" },
  save: { label: "Saved Feature", variant: "primary" },
  follow: { label: "Team Adoption", variant: "primary" },
  ignore: { label: "Passed", variant: "outline" },
  passed: { label: "Passed", variant: "outline" },
  exposed: { label: "Notified", variant: "outline" },
};

interface EventStreamProps {
  events: SimulationEvent[];
  rounds: SimulationRound[];
  personasById: Map<string, Persona>;
  /** events with round <= this are visible; ignored when finished */
  currentRound: number;
  finished: boolean;
  onSelectPersona: (id: string) => void;
}

export function EventStream({
  events,
  rounds,
  personasById,
  currentRound,
  finished,
  onSelectPersona,
}: EventStreamProps) {
  const grouped = useMemo(() => {
    const cutoff = finished ? Infinity : currentRound;
    const visible = events.filter(
      (e) => e.round <= cutoff && e.action !== "exposed",
    );
    const byRound = new Map<number, SimulationEvent[]>();
    for (const e of visible) {
      const list = byRound.get(e.round) ?? [];
      list.push(e);
      byRound.set(e.round, list);
    }
    return [...byRound.entries()].sort((a, b) => b[0] - a[0]);
  }, [events, currentRound, finished]);

  if (events.length === 0) {
    return (
      <div className="px-4 py-6 text-center text-2xs text-muted-foreground">
        The review stream populates as customer personas evaluate each rollout wave.
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="divide-y divide-border">
        {grouped.map(([round, roundEvents]) => {
          const summary = rounds.find((r) => r.index === round);
          return (
            <section key={round} className="px-4 py-3">
              <div className="flex items-center justify-between">
                <p className="text-2xs font-semibold uppercase tracking-wide">
                  {round === 0 ? "Wave 0 · Early Access Seed" : `Rollout Wave ${round}`}
                </p>
                {summary && (
                  <span className="tabular text-2xs text-muted-foreground">
                    +{summary.newlyExposed} cohort reached
                  </span>
                )}
              </div>

              {summary && round > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1 text-2xs text-muted-foreground">
                  <Tally label="praised" value={summary.likes} accent />
                  <Tally label="reviews" value={summary.comments} />
                  <Tally label="advocated" value={summary.shares} />
                  <Tally label="saved" value={summary.saves} />
                  <Tally label="abandoned" value={summary.ignores} muted />
                </div>
              )}

              <ul className="mt-2 space-y-2">
                {roundEvents.map((e) => {
                  const persona = personasById.get(e.personaId);
                  const actionMeta = ACTION_MAP[e.action] ?? {
                    label: e.action,
                    variant: "outline" as const,
                  };
                  const rating = e.rating ?? (e.sentiment === "positive" ? 5 : e.sentiment === "negative" ? 2 : 3);

                  return (
                    <li key={e.id} className="border-l-2 border-border pl-2.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => onSelectPersona(e.personaId)}
                            className="text-xs font-medium hover:underline"
                          >
                            {persona?.name ?? e.personaId}
                          </button>
                          <Badge variant={actionMeta.variant}>
                            {actionMeta.label}
                          </Badge>
                        </div>
                        {e.action !== "seed" && (
                          <div className="flex items-center gap-0.5 text-amber-400">
                            <Star className="h-3 w-3 fill-amber-400" />
                            <span className="tabular text-2xs font-semibold">{rating}★</span>
                          </div>
                        )}
                      </div>
                      <p className="mt-0.5 text-2xs leading-snug text-muted-foreground">
                        {e.reason}
                      </p>
                      {e.customerReview?.evidence && (
                        <div className="mt-1">
                          <EvidenceBadge
                            evidence={e.customerReview.evidence}
                            personaName={persona?.name ?? e.personaName}
                            rating={rating}
                            reviewTitle={e.customerReview.title}
                            reviewText={e.customerReview.review || e.reason}
                            compact
                          />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </ScrollArea>
  );
}

function Tally({
  label,
  value,
  accent,
  muted,
}: {
  label: string;
  value: number;
  accent?: boolean;
  muted?: boolean;
}) {
  return (
    <span
      className={cn(
        "rounded border border-border px-1 py-0.5 tabular",
        accent && "border-emerald-500/30 bg-emerald-500/10 text-emerald-500 font-medium",
        muted && "text-muted-foreground/70",
      )}
    >
      {value} {label}
    </span>
  );
}
