import type { Ticket, TicketPriority, TicketStatus, TicketType } from "@/types";
import { Collection, uid } from "@/services/persistence/collections";

export const ticketCollection = new Collection<Ticket>("tickets");

export const TICKET_STATUSES: TicketStatus[] = [
  "pending",
  "draft",
  "open",
  "in_progress",
  "review",
  "blocked",
  "done",
];

export const TICKET_STATUS_LABEL: Record<TicketStatus, string> = {
  pending: "Pending",
  draft: "Draft",
  open: "Open",
  in_progress: "In progress",
  review: "Review",
  blocked: "Blocked",
  done: "Done",
};

export const TICKET_PRIORITY_LABEL: Record<TicketPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export function createTicket(input: {
  title: string;
  description: string;
  type?: TicketType;
  priority?: TicketPriority;
  status?: TicketStatus;
  assigneeAgentId?: string | null;
  simulationId?: string | null;
}): Ticket {
  const now = new Date().toISOString();
  const n = ticketCollection.all().length + 1;
  const ticket: Ticket = {
    id: uid("tkt"),
    code: `VIS-${String(n).padStart(3, "0")}`,
    title: input.title,
    description: input.description,
    status: input.status ?? "open",
    priority: input.priority ?? "medium",
    type: input.type ?? "analysis",
    assigneeAgentId: input.assigneeAgentId ?? null,
    simulationId: input.simulationId ?? null,
    reportId: null,
    experimentId: null,
    result: null,
    createdAt: now,
    updatedAt: now,
  };
  ticketCollection.upsert(ticket);
  return ticket;
}

export function updateTicket(id: string, patch: Partial<Ticket>): Ticket | null {
  const current = ticketCollection.get(id);
  if (!current) return null;
  const updated = { ...current, ...patch, id, updatedAt: new Date().toISOString() };
  ticketCollection.upsert(updated);
  return updated;
}

export function listTickets(): Ticket[] {
  return ticketCollection
    .all()
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
