import type { Simulation, SimulationPhaseState } from "@/types";
import {
  SimulationEngine,
  type PhaseUpdate,
  type SimulationOutput,
} from "./engine";

export { MATERIALIZE_CAP } from "./constants";

class CancelledError extends Error {
  constructor() {
    super("cancelled");
    this.name = "CancelledError";
  }
}

export interface BuildHandlers {
  onPhase: (phase: SimulationPhaseState) => void;
  onResult: (output: SimulationOutput) => void;
  onCancelled: () => void;
  onError: (message: string) => void;
}

export interface BuildControls {
  cancel: () => void;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Runs the deterministic build (analysis → population → network → seeding →
 * propagation → metrics → verdict). Pacing delays exist only so the staged
 * status messages are readable; the cascade itself is revealed afterwards by the
 * PlaybackController. Cancellation is cooperative between phases.
 */
export function runSimulationBuild(
  sim: Pick<Simulation, "audience" | "config" | "video"> & {
    featureName?: string;
    appFiles?: Simulation["appFiles"];
    pmPrompt?: string;
    focusAreas?: string[];
  },
  handlers: BuildHandlers,
  opts: { phaseDelayMs?: number } = {},
): BuildControls {
  const phaseDelay = opts.phaseDelayMs ?? 420;
  let cancelled = false;

  const toPhase = (p: PhaseUpdate): SimulationPhaseState => ({
    status: p.status,
    message: p.message,
    currentRound: 0,
    totalRounds: sim.config.rounds,
    progress: p.progress,
  });

  const onPhase = async (p: PhaseUpdate) => {
    if (cancelled) throw new CancelledError();
    handlers.onPhase(toPhase(p));
    await wait(phaseDelay);
    if (cancelled) throw new CancelledError();
  };

  (async () => {
    try {
      const engine = new SimulationEngine();
      const output = await engine.simulate(
        {
          audience: sim.audience,
          config: sim.config,
          video: sim.video,
          featureName: sim.featureName,
          appFiles: sim.appFiles,
          pmPrompt: sim.pmPrompt,
          focusAreas: sim.focusAreas,
        },
        onPhase,
      );
      if (cancelled) return handlers.onCancelled();
      handlers.onResult(output);
    } catch (err) {
      if (err instanceof CancelledError || cancelled) return handlers.onCancelled();
      handlers.onError(err instanceof Error ? err.message : "Simulation failed");
    }
  })();

  return {
    cancel: () => {
      cancelled = true;
    },
  };
}
