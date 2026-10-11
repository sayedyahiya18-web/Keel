import type { Report } from "@/types";
import { Collection } from "@/services/persistence/collections";

export const reportCollection = new Collection<Report>("reports");

export function saveReport(report: Report): Report {
  return reportCollection.upsert(report);
}

export function listReports(): Report[] {
  return reportCollection
    .all()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function reportForSimulation(simulationId: string): Report | null {
  return (
    reportCollection.all().find((r) => r.simulationId === simulationId) ?? null
  );
}
