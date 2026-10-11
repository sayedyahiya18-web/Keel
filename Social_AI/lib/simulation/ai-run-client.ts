"use client";

import type { AppFileAsset, AudienceConfig, SimulationConfig, VideoAsset } from "@/types";
import type { SimulationOutput, PhaseUpdate } from "./engine";
import type { BatchProgress } from "@/lib/agents/agent-batch-executor";

export interface AiRunHandlers {
  onPhase: (phase: PhaseUpdate) => void;
  onAgentProgress: (p: BatchProgress) => void;
  onResult: (output: SimulationOutput) => void;
  onError: (message: string) => void;
}

export interface AiRunControls {
  cancel: () => void;
}

/**
 * Client transport for the server-side AI simulation run. LLM calls happen on
 * the server; this consumes the SSE progress stream.
 */
export function runAiSimulation(
  input: {
    audience: AudienceConfig;
    config: SimulationConfig;
    video: VideoAsset | null;
    featureName?: string;
    appFiles?: AppFileAsset[];
    pmPrompt?: string;
    focusAreas?: string[];
    simulationId?: string;
  },
  handlers: AiRunHandlers,
): AiRunControls {
  const controller = new AbortController();

  (async () => {
    let res: Response;
    try {
      res = await fetch("/api/simulations/run", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
        signal: controller.signal,
      });
    } catch {
      handlers.onError("Could not reach the simulation server.");
      return;
    }
    if (!res.ok || !res.body) {
      handlers.onError(`Simulation server error (${res.status}).`);
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    const dispatch = (event: string, data: string) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(data);
      } catch {
        return;
      }
      if (event === "phase") handlers.onPhase(parsed as PhaseUpdate);
      else if (event === "agent") handlers.onAgentProgress(parsed as BatchProgress);
      else if (event === "result") handlers.onResult(parsed as SimulationOutput);
      else if (event === "error")
        handlers.onError((parsed as { message?: string }).message ?? "Simulation failed");
    };

    for (;;) {
      let chunk: ReadableStreamReadResult<Uint8Array>;
      try {
        chunk = await reader.read();
      } catch {
        handlers.onError("Simulation stream interrupted.");
        return;
      }
      if (chunk.done) break;
      buffer += decoder.decode(chunk.value, { stream: true });

      const frames = buffer.split("\n\n");
      buffer = frames.pop() ?? "";
      for (const frame of frames) {
        const lines = frame.split("\n");
        let event = "message";
        let data = "";
        for (const line of lines) {
          if (line.startsWith("event:")) event = line.slice(6).trim();
          else if (line.startsWith("data:")) data += line.slice(5).trim();
        }
        if (data) dispatch(event, data);
      }
    }
  })();

  return { cancel: () => controller.abort() };
}
