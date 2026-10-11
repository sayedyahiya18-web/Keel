import type { Persona, Report, ReportSection, Simulation } from "@/types";
import { formatPct } from "@/lib/utils";
import { ARCHETYPES } from "@/lib/simulation/archetypes";
import { uid } from "@/services/persistence/collections";

function topPersonas(personas: Persona[], n: number): Persona[] {
  const rank = (p: Persona) => {
    const acted = p.engagementHistory.some((e) =>
      ["adopt", "praise", "critique", "report_issue", "share", "comment"].includes(e.action),
    );
    return (
      (acted ? 1 : 0) * 2 +
      p.influenceScore +
      p.audienceFit * 0.5 +
      (p.isSeed ? 0.5 : 0)
    );
  };
  return [...personas].sort((a, b) => rank(b) - rank(a)).slice(0, n);
}

export function buildReport(sim: Simulation, generatedBy = "Product Analyst Agent"): Report {
  const m = sim.metrics;
  const v = sim.verdict;
  if (!m || !v || !sim.contentProfile) {
    throw new Error("Cannot build a report before the simulation completes.");
  }
  const c = sim.contentProfile;
  const reached = sim.personas.filter((p) => p.currentState !== "neutral" && p.currentState !== "target");
  const key = topPersonas(sim.personas, 5);
  const lastRound = sim.rounds[sim.rounds.length - 1];

  const sections: ReportSection[] = [
    {
      heading: "Feature specification & focus areas",
      body: `${c.summary} Value Proposition: ${c.hook}`,
      bullets: [
        `Application Category: ${c.productCategory || "Web Application"} · Change Type: ${c.contentType.replace(/_/g, " ")}`,
        `PM Focus Areas: ${(c.focusAreas || sim.focusAreas || ["General Usability"]).join(", ")}`,
        `UI Polish: ${formatPct(c.visualQuality)}, Practical Utility: ${formatPct(c.utility)}, Credibility: ${formatPct(c.credibility)}`,
        `Estimated Adoption Rate: ${formatPct(c.estimatedWatchThrough)}`,
      ],
    },
    {
      heading: "Target customer segments",
      body: sim.audience.targetDescription,
      bullets: [
        `Simulated Customer Cohort: ${sim.personas.length} personas (${sim.personas.filter((p) => p.isTarget).length} in-target)`,
        `Customer Archetype Mix: ${summariseArchetypes(sim.personas)}`,
      ],
    },
    {
      heading: "Customer review & CSAT breakdown",
      body: `${reached.length} customer personas reviewed the feature. Average customer rating: ${(m.avgCustomerRating ?? 4.0).toFixed(1)} / 5.0 stars with ${formatPct(m.csatScorePct ?? 0.8)} Customer Satisfaction (CSAT).`,
      bullets: [
        `Review Sentiment: ${m.sentimentBreakdown.positive} positive (4-5★) / ${m.sentimentBreakdown.neutral} neutral (3★) / ${m.sentimentBreakdown.negative} negative (1-2★)`,
        `Friction Index: ${formatPct(m.frictionIndexPct ?? 0.25)} · Net Promoter Score (NPS): ${m.netPromoterScore > 0 ? `+${m.netPromoterScore}` : m.netPromoterScore}`,
        `Feature Adoption Rate: ${formatPct(m.adoptionRatePct ?? 0.65)} · Drop-off Rate: ${formatPct(m.dropoffRatePct ?? 0.15)}`,
      ],
    },
    {
      heading: "Evaluated focus areas feedback",
      body: m.focusAreaMetrics && m.focusAreaMetrics.length > 0
        ? `Evaluated ${m.focusAreaMetrics.length} specific focus areas specified by Product Management:`
        : "General usability evaluated across customer cohorts.",
      bullets: m.focusAreaMetrics?.map(
        (fa) =>
          `[${fa.area}]: ${fa.avgRating.toFixed(1)}★ rating (${fa.positiveCount} positive, ${fa.negativeCount} negative) — Friction: ${formatPct(fa.frictionIndexPct)}`,
      ),
    },
    {
      heading: "Key customer personas & reviews",
      body: "Representative customer persona reactions across cohorts:",
      bullets: key.map((p) => {
        const last = [...p.engagementHistory].reverse().find((e) => e.action !== "exposed");
        const spec = ARCHETYPES[p.archetype] ?? ARCHETYPES.power_user;
        return `${p.name} (${spec.label}) — Action: ${last?.action || "pass"} (${last?.rating || 4}★): "${last?.reason || "Tested feature"}"`;
      }),
    },
    {
      heading: "Rollout wave progression",
      body: `Rollout simulated across ${sim.rounds.length} waves. Stopped because: ${
        lastRound?.terminationReason ?? "rollout wave limit reached"
      }. Adoption grew ${sim.rounds.map((r) => `+${r.newlyExposed}`).join(", ")} across waves.`,
    },
  ];

  const risks: string[] = [
    ...(m.frictionIndexPct > 0.35
      ? [`Elevated friction (${formatPct(m.frictionIndexPct)}) in core workflows may increase churn among new users.`]
      : []),
    ...(c.focusAreas?.some((f) => /pay|checkout|card/i.test(f))
      ? ["Ensure payment gateway handles 3D-Secure timeouts and card validation errors with actionable messages."]
      : []),
    ...(c.focusAreas?.some((f) => /login|auth|sso/i.test(f))
      ? ["Verify OAuth and SSO session redirects across mobile web and private browser tabs."]
      : []),
    `Monitor first-time user drop-off during initial onboarding wave.`,
  ];

  const recommendations: string[] = [
    `Verdict: ${v.label} — ${v.headline}`,
    `Address friction points identified in ${(c.focusAreas || ["primary flow"]).join(", ")}.`,
    `Optimize secondary action discoverability with contextual tooltips and keyboard shortcuts for power users.`,
    `Roll out to a 10% beta customer cohort before enabling full general availability.`,
  ];

  return {
    id: uid("rep"),
    simulationId: sim.id,
    title: `${sim.name} — PM Launch Readiness & Customer Feedback Report`,
    executiveSummary: `${v.label}: ${v.headline} CSAT ${formatPct(m.csatScorePct ?? 0.8)} with ${(m.avgCustomerRating ?? 4.0).toFixed(1)}/5.0 star average rating and ${formatPct(m.adoptionRatePct ?? 0.65)} adoption.`,
    sections,
    risks,
    recommendations,
    suggestedNextExperiment: `A/B test refined flow for ${(c.focusAreas || ["checkout and authentication"]).slice(0, 2).join(" & ")} with simplified step validation.`,
    generatedBy,
    createdAt: new Date().toISOString(),
  };
}

function summariseArchetypes(personas: Persona[]): string {
  const counts = new Map<string, number>();
  for (const p of personas) {
    const label = ARCHETYPES[p.archetype]?.label ?? p.archetype;
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([k, v]) => `${k} (${v})`)
    .join(", ");
}
