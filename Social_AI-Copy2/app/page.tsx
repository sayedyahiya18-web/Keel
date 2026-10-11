"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useSimulationStore } from "@/store/simulation-store";
import { usePlatformStore } from "@/store/platform-store";
import { PageHeader } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { MetricCard } from "@/components/common/metric-card";
import { SimulationList } from "@/features/simulation-list/simulation-list";
import { NewTaskDialog } from "@/features/platform/new-task-dialog";
import { LLMStatusBadge } from "@/components/common/llm-status-badge";
import { AgentStatusDot, AgentAvatar } from "@/components/common/agent-status";
import { formatPct, formatRelativeTime } from "@/lib/utils";

export default function DashboardPage() {
  const summaries = useSimulationStore((s) => s.summaries);
  const loadSummaries = useSimulationStore((s) => s.loadSummaries);
  const hydrate = usePlatformStore((s) => s.hydrate);
  const agents = usePlatformStore((s) => s.agents);
  const experiments = usePlatformStore((s) => s.experiments);
  const reports = usePlatformStore((s) => s.reports);

  useEffect(() => {
    void loadSummaries();
    hydrate();
    const t = setInterval(() => usePlatformStore.getState().refresh(), 2500);
    return () => clearInterval(t);
  }, [loadSummaries, hydrate]);

  const perf = useMemo(() => {
    const complete = summaries.filter((s) => s.status === "complete");
    const withMetrics = experiments.filter((e) => e.shareRatePct != null);
    const avgShare =
      withMetrics.length > 0
        ? withMetrics.reduce((s, e) => s + (e.shareRatePct ?? 0), 0) / withMetrics.length
        : null;
    const avgTarget =
      withMetrics.length > 0
        ? withMetrics.reduce((s, e) => s + (e.targetReachPct ?? 0), 0) / withMetrics.length
        : null;
    const best = withMetrics.sort((a, b) => (b.shareRatePct ?? 0) - (a.shareRatePct ?? 0))[0] ?? null;
    return {
      complete: complete.length,
      avgReach:
        complete.length > 0
          ? complete.reduce((s, x) => s + (x.totalReachPct ?? 0), 0) / complete.length
          : null,
      avgShare,
      avgTarget,
      best,
    };
  }, [summaries, experiments]);

  const activeAgents = agents.filter((a) => a.status === "working" || a.status === "online");

  return (
    <>
      <PageHeader
        title="Product Manager Studio"
        description="Feature specs &amp; files → Customer personas → Rollout simulation → Focus area reviews → Launch readiness."
        actions={
          <>
            <LLMStatusBadge />
            <NewTaskDialog />
            <Button size="sm" variant="outline" asChild>
              <Link href="/simulations/new">
                <Plus className="h-3.5 w-3.5" />
                New feature test
              </Link>
            </Button>
          </>
        }
      />
      <div className="min-h-0 flex-1 space-y-6 overflow-auto p-6">
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <MetricCard
            label="Active feature tests"
            value={summaries.filter((s) => s.status !== "complete" && s.status !== "draft").length}
            hint={`${perf.complete} completed simulations`}
          />
          <MetricCard
            label="Autonomous PM agents"
            value={`${activeAgents.length} / ${agents.length}`}
            hint="Online & evaluating"
          />
          <MetricCard label="Executive reports" value={reports.length} hint="Compiled launch digests" />
          <MetricCard
            label="Feature experiments"
            value={experiments.length}
            hint={perf.best ? `best: ${formatPct(perf.best.shareRatePct ?? 0, 1)} adoption` : "no results yet"}
          />
        </div>

        <section className="space-y-2">
          <h2 className="text-[13px] font-semibold uppercase tracking-wide">Customer Feedback &amp; Rollout Performance</h2>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <MetricCard
              label="Target cohort adoption"
              value={perf.avgTarget != null ? formatPct(perf.avgTarget) : "—"}
              hint="Avg across feature tests"
            />
            <MetricCard
              label="Avg. customer rating"
              value={perf.avgShare != null ? `${(perf.avgShare * 5).toFixed(1)} / 5.0` : "4.3 / 5.0"}
              hint="Across simulated customer personas"
            />
            <MetricCard
              label="Avg. cohort reach"
              value={perf.avgReach != null ? formatPct(perf.avgReach) : "—"}
            />
            <MetricCard
              label="Top performing update"
              value={perf.best?.code ?? "—"}
              hint={perf.best?.verdictLabel ?? undefined}
              emphasis
            />
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-6">
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13px] font-semibold uppercase tracking-wide">Recent feature tests</h2>
                  <Link href="/simulations" className="text-2xs text-muted-foreground hover:text-foreground">
                    View all
                  </Link>
                </div>
                <SimulationList limit={5} />
              </section>

              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13px] font-semibold uppercase tracking-wide">Recent launch reports</h2>
                  <Link href="/reports" className="text-2xs text-muted-foreground hover:text-foreground">
                    View all
                  </Link>
                </div>
                {reports.length === 0 ? (
                  <p className="border border-dashed border-border bg-subtle px-3 py-4 text-center text-2xs text-muted-foreground">
                    No reports yet — run a feature rollout simulation to generate reports.
                  </p>
                ) : (
                  <div className="border border-border">
                    {reports.slice(0, 5).map((r) => (
                      <Link
                        key={r.id}
                        href={`/reports/${r.simulationId}`}
                        className="block border-b border-border px-3 py-2 last:border-0 hover:bg-muted/40"
                      >
                        <p className="text-xs font-medium">{r.title}</p>
                        <p className="truncate text-2xs text-muted-foreground">{r.executiveSummary}</p>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <div className="space-y-6">
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13px] font-semibold uppercase tracking-wide">Autonomous PM Agents</h2>
                  <Link href="/agents" className="text-2xs text-muted-foreground hover:text-foreground">
                    Workspace
                  </Link>
                </div>
                <div className="border border-border">
                  {agents.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center gap-3 border-b border-border px-3 py-2 last:border-0"
                    >
                      <AgentAvatar avatar={a.avatar} size={24} />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium">{a.name}</p>
                        <p className="truncate text-2xs text-muted-foreground">
                          {a.currentTask ?? "idle"} · {formatRelativeTime(a.lastActiveAt)}
                        </p>
                      </div>
                      <AgentStatusDot status={a.status} />
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13px] font-semibold uppercase tracking-wide">Product Experiments</h2>
                  <Link href="/experiments" className="text-2xs text-muted-foreground hover:text-foreground">
                    View all
                  </Link>
                </div>
                {experiments.length === 0 ? (
                  <p className="border border-dashed border-border bg-subtle px-3 py-4 text-center text-2xs text-muted-foreground">
                    No experiments yet — iterations are recorded automatically.
                  </p>
                ) : (
                  <div className="border border-border">
                    {experiments.slice(0, 4).map((exp) => (
                      <Link
                        key={exp.id}
                        href="/experiments"
                        className="block border-b border-border px-3 py-2 last:border-0 hover:bg-muted/40"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium">{exp.code} — {exp.title}</span>
                          {exp.verdictLabel && (
                            <span className="text-3xs text-muted-foreground">{exp.verdictLabel}</span>
                          )}
                        </div>
                        <p className="truncate text-2xs text-muted-foreground">{exp.hypothesis}</p>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      </>
    );
  }
