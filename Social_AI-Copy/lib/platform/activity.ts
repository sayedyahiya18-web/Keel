import type { ActivityEvent, ActivityLevel, ToolName } from "@/types";
import { Collection, uid } from "@/services/persistence/collections";

export const activityCollection = new Collection<ActivityEvent>("activity");

export interface ActivityInput {
  level: ActivityLevel;
  actor: string;
  message: string;
  ticketId?: string | null;
  simulationId?: string | null;
  agentId?: string | null;
  toolName?: ToolName | null;
  meta?: Record<string, string | number> | null;
}

export function logActivity(input: ActivityInput): ActivityEvent {
  const event: ActivityEvent = {
    id: uid("act"),
    ts: new Date().toISOString(),
    level: input.level,
    actor: input.actor,
    message: input.message,
    ticketId: input.ticketId ?? null,
    simulationId: input.simulationId ?? null,
    agentId: input.agentId ?? null,
    toolName: input.toolName ?? null,
    meta: input.meta ?? null,
  };
  activityCollection.upsert(event);
  return event;
}

export function recentActivity(limit = 60): ActivityEvent[] {
  return activityCollection
    .all()
    .sort((a, b) => b.ts.localeCompare(a.ts))
    .slice(0, limit);
}
