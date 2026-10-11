"use client";

import { useState } from "react";
import type { Agent, AgentStatus, ToolName } from "@/types";
import { formatRelativeTime } from "@/lib/utils";
import { AGENT_ROLE_LABEL } from "@/lib/platform/agents";
import { TOOLS } from "@/lib/platform/tools";
import { PERMISSION_LABEL } from "@/lib/platform/permissions";
import { AgentAvatar, AgentStatusDot } from "@/components/common/agent-status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/common/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { usePlatformStore } from "@/store/platform-store";
import { Power, Play, Wrench, Sparkles, CheckCircle2 } from "lucide-react";

export function AgentRoster({ agents }: { agents: Agent[] }) {
  const setAgentStatus = usePlatformStore((s) => s.setAgentStatus);
  const createTicket = usePlatformStore((s) => s.createTicket);
  const runningTicketId = usePlatformStore((s) => s.runningTicketId);

  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [selectedTool, setSelectedTool] = useState<{ agent: Agent; tool: ToolName } | null>(null);
  const [taskPrompt, setTaskPrompt] = useState("");
  const [targetAudience, setTargetAudience] = useState("Target Customers & Power Users");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenTask = (agent: Agent, tool?: ToolName) => {
    setSelectedAgent(agent);
    if (tool) {
      setTaskPrompt(
        `Execute ${TOOLS[tool]?.label ?? tool} on current feature spec for ${agent.name}. Focus on friction detection and customer review sentiment.`,
      );
    } else {
      setTaskPrompt(
        `Audit feature specifications and customer sentiment analysis with ${agent.name}.`,
      );
    }
  };

  const handleToggleStatus = (agent: Agent) => {
    const nextStatus: AgentStatus = agent.status === "offline" ? "online" : "offline";
    setAgentStatus(agent.id, nextStatus);
  };

  const handleRunCustomTask = async () => {
    if (!selectedAgent || !taskPrompt.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await createTicket({
        title: `[${selectedAgent.name}] ${taskPrompt.slice(0, 60)}`,
        description: taskPrompt.trim(),
        audienceDescription: targetAudience.trim(),
        audienceSize: 250,
        type: "simulation",
        autoRun: true,
      });
      setSelectedAgent(null);
      setSelectedTool(null);
      setTaskPrompt("");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="grid gap-3 lg:grid-cols-2">
        {agents.map((agent) => (
          <div
            key={agent.id}
            className="flex flex-col justify-between border border-border bg-card p-3.5 transition-all hover:border-border/80"
          >
            <div>
              <div className="flex items-start gap-3">
                <AgentAvatar avatar={agent.avatar} size={36} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[13px] font-semibold">{agent.name}</p>
                      <p className="text-2xs uppercase tracking-wider text-muted-foreground">
                        {AGENT_ROLE_LABEL[agent.role] || agent.role}
                      </p>
                    </div>
                    <button
                      onClick={() => handleToggleStatus(agent)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-muted/30 px-2 py-0.5 text-2xs font-medium transition-colors hover:bg-muted"
                      title="Click to toggle Online/Offline"
                    >
                      <AgentStatusDot status={agent.status} />
                      <span className="uppercase text-muted-foreground">{agent.status}</span>
                    </button>
                  </div>

                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {agent.description}
                  </p>

                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {agent.capabilities.map((c) => (
                      <Badge
                        key={c}
                        variant="outline"
                        className="bg-subtle/50 text-[10px] font-normal uppercase tracking-wider"
                      >
                        {c}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-3 border-t border-border pt-2.5 text-2xs">
              <div className="flex items-center justify-between text-muted-foreground">
                <div>
                  <span className="font-medium text-foreground">Task:</span>{" "}
                  <span>{agent.currentTask ?? "idle"}</span>
                </div>
                <div>
                  <span className="font-medium text-foreground">Active:</span>{" "}
                  <span>{formatRelativeTime(agent.lastActiveAt)}</span>
                </div>
              </div>

              {/* Interactive Tools List */}
              <div className="mt-2 flex flex-wrap items-center gap-1">
                {agent.tools.map((t) => {
                  const toolDef = TOOLS[t] ?? { label: t, description: "", permission: "safe" };
                  return (
                    <button
                      key={t}
                      onClick={() => {
                        setSelectedTool({ agent, tool: t });
                        handleOpenTask(agent, t);
                      }}
                      className="group inline-flex items-center gap-1 rounded border border-border/80 bg-subtle px-1.5 py-0.5 text-[11px] text-muted-foreground transition-all hover:border-primary/50 hover:bg-primary/5 hover:text-foreground"
                      title={`${toolDef.description} · Click to run tool`}
                    >
                      <span>{toolDef.label}</span>
                      {toolDef.permission !== "safe" && (
                        <span className="text-amber-500" title="Requires approval">
                          ⚠
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Action Buttons */}
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/40 pt-2">
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 gap-1 px-2 text-2xs text-muted-foreground hover:text-foreground"
                  onClick={() => handleToggleStatus(agent)}
                >
                  <Power className="h-3 w-3" />
                  {agent.status === "offline" ? "Enable agent" : "Set offline"}
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  className="h-6 gap-1 px-2 text-2xs"
                  disabled={Boolean(runningTicketId) || agent.status === "offline"}
                  onClick={() => handleOpenTask(agent)}
                >
                  <Play className="h-2.5 w-2.5" />
                  Assign task
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Task Assignment Dialog */}
      <Dialog
        open={Boolean(selectedAgent)}
        onOpenChange={(open) => !open && setSelectedAgent(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span>{selectedAgent?.avatar}</span>
              <span>Assign Task to {selectedAgent?.name}</span>
            </DialogTitle>
            <DialogDescription>
              Dispatches an autonomous run to {selectedAgent?.name} ({selectedAgent?.role}). The
              agent will execute its specialized tools and log findings to the workspace.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <Field label="Task prompt & instruction" htmlFor="agent-task-prompt">
              <Textarea
                id="agent-task-prompt"
                rows={3}
                value={taskPrompt}
                onChange={(e) => setTaskPrompt(e.target.value)}
                placeholder="What should this agent focus on?"
              />
            </Field>

            <Field label="Target Customer Cohort" htmlFor="agent-task-cohort">
              <Input
                id="agent-task-cohort"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="e.g., Power Users, First-Time Users, Checkout Drop-offs"
              />
            </Field>

            {selectedTool && (
              <div className="rounded border border-primary/20 bg-primary/5 p-2 text-2xs">
                <div className="flex items-center gap-1.5 font-medium text-primary">
                  <Wrench className="h-3 w-3" />
                  <span>Selected Tool: {TOOLS[selectedTool.tool]?.label}</span>
                </div>
                <p className="mt-0.5 text-muted-foreground">
                  {TOOLS[selectedTool.tool]?.description}
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedAgent(null)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleRunCustomTask}
              disabled={isSubmitting || !taskPrompt.trim()}
              className="gap-1.5"
            >
              {isSubmitting ? "Dispatching…" : "Dispatch to Agent"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
