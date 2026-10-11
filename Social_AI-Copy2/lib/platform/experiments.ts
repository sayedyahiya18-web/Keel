import type { Experiment, Simulation } from "@/types";
import { Collection, uid } from "@/services/persistence/collections";

export const experimentCollection = new Collection<Experiment>("experiments");

const counter = () => experimentCollection.all().length + 1;

export function createExperiment(input: {
  title: string;
  hypothesis: string;
  parentExperimentId?: string | null;
  changeFromPrevious?: string | null;
}): Experiment {
  const now = new Date().toISOString();
  const exp: Experiment = {
    id: uid("exp"),
    code: `EXP-${String(counter()).padStart(2, "0")}`,
    title: input.title,
    hypothesis: input.hypothesis,
    changeFromPrevious: input.changeFromPrevious ?? null,
    parentExperimentId: input.parentExperimentId ?? null,
    simulationId: null,
    verdictLabel: null,
    shareRatePct: null,
    targetReachPct: null,
    recommendation: null,
    status: "planned",
    createdAt: now,
    updatedAt: now,
  };
  experimentCollection.upsert(exp);
  return exp;
}

export function attachSimulationResult(
  experimentId: string,
  sim: Simulation,
  recommendation: string | null,
): Experiment | null {
  const exp = experimentCollection.get(experimentId);
  if (!exp || !sim.metrics || !sim.verdict) return exp;
  const updated: Experiment = {
    ...exp,
    simulationId: sim.id,
    verdictLabel: sim.verdict.label,
    shareRatePct: sim.metrics.shareRatePct,
    targetReachPct: sim.metrics.targetReachPct,
    recommendation,
    status: "analyzed",
    updatedAt: new Date().toISOString(),
  };
  experimentCollection.upsert(updated);
  return updated;
}

export function listExperiments(): Experiment[] {
  return experimentCollection
    .all()
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function bestExperiment(): Experiment | null {
  const analyzed = listExperiments().filter((e) => e.shareRatePct != null);
  if (analyzed.length === 0) return null;
  return analyzed.reduce((best, e) =>
    (e.shareRatePct ?? 0) > (best.shareRatePct ?? 0) ? e : best,
  );
}
