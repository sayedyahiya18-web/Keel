import type { ToolName, ToolPermission } from "@/types";
import { permissionFor } from "./permissions";
import { logActivity } from "./activity";

export interface ToolDef {
  name: ToolName;
  label: string;
  description: string;
  permission: ToolPermission;
}

export const TOOLS: Record<ToolName, ToolDef> = {
  analyze_feature: {
    name: "analyze_feature",
    label: "Analyze feature",
    description: "Profile an application feature spec, PRD, or mockups into structured customer signals.",
    permission: "safe",
  },
  analyze_video: {
    name: "analyze_video",
    label: "Analyze video",
    description: "Profile an uploaded demo into structured content signals.",
    permission: "safe",
  },
  create_audience: {
    name: "create_audience",
    label: "Create audience",
    description: "Define a target audience and dimension weights from a goal.",
    permission: "safe",
  },
  generate_personas: {
    name: "generate_personas",
    label: "Generate personas",
    description: "Synthesise a weighted persona population for the audience.",
    permission: "safe",
  },
  run_simulation: {
    name: "run_simulation",
    label: "Run simulation",
    description: "Run a propagation simulation and collect metrics + verdict.",
    permission: "safe",
  },
  inspect_persona: {
    name: "inspect_persona",
    label: "Inspect persona",
    description: "Read a single persona's profile and decision history.",
    permission: "safe",
  },
  compare_simulations: {
    name: "compare_simulations",
    label: "Compare simulations",
    description: "Diff two runs on reach, share rate and verdict.",
    permission: "safe",
  },
  generate_report: {
    name: "generate_report",
    label: "Generate report",
    description: "Compile the executive report and recommendations.",
    permission: "safe",
  },
  create_ticket: {
    name: "create_ticket",
    label: "Create ticket",
    description: "Open a work item in the ticket system.",
    permission: "safe",
  },
  update_ticket: {
    name: "update_ticket",
    label: "Update ticket",
    description: "Change a ticket's status, result or assignee.",
    permission: "safe",
  },
  search_knowledge: {
    name: "search_knowledge",
    label: "Search knowledge",
    description: "Retrieve prior simulations, reports and patterns.",
    permission: "safe",
  },
  send_message: {
    name: "send_message",
    label: "Send message",
    description: "Send a message outside the workspace. Requires human approval.",
    permission: "requires_approval",
  },
};

export const TOOL_LIST = Object.values(TOOLS);

export class ToolBlockedError extends Error {
  constructor(readonly tool: ToolName) {
    super(`Tool "${tool}" is blocked and cannot be invoked automatically.`);
    this.name = "ToolBlockedError";
  }
}

export class ToolApprovalRequiredError extends Error {
  constructor(readonly tool: ToolName) {
    super(`Tool "${tool}" requires human approval.`);
    this.name = "ToolApprovalRequiredError";
  }
}

export interface ToolContext {
  agentName: string;
  agentId: string | null;
  ticketId: string | null;
  simulationId?: string | null;
}

/**
 * Run a tool through the permission gate, logging the call to the activity feed.
 * Agents invoke tools through here rather than touching UI state directly.
 */
export async function invokeTool<T>(
  name: ToolName,
  summary: string,
  ctx: ToolContext,
  impl: () => Promise<T> | T,
): Promise<T> {
  const permission = permissionFor(name);
  if (permission === "blocked") {
    logActivity({
      level: "error",
      actor: ctx.agentName,
      message: `Blocked from calling ${TOOLS[name].label}: ${summary}`,
      ticketId: ctx.ticketId,
      agentId: ctx.agentId,
      toolName: name,
    });
    throw new ToolBlockedError(name);
  }
  if (permission === "requires_approval") {
    logActivity({
      level: "approval",
      actor: ctx.agentName,
      message: `Approval required for ${TOOLS[name].label}: ${summary}`,
      ticketId: ctx.ticketId,
      agentId: ctx.agentId,
      toolName: name,
    });
    throw new ToolApprovalRequiredError(name);
  }

  logActivity({
    level: "agent",
    actor: ctx.agentName,
    message: summary,
    ticketId: ctx.ticketId,
    simulationId: ctx.simulationId ?? null,
    agentId: ctx.agentId,
    toolName: name,
  });
  return impl();
}
