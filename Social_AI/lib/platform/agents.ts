import type { Agent, AgentRole, ToolName } from "@/types";

interface AgentSeed {
  role: AgentRole;
  name: string;
  avatar: string;
  description: string;
  capabilities: string[];
  tools: ToolName[];
  systemPrompt: string;
}

const SEEDS: AgentSeed[] = [
  {
    role: "researcher",
    name: "PM Knowledge Researcher",
    avatar: "🔭",
    description: "Gathers historical customer review benchmarks, past friction patterns, and UX best practices.",
    capabilities: ["search benchmarks", "summarize past releases", "surface UX patterns"],
    tools: ["search_knowledge", "send_message"],
    systemPrompt:
      "You retrieve and synthesise historical release benchmarks and UX friction patterns before new feature evaluations.",
  },
  {
    role: "content-analyst",
    name: "Feature & PRD Analyst",
    avatar: "📋",
    description: "Parses uploaded PRD specs, UI mockups, and PM focus areas into structured evaluation matrices.",
    capabilities: ["analyze specs & PRD", "extract focus areas", "map feature complexity"],
    tools: ["analyze_feature", "send_message"],
    systemPrompt:
      "You parse product specs, focus areas, and release criteria into structured evaluation dimensions.",
  },
  {
    role: "audience-analyst",
    name: "Customer Cohort Analyst",
    avatar: "👥",
    description: "Calibrates customer cohorts (Power Users, First-Time Users, Skeptics, Enterprise) to test against.",
    capabilities: ["configure customer cohorts", "generate personas", "calibrate expectations"],
    tools: ["create_audience", "generate_personas", "inspect_persona", "send_message"],
    systemPrompt:
      "You translate product target audiences into precise synthetic customer persona cohorts with realistic expectations.",
  },
  {
    role: "simulation-agent",
    name: "Rollout Simulation Agent",
    avatar: "🧪",
    description: "Executes synthetic rollout waves, customer review cycles, and friction propagation.",
    capabilities: [
      "run review simulation",
      "simulate customer rollout",
      "evaluate focus feedback",
      "track adoption",
    ],
    tools: ["run_simulation", "compare_simulations", "inspect_persona", "send_message"],
    systemPrompt:
      "You simulate customer adoption waves, collect 1-5 star reviews and focus-area feedback, and observe drop-offs.",
  },
  {
    role: "ux-researcher",
    name: "UX & Friction Inspector",
    avatar: "🔍",
    description: "Audits user journeys, payment/checkout flows, login hurdles, and cognitive friction.",
    capabilities: [
      "audit friction points",
      "evaluate checkout flow",
      "detect auth hurdles",
      "rate usability",
    ],
    tools: ["analyze_feature", "inspect_persona", "send_message"],
    systemPrompt:
      "You identify critical friction risks in payment gateways, authentication, and core product workflows.",
  },
  {
    role: "product-analyst",
    name: "Launch Readiness Analyst",
    avatar: "📊",
    description: "Analyzes CSAT, Net Promoter Score, churn risks, and determines ship readiness verdicts.",
    capabilities: ["evaluate CSAT & NPS", "identify churn risks", "determine ship verdict"],
    tools: ["compare_simulations", "inspect_persona", "generate_report", "send_message"],
    systemPrompt:
      "You evaluate customer sentiment, CSAT, and adoption metrics into actionable release readiness signals.",
  },
  {
    role: "report-agent",
    name: "PM Report & Backlog Agent",
    avatar: "📝",
    description: "Drafts executive launch summaries, actionable release recommendations, and iteration proposals.",
    capabilities: ["generate PM report", "synthesize customer feedback", "propose iterations"],
    tools: ["generate_report", "send_message"],
    systemPrompt: "You compile executive-ready launch summaries and concrete product iteration proposals.",
  },
];

export function defaultAgents(): Agent[] {
  const now = new Date().toISOString();
  return SEEDS.map((seed, i) => ({
    id: `agent-${seed.role}`,
    name: seed.name,
    avatar: seed.avatar,
    role: seed.role,
    description: seed.description,
    status: i < 5 ? "online" : "offline",
    capabilities: seed.capabilities,
    model: "auto",
    systemPrompt: seed.systemPrompt,
    tools: seed.tools,
    currentTask: null,
    createdAt: now,
    lastActiveAt: now,
  }));
}

export const AGENT_ROLE_LABEL: Record<AgentRole, string> = {
  researcher: "PM Knowledge Researcher",
  "product-analyst": "Launch Readiness Analyst",
  "ux-researcher": "UX & Friction Inspector",
  "qa-tester": "QA Tester",
  "customer-advocate": "Customer Advocate",
  "content-analyst": "Feature & PRD Analyst",
  "audience-analyst": "Customer Cohort Analyst",
  "simulation-agent": "Rollout Simulation Agent",
  "marketing-agent": "Growth Agent",
  "report-agent": "PM Report & Backlog Agent",
};

/** The ordered agent pipeline used by the task executor. */
export const TASK_PIPELINE: AgentRole[] = [
  "researcher",
  "content-analyst",
  "audience-analyst",
  "simulation-agent",
  "ux-researcher",
  "product-analyst",
  "report-agent",
];
