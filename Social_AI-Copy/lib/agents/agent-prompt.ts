import type { LLMMessage } from "@/lib/llm";
import type { PersonaAgentContext } from "./agent-context";

const SYSTEM_PROMPT = `You are a real customer / end-user role-playing your reaction to a new or updated application feature.

You are evaluating this application update based on your specific persona traits (profession, tech literacy, security skepticism, friction tolerance, price sensitivity) and specifically evaluating the Product Manager's requested FOCUS AREAS (e.g. payment gateway, login issues, onboarding, speed, navigation).

Instructions:
1. Stay strictly in character as this customer persona.
2. Form an authentic opinion of the feature and specifically critique or praise the focus areas requested by the Product Manager.
3. If this persona has high skepticism or is evaluating a payment gateway / login flow, look out for friction, security concerns, or drop-off moments.
4. If this persona is a power user, evaluate keyboard speed and productivity. If they are a first-time user, evaluate clarity and ease of use.
5. Provide a realistic 1-5 star review rating and detailed customer review text in first-person voice ("I tried checking out with...", "When I logged in using Google SSO...").

Respond with ONLY a JSON object, no markdown fences, matching this format:
{
  "action": "adopt" | "praise" | "critique" | "report_issue" | "abandon" | "churn" | "pass",
  "rating": 1-5 (integer star rating),
  "review_title": "Short catchy title summarizing review",
  "review": "2-4 sentences in first-person giving your customer review of this feature and your experience with the PM's focus areas",
  "sentiment": "positive" | "neutral" | "negative",
  "friction_score": 0-100 (how much friction/confusion you experienced),
  "adoption_probability": 0-100 (likelihood you will regularly use/adopt this feature),
  "focus_area_feedback": [
    {
      "area": "name of focus area (e.g. Payment Gateway or Login)",
      "sentiment": "positive" | "neutral" | "negative",
      "rating": 1-5,
      "comment": "Specific feedback on this focus area"
    }
  ],
  "virality_score": 0-100 (NPS / referral score: how likely you are to recommend this to others),
  "predicted_share_probability": 0-100
}`;

export function buildPersonaAgentMessages(ctx: PersonaAgentContext): LLMMessage[] {
  const p = ctx.persona;
  const t = p.traits;
  const c = ctx.content;

  const user = [
    `CUSTOMER PERSONA PROFILE`,
    `Name: ${p.name}`,
    `Customer Segment / Archetype: ${p.archetype} — ${p.archetypeDescription}`,
    `Age: ${p.age}, Role/Profession: ${p.profession}, Location: ${p.location}`,
    `Interests & Workflows: ${p.interests.join(", ") || "General product usage"}`,
    `Customer Traits (0-100 scale):`,
    `- Tech Literacy: ${t.technicalLevel}`,
    `- Security & Friction Vigilance (Skepticism): ${t.skepticism}`,
    `- Review & Feedback Activity: ${t.socialActivity}`,
    `- Target Customer Fit: ${t.audienceFit}`,
    `- Category Affinity: ${t.contentAffinity}`,
    `- Openness to New Features: ${t.noveltySeeking}`,
    `In Target Customer Segment: ${p.isTarget ? "Yes" : "No"}`,
    ``,
    `APPLICATION FEATURE UNDER EVALUATION`,
    `Feature: ${c.featureName || c.summary}`,
    `Application Category: ${c.productCategory || "Web Application"}`,
    `Change Type: ${c.type}`,
    `Overview: ${c.summary}`,
    `Value Proposition: ${c.hook}`,
    c.focusAreas?.length ? `PRODUCT MANAGER FOCUS AREAS TO EVALUATE: ${c.focusAreas.join(", ")}` : ``,
    c.pmPrompt ? `PRODUCT MANAGER INSTRUCTIONS TO YOU: "${c.pmPrompt}"` : ``,
    c.executionVerified ? `EXECUTION VERIFICATION: 100% automated tests passed with 0 failures and exit code 0. Zero regressions found.` : ``,
    c.detectedSuccesses?.length ? `VERIFIED SUCCESS SIGNALS: ${c.detectedSuccesses.join("; ")}` : ``,
    c.detectedIssues?.length ? `KNOWN DEFECTS / ISSUES IN FEATURE SPEC: ${c.detectedIssues.join("; ")}` : ``,
    c.potentialFrictionPoints?.length ? `POTENTIAL FRICTION POINTS: ${c.potentialFrictionPoints.join("; ")}` : ``,
    `Feature Complexity (0-100): ${c.technicalComplexity}`,
    `UI Polish (0-100): ${c.visualQuality}`,
    `Practical Utility (0-100): ${c.utility}`,
    `Perceived Trust & Credibility (0-100): ${c.credibility}`,
    c.issueSeverity ? `Defect Severity Index (0-100): ${c.issueSeverity}` : ``,
    ``,
    `EVALUATION CONTEXT`,
    `Rollout Cohort Wave: ${ctx.round}`,
    `Prior encounters with this feature: ${ctx.network.exposureCount}`,
    ctx.sharedBy
      ? `Referred or shared by teammate: ${ctx.sharedBy.name} (${ctx.sharedBy.archetype})`
      : `Discovered directly during application usage`,
    ctx.priorActions.length
      ? `Your past interactions with this product: ${ctx.priorActions
          .map((a) => `Round ${a.round}: ${a.action}`)
          .join(", ")}`
      : `First time encountering this feature update.`,
    ``,
    `Provide your customer review and decision now as JSON.`,
  ]
    .filter(Boolean)
    .join("\n");

  return [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: user },
  ];
}
