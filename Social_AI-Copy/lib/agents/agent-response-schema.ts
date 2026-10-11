import { z } from "zod";
import type {
  CustomerReview,
  DecisionFactors,
  DecisionSentiment,
  PersonaAction,
  PersonaDecision,
} from "@/types";

export const AGENT_ACTIONS = [
  "adopt",
  "praise",
  "critique",
  "report_issue",
  "abandon",
  "churn",
  "pass",
  // Backward compatibility
  "ignore",
  "like",
  "comment",
  "share",
  "follow",
] as const;

const num0to100 = z.coerce.number().min(0).max(100);
const num1to5 = z.coerce.number().min(1).max(5);

export const FocusAreaFeedbackSchema = z.object({
  area: z.string(),
  sentiment: z.enum(["positive", "neutral", "negative"]).default("neutral"),
  rating: num1to5.default(3),
  comment: z.string().default(""),
});

export const AgentDecisionSchema = z.object({
  action: z.enum(AGENT_ACTIONS),
  rating: num1to5.default(4),
  review_title: z.string().optional().default("Customer Review"),
  review: z.string().min(3).max(1000),
  sentiment: z.enum(["positive", "neutral", "negative"]),
  friction_score: num0to100.default(20),
  adoption_probability: num0to100.default(70),
  focus_area_feedback: z.array(FocusAreaFeedbackSchema).optional().default([]),
  virality_score: num0to100.default(60),
  predicted_share_probability: num0to100.default(50),
});

export type AgentDecision = z.infer<typeof AgentDecisionSchema>;

export const LenientAgentDecisionSchema: z.ZodType<AgentDecision, z.ZodTypeDef, unknown> =
  z.preprocess((v) => normalizeAgentJson(v), AgentDecisionSchema);

export function normalizeAgentJson(value: unknown): unknown {
  if (typeof value !== "object" || value === null) return value;
  const obj = { ...(value as Record<string, unknown>) };

  if (typeof obj.action === "string") {
    const a = obj.action.toLowerCase().trim();
    const map: Record<string, string> = {
      adopt: "adopt",
      adopted: "adopt",
      praise: "praise",
      praised: "praise",
      recommend: "praise",
      critique: "critique",
      critiqued: "critique",
      feedback: "critique",
      "report issue": "report_issue",
      "report_issue": "report_issue",
      bug: "report_issue",
      issue: "report_issue",
      abandon: "abandon",
      abandoned: "abandon",
      dropoff: "abandon",
      churn: "churn",
      churned: "churn",
      cancel: "churn",
      pass: "pass",
      passed: "pass",
      ignore: "pass",
      ignored: "pass",
      watch: "pass",
      like: "praise",
      liked: "praise",
      comment: "critique",
      commented: "critique",
      share: "adopt",
      shared: "adopt",
      follow: "praise",
    };
    obj.action = map[a] ?? ((AGENT_ACTIONS as readonly string[]).includes(a as (typeof AGENT_ACTIONS)[number]) ? a : "pass");
  }

  if (typeof obj.sentiment === "string") {
    const s = obj.sentiment.toLowerCase().trim();
    obj.sentiment = ["positive", "neutral", "negative"].includes(s) ? s : "neutral";
  }

  if (obj.reason && !obj.review) {
    obj.review = obj.reason;
  }

  if (!obj.rating) {
    if (obj.sentiment === "positive") obj.rating = 5;
    else if (obj.sentiment === "negative") obj.rating = 2;
    else obj.rating = 3;
  }

  for (const key of [
    "friction_score",
    "adoption_probability",
    "virality_score",
    "predicted_share_probability",
  ] as const) {
    const raw = obj[key];
    if (typeof raw === "string") {
      const parsed = Number(raw.replace(/[^0-9.]/g, ""));
      if (Number.isFinite(parsed)) obj[key] = parsed <= 1 ? parsed * 100 : parsed;
    } else if (typeof raw === "number" && raw <= 1) {
      obj[key] = raw * 100;
    }
  }

  return obj;
}

const ACTION_STATE_SCORE: Record<string, number> = {
  adopt: 0.85,
  praise: 0.9,
  critique: 0.6,
  report_issue: 0.4,
  abandon: 0.15,
  churn: 0.05,
  pass: 0.25,
  like: 0.7,
  comment: 0.6,
  share: 0.85,
  follow: 0.8,
  ignore: 0.2,
};

export function agentDecisionToPersonaDecision(
  agent: AgentDecision,
  factors: DecisionFactors,
  watchedPct: number,
): PersonaDecision {
  const customerReview: CustomerReview = {
    rating: agent.rating,
    title: agent.review_title || "Feature Review",
    review: agent.review,
    focusAreaFeedback: (agent.focus_area_feedback || []).map((f) => ({
      area: f.area,
      sentiment: f.sentiment,
      rating: f.rating,
      comment: f.comment,
      frictionScore: f.sentiment === "negative" ? 80 : f.sentiment === "positive" ? 15 : 45,
    })),
    frictionScore: Math.round(agent.friction_score),
    adoptionProbability: Math.round(agent.adoption_probability),
    netPromoterScore: Math.round(agent.virality_score),
    keyConcerns: agent.sentiment === "negative" || agent.rating <= 2 ? [agent.review] : [],
    praisedAspects: agent.sentiment === "positive" || agent.rating >= 4 ? [agent.review] : [],
  };

  const action = (agent.action as PersonaAction) || "pass";

  return {
    action,
    rating: agent.rating,
    customerReview,
    engagementScore: Math.max(
      ACTION_STATE_SCORE[action] ?? 0.5,
      agent.adoption_probability / 100,
    ),
    probability: agent.adoption_probability / 100,
    watchedPct,
    factors,
    reason: agent.review,
    decidedBy: "agent",
    sentiment: agent.sentiment as DecisionSentiment,
    viralityScore: Math.round(agent.virality_score),
    predictedShareProbability: Math.round(agent.predicted_share_probability),
  };
}
