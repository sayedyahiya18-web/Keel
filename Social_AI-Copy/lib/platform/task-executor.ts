"use client";

import type {
  Agent,
  AudienceConfig,
  AudienceSize,
  Simulation,
  VideoAsset,
} from "@/types";
import { DEFAULT_AUDIENCE, DEFAULT_SIM_CONFIG } from "@/lib/simulation/constants";
import { SimulationEngine } from "@/lib/simulation/engine";
import { buildFrames, maxRoundOf } from "@/lib/simulation/frames";
import { persistence } from "@/services/persistence";
import { uid } from "@/services/persistence/collections";
import { AGENT_ROLE_LABEL } from "./agents";
import { logActivity } from "./activity";
import { searchKnowledge, captureSimulationKnowledge, captureReportKnowledge } from "./knowledge";
import { buildReport } from "./report";
import { saveReport } from "./reports-store";
import { createExperiment, attachSimulationResult } from "./experiments";
import { updateTicket } from "./tickets";
import { invokeTool, type ToolContext } from "./tools";

export interface TaskSpec {
  audienceDescription: string;
  audienceSize: AudienceSize;
  video: VideoAsset | null;
  randomSeed: number;
  parentExperimentId?: string | null;
  changeNote?: string | null;
}

export interface TaskResult {
  simulationId: string;
  reportId: string;
  experimentId: string;
}

/** Derive audience dimension weights from the free-form task description. */
function audienceFromDescription(
  description: string,
  size: AudienceSize,
): AudienceConfig {
  const base = structuredClone(DEFAULT_AUDIENCE);
  const d = description.toLowerCase();
  const w = base.dimensionWeights;
  if (/technical|developer|engineer|founder|indie/.test(d)) {
    w.technicalSophistication = 0.85;
    w.profession = 0.85;
    w.productAffinity = 0.8;
  }
  if (/broad|mainstream|consumer|general/.test(d)) {
    w.interests = 0.5;
    w.profession = 0.45;
  }
  return { ...base, targetDescription: description, audienceSize: size };
}

function agentByRole(agents: Agent[], role: Agent["role"]): Agent | undefined {
  return agents.find((a) => a.role === role);
}

/**
 * Runs the full agent pipeline for a ticket:
 * research → content analysis → audience → simulation → analysis → report,
 * then records an experiment, captures knowledge and closes the ticket.
 *
 * The deterministic engine is used so a task always completes; the workspace
 * "Run with AI agents" toggle drives the LLM path separately.
 */
