import type {
  KnowledgeItem,
  KnowledgeKind,
  Report,
  Simulation,
} from "@/types";
import { formatPct } from "@/lib/utils";
import { Collection, uid } from "@/services/persistence/collections";

export const knowledgeCollection = new Collection<KnowledgeItem>("knowledge");

export function addKnowledge(input: {
  kind: KnowledgeKind;
  title: string;
  summary: string;
  tags?: string[];
  refId?: string | null;
  content?: Record<string, unknown>;
}): KnowledgeItem {
  const item: KnowledgeItem = {
    id: uid("kn"),
    kind: input.kind,
    title: input.title,
    summary: input.summary,
    tags: input.tags ?? [],
    refId: input.refId ?? null,
    createdAt: new Date().toISOString(),
    content: input.content ?? {},
  };
  knowledgeCollection.upsert(item);
  return item;
}

/** Lightweight keyword retrieval over the knowledge base. */
export function searchKnowledge(query: string, limit = 6): KnowledgeItem[] {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 2);
  const score = (item: KnowledgeItem) => {
    const haystack = `${item.title} ${item.summary} ${item.tags.join(" ")}`.toLowerCase();
    return terms.reduce((s, t) => s + (haystack.includes(t) ? 1 : 0), 0);
  };
  return knowledgeCollection
    .all()
    .map((item) => ({ item, s: score(item) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || b.item.createdAt.localeCompare(a.item.createdAt))
    .slice(0, limit)
    .map((x) => x.item);
}

export function captureSimulationKnowledge(sim: Simulation): void {
  if (!sim.metrics || !sim.verdict) return;
  const tags = [
    sim.verdict.label.toLowerCase().replace(/\s+/g, "-"),
    ...sim.contentProfile?.topics.slice(0, 3).map((t) => t.replace(/\s+/g, "-")) ?? [],
    sim.config.aiMode ? "ai-mode" : "deterministic",
  ];
  addKnowledge({
    kind: sim.verdict.label === "FAILED TO SPREAD" ? "failed-experiment" : "simulation",
    title: `${sim.name} → ${sim.verdict.label}`,
    summary: `${formatPct(sim.metrics.totalReachPct)} reach, ${formatPct(
      sim.metrics.shareRatePct,
      1,
    )} share rate, virality ${sim.metrics.virality}. ${sim.verdict.headline}`,
    tags,
    refId: sim.id,
    content: {
      verdict: sim.verdict.label,
      totalReachPct: sim.metrics.totalReachPct,
      shareRatePct: sim.metrics.shareRatePct,
      targetReachPct: sim.metrics.targetReachPct,
    },
  });

  if (sim.verdict.label === "BROAD REACH" || sim.verdict.label === "NICHE HIT") {
    addKnowledge({
      kind: "success-pattern",
      title: `Pattern: ${sim.contentProfile?.contentType.replace(/_/g, " ")} for "${sim.audience.targetDescription.slice(0, 60)}"`,
      summary: `${sim.contentProfile?.hook} — produced ${sim.verdict.label} at ${formatPct(
        sim.metrics.shareRatePct,
        1,
      )} share rate.`,
      tags,
      refId: sim.id,
    });
  }
}

export function captureReportKnowledge(report: Report): void {
  addKnowledge({
    kind: "report",
    title: report.title,
    summary: report.executiveSummary,
    tags: ["report"],
    refId: report.id,
    content: { simulationId: report.simulationId },
  });
}
