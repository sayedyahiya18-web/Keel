"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowDown, Beaker, Play, ArrowUpRight } from "lucide-react";
import { usePlatformStore } from "@/store/platform-store";
import { formatPct } from "@/lib/utils";
import { PageHeader } from "@/components/layout/app-shell";
import { NewTaskDialog } from "@/features/platform/new-task-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/common/states";

const VERDICT_VARIANT: Record<
  string,
  "primary" | "success" | "warning" | "danger" | "default" | "outline"
> = {
  "READY TO SHIP": "success",
  "NEEDS POLISH": "primary",
  "HIGH FRICTION RISK": "warning",
  "BLOCKED - CRITICAL ISSUES": "danger",
  "NICHE HIT": "primary",
  "BROAD REACH": "success",
  "WEAK SIGNAL": "warning",
  "FAILED TO SPREAD": "danger",
};

export default function ExperimentsPage() {
  const hydrate = usePlatformStore((s) => s.hydrate);
  const experiments = usePlatformStore((s) => s.experiments);
  const runningTicketId = usePlatformStore((s) => s.runningTicketId);
  const taskLog = usePlatformStore((s) => s.taskLog);

  useEffect(() => {
    hydrate();
    const t = setInterval(() => usePlatformStore.getState().refresh(), 1500);
    return () => clearInterval(t);
  }, [hydrate]);

  const best = experiments
    .filter((e) => e.shareRatePct != null)
    .sort((a, b) => (b.shareRatePct ?? 0) - (a.shareRatePct ?? 0))[0];

  return (
    <>
      <PageHeader
        title="Product Experiments"
        description="Feature iteration → synthetic review simulation → friction analysis → launch recommendation → next experiment."
        breadcrumb={`${experiments.length} experiments recorded`}
        actions={<NewTaskDialog triggerLabel="New experiment" />}
      />
      <div className="min-h-0 flex-1 overflow-auto p-6">
        <div className="mx-auto max-w-3xl space-y-4">
          {/* Active running pipeline banner */}
          {runningTicketId && (
            <Card className="border-primary/40 bg-card">
              <CardHeader className="py-3">
                <CardTitle className="text-xs font-semibold text-primary">
                  Experiment iteration running in background…
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 pb-3 pt-0">
                {taskLog.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Agents initializing…</p>
                ) : (
                  taskLog.slice(-6).map((line, i) => (
                    <p key={i} className="text-2xs text-muted-foreground">
                      <span className="text-primary">→</span> {line}
                    </p>
                  ))
                )}
              </CardContent>
            </Card>
          )}

          {experiments.length === 0 ? (
            <EmptyState
              icon={Beaker}
              title="No experiments yet"
              description="Run a task from the Agents workspace or launch a new feature test — each agent evaluation is recorded here as a product experiment."
              action={<NewTaskDialog triggerLabel="Start first experiment" />}
            />
          ) : (
            <div className="space-y-3">
              {best && (
                <div className="flex items-center justify-between border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs">
                  <div>
                    <span className="font-semibold text-emerald-500">Top Performing: </span>
                    <span className="font-medium">{best.code}</span> — {best.title}
                  </div>
                  <Badge variant="success" className="text-2xs">
                    {formatPct(best.shareRatePct ?? 0, 1)} adoption
                  </Badge>
                </div>
              )}

              {experiments.map((exp, i) => (
                <div key={exp.id}>
                  {i > 0 && (
                    <div className="flex items-center justify-center py-1 text-muted-foreground/60">
                      <ArrowDown className="h-4 w-4 animate-pulse" />
                    </div>
                  )}
                  <div className="rounded border border-border bg-card p-4 transition-all hover:border-border/80">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="tabular text-xs font-bold text-muted-foreground">
                          {exp.code}
                        </span>
                        {exp.parentExperimentId && (
                          <span className="text-[10px] text-muted-foreground">
                            (Branched iteration)
                          </span>
                        )}
                      </div>
                      {exp.verdictLabel && (
                        <Badge variant={VERDICT_VARIANT[exp.verdictLabel]}>
                          {exp.verdictLabel}
                        </Badge>
                      )}
                    </div>

                    <p className="mt-1.5 text-[14px] font-semibold">{exp.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{exp.hypothesis}</p>

                    {exp.changeFromPrevious && (
                      <div className="mt-2 rounded bg-muted/40 p-2 text-2xs">
                        <span className="font-semibold text-foreground">Iteration Change: </span>
                        <span className="text-muted-foreground">{exp.changeFromPrevious}</span>
                      </div>
                    )}

                    {exp.shareRatePct != null && (
                      <div className="mt-3 flex gap-6 border-t border-border pt-2.5 text-xs">
                        <span className="tabular">
                          <span className="text-muted-foreground">Customer Adoption:</span>{" "}
                          <span className="font-medium">{formatPct(exp.shareRatePct, 1)}</span>
                        </span>
                        <span className="tabular">
                          <span className="text-muted-foreground">Target Reach:</span>{" "}
                          <span className="font-medium">{formatPct(exp.targetReachPct ?? 0)}</span>
                        </span>
                      </div>
                    )}

                    {exp.recommendation && (
                      <div className="mt-2 text-xs">
                        <span className="font-semibold text-primary">Recommendation: </span>
                        <span className="text-muted-foreground">{exp.recommendation}</span>
                      </div>
                    )}

                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2.5">
                      <div className="flex items-center gap-3 text-xs">
                        {exp.simulationId && (
                          <Link
                            href={`/simulations/${exp.simulationId}`}
                            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                          >
                            View simulation <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        )}
                        {exp.simulationId && (
                          <Link
                            href={`/reports/${exp.simulationId}`}
                            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                          >
                            View report <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        )}
                      </div>

                      {/* Always functional Run Next Button */}
                      <NewTaskDialog
                        parentExperimentId={exp.id}
                        initialTask={`Iteration on ${exp.title}`}
                        initialChangeNote={
                          exp.recommendation ||
                          "Address customer feedback & reduce checkout/auth friction"
                        }
                        triggerLabel="Run next iteration"
                        variant="outline"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