export async function runAgentTask(
  ticketId: string,
  agents: Agent[],
  spec: TaskSpec,
  onStep?: (agentRole: string, message: string) => void,
): Promise<TaskResult> {
  const step = (role: Agent["role"], message: string) => {
    onStep?.(AGENT_ROLE_LABEL[role], message);
  };
  const ctx = (role: Agent["role"]): ToolContext => ({
    agentName: AGENT_ROLE_LABEL[role],
    agentId: agentByRole(agents, role)?.id ?? null,
    ticketId,
  });

  updateTicket(ticketId, { status: "in_progress" });

  // 1 — Researcher -----------------------------------------------------
  step("researcher", "Searching prior simulations and patterns");
  const prior = await invokeTool(
    "search_knowledge",
    `Prior context for "${spec.audienceDescription.slice(0, 60)}"`,
    ctx("researcher"),
    () => searchKnowledge(spec.audienceDescription),
  );
  step(
    "researcher",
    prior.length
      ? `Found ${prior.length} related item(s): ${prior.slice(0, 2).map((k) => k.title).join("; ")}`
      : "No prior context found — running a fresh baseline",
  );

  // 2 — Feature & PRD Analyst ---------------------------------------------
  step("content-analyst", "Profiling feature specifications and focus areas");

  // 3 — Customer Cohort Analyst ------------------------------------------
  step("audience-analyst", "Calibrating target customer persona cohorts");
  const audience = await invokeTool(
    "create_audience",
    `Audience: ${spec.audienceDescription}`,
    ctx("audience-analyst"),
    () => audienceFromDescription(spec.audienceDescription, spec.audienceSize),
  );

  // 4 — Rollout Simulation Agent ----------------------------------------
  step("simulation-agent", "Simulating customer adoption wave & review cycles");
  const simId = uid("sim");
  const now = new Date().toISOString();

  const output = await invokeTool(
    "run_simulation",
    `Running simulation ${simId}`,
    { ...ctx("simulation-agent"), simulationId: simId },
    () =>
      new SimulationEngine().simulate({
        audience,
        config: { ...DEFAULT_SIM_CONFIG, randomSeed: spec.randomSeed },
        video: spec.video,
      }),
  );

  const simulation: Simulation = {
    id: simId,
    name: buildSimName(spec.audienceDescription),
    createdAt: now,
    updatedAt: now,
    status: "complete",
    video: spec.video,
    contentProfile: output.contentProfile,
    audience,
    config: { ...DEFAULT_SIM_CONFIG, randomSeed: spec.randomSeed },
    personas: output.personas,
    network: output.network,
    seedIds: output.seedIds,
    rounds: output.rounds,
    events: output.events,
    metrics: output.metrics,
    verdict: output.verdict,
    projection: output.projection,
    agentRun: output.agentRun,
    phase: {
      status: "complete",
      message: "Simulation complete",
      currentRound: maxRoundOf(output.events),
      totalRounds: maxRoundOf(output.events),
      progress: 1,
    },
  };
  await persistence.save(simulation);
  // touch frames so a later open is instant
  buildFrames(simulation.personas, simulation.network, simulation.events, maxRoundOf(simulation.events));

  logActivity({
    level: "agent",
    actor: AGENT_ROLE_LABEL["simulation-agent"],
    message: `Rollout cascade completed in ${output.rounds.length} waves — verdict: ${output.verdict.label}`,
    ticketId,
    simulationId: simId,
    agentId: agentByRole(agents, "simulation-agent")?.id ?? null,
  });

  // 5 — UX & Friction Inspector -----------------------------
  step("ux-researcher", "Auditing checkout, payment, auth, and usability friction hurdles");

  // 6 — Launch Readiness Analyst ----------------------------
  step(
    "product-analyst",
    `Customer satisfaction (CSAT) ${((output.metrics.csatScorePct ?? 0.8) * 5).toFixed(1)}/5.0 · Target adoption ${Math.round(
      output.metrics.targetReachPct * 100,
    )}%`,
  );

  // 7 — PM Report & Backlog Agent ---------------------------
  step("report-agent", "Compiling executive launch readiness report & action items");
  const report = await invokeTool(
    "generate_report",
    `Report for ${simulation.name}`,
    ctx("report-agent"),
    () => buildReport(simulation, AGENT_ROLE_LABEL["report-agent"]),
  );
  saveReport(report);
  captureReportKnowledge(report);
  captureSimulationKnowledge(simulation);

  // 7 — Experiment loop ---------------------------------
  const experiment = createExperiment({
    title: simulation.name,
    hypothesis: spec.changeNote
      ? `Change: ${spec.changeNote}`
      : `Baseline test of the content against "${spec.audienceDescription}"`,
    parentExperimentId: spec.parentExperimentId ?? null,
    changeFromPrevious: spec.changeNote ?? null,
  });
  attachSimulationResult(experiment.id, simulation, report.recommendations[0] ?? null);

  // 8 — Close the ticket -------------------------------
  updateTicket(ticketId, {
    status: "review",
    simulationId: simId,
    reportId: report.id,
    experimentId: experiment.id,
    result: `${output.verdict.label} — ${report.recommendations[0] ?? report.suggestedNextExperiment}`,
  });
  logActivity({
    level: "system",
    actor: "System",
    message: `Ticket moved to review — ${output.verdict.label}`,
    ticketId,
    simulationId: simId,
  });

  return { simulationId: simId, reportId: report.id, experimentId: experiment.id };
}

function buildSimName(description: string): string {
  const short = description.replace(/\s+/g, " ").trim().slice(0, 48);
  return `Agent run — ${short}${description.length > 48 ? "…" : ""}`;
}
