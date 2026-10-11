"use client";

import { useEffect } from "react";
import { usePlatformStore } from "@/store/platform-store";
import { PageHeader } from "@/components/layout/app-shell";
import { LLMStatusBadge } from "@/components/common/llm-status-badge";
import { AgentRoster } from "@/features/platform/agent-roster";
import { NewTaskDialog } from "@/features/platform/new-task-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AgentsPage() {
  const hydrate = usePlatformStore((s) => s.hydrate);
  const agents = usePlatformStore((s) => s.agents);
  const runningTicketId = usePlatformStore((s) => s.runningTicketId);
  const taskLog = usePlatformStore((s) => s.taskLog);

  useEffect(() => {
    hydrate();
    const t = setInterval(() => usePlatformStore.getState().refresh(), 2000);
    return () => clearInterval(t);
  }, [hydrate]);

  const online = agents.filter((a) => a.status !== "offline").length;

  return (
    <>
      <PageHeader
        title="Agent workspace"
        description="Autonomous agents that run the feature spec → customer cohorts → rollout simulation → friction inspection → report pipeline."
        breadcrumb={`${online} / ${agents.length} agents online`}
        actions={
          <>
            <LLMStatusBadge />
            <NewTaskDialog />
          </>
        }
      />
      <div className="min-h-0 flex-1 overflow-auto p-6">
        <div className="mx-auto max-w-6xl space-y-4">
          {runningTicketId && (
            <Card className="border-primary/40 bg-card">
              <CardHeader className="py-3">
                <CardTitle className="text-xs font-semibold text-primary">
                  Agent pipeline running in background…
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 pb-3 pt-0">
                {taskLog.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Starting…</p>
                ) : (
                  taskLog.slice(-8).map((line, i) => (
                    <p key={i} className="text-2xs text-muted-foreground">
                      <span className="text-foreground">→</span> {line}
                    </p>
                  ))
                )}
              </CardContent>
            </Card>
          )}
          <AgentRoster agents={agents} />
        </div>
      </div>
    </>
  );
}
