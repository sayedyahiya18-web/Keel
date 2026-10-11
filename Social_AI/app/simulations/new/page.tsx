import { PageHeader } from "@/components/layout/app-shell";
import { NewSimulationForm } from "@/features/simulation-create/new-simulation-form";

export default function NewSimulationPage() {
  return (
    <>
      <PageHeader
        title="New simulation"
        description="Configure a content input, target audience and propagation model."
        breadcrumb="Simulations / New"
      />
      <div className="min-h-0 flex-1 overflow-auto px-6 py-5">
        <NewSimulationForm />
      </div>
    </>
  );
}
