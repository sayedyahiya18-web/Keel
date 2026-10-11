"use client";

import { useEffect } from "react";
import Link from "next/link";
import { FlaskConical, Plus, Trash2 } from "lucide-react";
import { useSimulationStore } from "@/store/simulation-store";
import { formatPct, formatRelativeTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusDot } from "@/components/common/status-dot";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";

const VERDICT_VARIANT: Record<string, "primary" | "success" | "warning" | "danger" | "default" | "outline"> = {
  "READY TO SHIP": "success",
  "NEEDS POLISH": "primary",
  "HIGH FRICTION RISK": "warning",
  "BLOCKED - CRITICAL ISSUES": "danger",
  "NICHE HIT": "primary",
  "BROAD REACH": "success",
  "WEAK SIGNAL": "warning",
  "FAILED TO SPREAD": "danger",
};

export function SimulationList({
  limit,
  showNewButton = true,
  filter,
  basePath = "/simulations",
}: {
  limit?: number;
  showNewButton?: boolean;
  filter?: (status: string) => boolean;
  basePath?: string;
}) {
  const summaries = useSimulationStore((s) => s.summaries);
  const listStatus = useSimulationStore((s) => s.listStatus);
  const loadSummaries = useSimulationStore((s) => s.loadSummaries);
  const deleteSimulation = useSimulationStore((s) => s.deleteSimulation);

  useEffect(() => {
    void loadSummaries();
  }, [loadSummaries]);

  if (listStatus === "loading" && summaries.length === 0) {
    return <LoadingState label="Loading simulations" />;
  }
  if (listStatus === "error") {
    return (
      <ErrorState
        description="Could not read stored simulations."
        retry={
          <Button size="sm" variant="outline" onClick={() => loadSummaries()}>
            Retry
          </Button>
        }
      />
    );
  }

  let rows = filter ? summaries.filter((s) => filter(s.status)) : summaries;
  if (limit) rows = rows.slice(0, limit);

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={FlaskConical}
        title="No feature tests yet"
        description="Create your first feature test to generate synthetic customer personas and test reviews, adoption, and UX friction."
        action={
          showNewButton ? (
            <Button size="sm" asChild>
              <Link href="/simulations/new">
                <Plus className="h-3.5 w-3.5" />
                New feature test
              </Link>
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="border border-border">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-border bg-subtle text-left text-2xs uppercase tracking-wide text-muted-foreground">
            <th className="px-3 py-2 font-medium">Feature Test</th>
            <th className="px-3 py-2 font-medium">Status</th>
            <th className="px-3 py-2 font-medium">Cohort Size</th>
            <th className="px-3 py-2 font-medium">Adoption Reach</th>
            <th className="px-3 py-2 font-medium">PM Verdict</th>
            <th className="px-3 py-2 font-medium">Updated</th>
            <th className="px-3 py-2" />
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.id} className="group border-b border-border last:border-0 hover:bg-muted/40">
              <td className="px-3 py-2">
                <Link href={`${basePath}/${s.id}`} className="font-medium hover:underline">
                  {s.name}
                </Link>
              </td>
              <td className="px-3 py-2">
                <StatusDot status={s.status} />
              </td>
              <td className="px-3 py-2 tabular text-muted-foreground">
                {s.audienceSize.toLocaleString()}
              </td>
              <td className="px-3 py-2 tabular text-muted-foreground">
                {s.totalReachPct != null ? formatPct(s.totalReachPct) : "—"}
              </td>
              <td className="px-3 py-2">
                {s.verdictLabel ? (
                  <Badge variant={VERDICT_VARIANT[s.verdictLabel]}>{s.verdictLabel}</Badge>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </td>
              <td className="px-3 py-2 text-muted-foreground">
                {formatRelativeTime(s.updatedAt)}
              </td>
              <td className="px-3 py-2 text-right">
                <button
                  onClick={() => deleteSimulation(s.id)}
                  className="text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                  title="Delete simulation"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
