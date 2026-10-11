"use client";

import { use } from "react";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/app-shell";
import { SimulationWorkspace } from "@/features/simulation-workspace/simulation-workspace";

export default function SimulationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <>
      <PageHeader title="Simulation workspace" breadcrumb="Simulations" />
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center text-xs text-muted-foreground">
            Loading...
          </div>
        }
      >
        <SimulationWorkspace simulationId={id} />
      </Suspense>
    </>
  );
}
