import type {
  ContentProfile,
  CustomerReview,
  DecisionFactors,
  FocusAreaFeedback,
  Persona,
  PersonaAction,
  PersonaDecision,
  SimulationConfig,
} from "@/types";
import { clamp } from "@/lib/utils";
import { ARCHETYPES } from "./archetypes";
import type { Rng } from "./prng";

interface DecisionContext {
  persona: Persona;
  source: Persona | null;
  relationshipStrength: number;
  round: number;
  previousExposure: number;
}

export class PersonaDecisionEngine {
  constructor(
    private content: ContentProfile,
    private config: SimulationConfig,
  ) {}

  buildFactors(ctx: DecisionContext): DecisionFactors {
    const { persona, round, previousExposure, relationshipStrength } = ctx;
    const spec = ARCHETYPES[persona.archetype] ?? ARCHETYPES.power_user;
    const c = this.content;

    const interestMatch = clamp(
      topicOverlap(persona.interests, [...c.topics, ...c.keywords]) * 0.7 +
        topicOverlap(spec.topicAffinity, c.topics) * 0.3,
    );

    const typeFit = spec.preferredContentTypes.includes(c.contentType) ? 0.2 : 0;
    const contentAffinity = clamp(
      persona.contentAffinity * 0.65 +
        typeFit +
        (1 - Math.abs(persona.technicalLevel - c.technicalComplexity)) * 0.2,
    );

    return {
      audienceFit: persona.audienceFit,
      interestMatch,
      contentAffinity,
      influenceScore: persona.influenceScore,
      socialActivity: persona.socialActivity,
      skepticism: persona.skepticism,
      novelty: clamp(c.novelty * (0.4 + spec.noveltyBias * 0.6)),
      contentUtility: clamp(c.utility * (0.3 + spec.utilityBias * 0.7)),
      relationshipStrength,
      previousExposure,
      currentRound: round,
    };
  }

  decide(ctx: DecisionContext, rng: Rng): PersonaDecision {
    const f = this.buildFactors(ctx);
    const { persona, source } = ctx;
    const spec = ARCHETYPES[persona.archetype] ?? ARCHETYPES.power_user;
    const c = this.content;
    const cfg = this.config;

    const issueSeverity = c.issueSeverity ?? 0.05;

    // Feature value vs user friction balance
    const featureValue = clamp(
      f.audienceFit * 0.2 +
      f.contentUtility * 0.25 +
      f.contentAffinity * 0.15 +
      c.visualQuality * 0.15 +
      c.credibility * 0.15 -
      issueSeverity * 0.45,
    );

    // Friction penalty calculated from issue severity, skepticism, complexity mismatch, and focus areas
    const complexityGap = Math.max(0, c.technicalComplexity - persona.technicalLevel);
    const securityStress = (c.contentType === "checkout_payment" || c.contentType === "login_auth")
      ? f.skepticism * (1.2 - c.credibility)
      : f.skepticism * 0.3;

    const friction = clamp(
      issueSeverity * 0.65 +
        securityStress * 0.35 +
        complexityGap * 0.2 +
        (1 - c.credibility) * 0.2 +
        (persona.archetype === "churn_risk" ? 0.35 : 0) +
        rng.gaussian(0, 0.06),
    );

    const netScore = clamp(
      featureValue - friction * 0.85 + (source ? source.influenceScore * 0.05 : 0),
    );

    // Calculate 1 to 5 star rating
    let rating = 3;
    if (issueSeverity >= 0.6) {
      // Critical issue detected in files/prompt (e.g. payment failure, login bug, crash)
      const r = rng.next();
      if (r < 0.62) {
        rating = 1;
      } else if (r < 0.90) {
        rating = 2;
      } else if (r < 0.97) {
        rating = 3;
      } else {
        rating = 4;
      }
    } else if (issueSeverity >= 0.3) {
      // Moderate friction/issue detected
      const r = rng.next();
      if (r < 0.25) rating = 1;
      else if (r < 0.65) rating = 2;
      else if (r < 0.90) rating = 3;
      else rating = 4;
    } else {
      // Normal/healthy release
      if (netScore >= 0.72 && friction < 0.3) rating = 5;
      else if (netScore >= 0.52 && friction < 0.45) rating = 4;
      else if (netScore >= 0.35 && friction < 0.6) rating = 3;
      else if (netScore >= 0.2) rating = 2;
      else rating = 1;
    }

    const watchedPct = clamp(
      persona.behaviorProfile.attentionSpan * 0.3 +
        c.visualQuality * 0.35 +
        netScore * 0.35 +
        rng.range(-0.05, 0.05),
    );

    // Determine Action
    let action: PersonaAction = "pass";
    const ap = persona.actionPropensities;

    if (rating === 1) {
      action = rng.bool(0.5) ? "abandon" : rng.bool(0.55) ? "report_issue" : "churn";
    } else if (rating === 2) {
      action = rng.bool(0.55) ? "report_issue" : rng.bool(0.55) ? "critique" : "abandon";
    } else if (rating === 3) {
      action = rng.bool(0.55) ? "critique" : "pass";
    } else if (rating === 4) {
      action = ap.adopt > 0.5 ? "adopt" : "praise";
    } else {
      action = rng.bool(0.7) ? "adopt" : "praise";
    }

    const sentiment = rating >= 4 ? "positive" : rating === 3 ? "neutral" : "negative";
    const frictionScore = Math.round(friction * 100);
    const adoptionProbability = Math.round(clamp(netScore * 1.1 - friction * 0.4) * 100);
    const viralityScore = Math.round(clamp(netScore * 0.7 + (rating / 5) * 0.3) * 100);

    const { review, title, focusAreaFeedback } = generateContextualCustomerReview(
      persona,
      c,
      rating,
      frictionScore,
      action,
      rng,
    );

    const customerReview: CustomerReview = {
      rating,
      title,
      review,
      focusAreaFeedback,
      frictionScore,
      adoptionProbability,
      netPromoterScore: viralityScore,
      keyConcerns: rating <= 2 ? [review] : [],
      praisedAspects: rating >= 4 ? [review] : [],
    };

    return {
      action,
      rating,
      customerReview,
      engagementScore: netScore,
      probability: adoptionProbability / 100,
      watchedPct,
      factors: f,
      reason: review,
      decidedBy: "deterministic",
      sentiment,
      viralityScore,
      predictedShareProbability: Math.round(clamp(ap.praise * netScore) * 100),
    };
  }
}

function topicOverlap(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0.3;
  const bset = new Set(b.map((x) => x.toLowerCase()));
  const hits = a.filter((x) =>
    x
      .toLowerCase()
      .split(" ")
      .some((tok) => bset.has(tok)),
  ).length;
  return clamp(hits / Math.max(1, Math.min(a.length, b.length)));
}

function generateContextualCustomerReview(
  persona: Persona,
  c: ContentProfile,
  rating: number,
  frictionScore: number,
  action: PersonaAction,
  rng: Rng,
): { review: string; title: string; focusAreaFeedback: FocusAreaFeedback[] } {
  const spec = ARCHETYPES[persona.archetype] ?? ARCHETYPES.power_user;
  const feature = c.featureName || "this feature";
  const focusAreas = c.focusAreas && c.focusAreas.length > 0
    ? c.focusAreas
    : ["General Usability", "Workflow Speed"];

  const primaryFocus = focusAreas[0] ?? "Usability";
  const isPayment = /pay|checkout|stripe|card|billing|transaction|gateway/i.test(primaryFocus) || c.contentType === "checkout_payment";
  const isLogin = /login|auth|sso|saml|oauth|password|2fa|session/i.test(primaryFocus) || c.contentType === "login_auth";
  const isOnboarding = /onboard|setup|wizard|guide/i.test(primaryFocus) || c.contentType === "onboarding_flow";

  let title = "Feature Review";
  let review = "";

  if (rating === 5) {
    title = isPayment
      ? "Seamless payment checkout!"
      : isLogin
        ? "Instant & secure login experience"
        : `${feature} is a huge productivity upgrade`;

    const pool5 = isPayment
      ? [
          `Checked out using the payment gateway—card verification was instant and 3D Secure resolved with zero delay. Excellent work.`,
          `Flawless purchase experience. Transaction processed within 2 seconds and confirmation receipt arrived immediately.`,
          `Payment flow is smooth and transparent. Currency conversion and receipt breakdown were super clear.`,
        ]
      : isLogin
        ? [
          `Logged in via SSO seamlessly. The authentication flow is fast, crisp, and retained my active session perfectly.`,
          `Authentication works without a hitch. 2FA prompt was instant and biometric login worked smoothly.`,
        ]
        : [
          `As ${spec.roleDescription.toLowerCase()}, ${feature} directly addresses my daily workflow. UI is polished, intuitive, and saves considerable time.`,
          `Incredible improvement! ${feature} is snappy, well designed, and makes our team twice as productive.`,
        ];

    review = pool5[Math.floor(rng.next() * pool5.length)] ?? pool5[0]!;
  } else if (rating === 4) {
    title = "Solid improvement with minor polish needed";
    const pool4 = isPayment
      ? [
          `The payment process was straightforward and clear. Would love to see Apple Pay / Google Pay supported as default quick-options alongside credit cards.`,
          `Checkout was successful, but would appreciate saving multiple cards for quick switching.`,
          `Card transaction went through fine, though the invoice download link took a moment to generate.`,
        ]
      : isLogin
        ? [
          `Authentication works reliably. The 2FA prompt was clear, though switching between team workspaces right after login could be one click faster.`,
          `SSO works well. Just wish session persistence remembered my tab state across browser restarts.`,
        ]
        : [
          `${feature} is well thought out. The core flow works smoothly, though a couple of tooltips or shortcuts would make discoverability even better.`,
          `Good release. Solves the main pain point cleanly with only minor visual layout polish needed.`,
        ];

    review = pool4[Math.floor(rng.next() * pool4.length)] ?? pool4[0]!;
  } else if (rating === 3) {
    title = "Functional but has noticeable friction";
    const pool3 = isPayment
      ? [
          `Completed payment, but had confusion on the final step: tax and currency exchange weren't clearly itemized until the confirmation screen.`,
          `Payment took two attempts because 3D Secure modal didn't load properly on first click. Eventually worked.`,
          `Checkout is usable but feels clunky. Form field validation only triggers after clicking Submit instead of inline.`,
        ]
      : isLogin
        ? [
          `Login succeeded on desktop, but on mobile browser the OAuth redirect took two attempts to persist the session. Needs testing on edge cases.`,
          `2FA SMS verification had a 45 second delay before arriving. Adequate, but could be faster.`,
        ]
        : [
          `Decent concept, but as a ${spec.label}, I found the navigation slightly unintuitive. Took me a few minutes to locate where settings were moved.`,
          `Works but feels incomplete. Key actions require more clicks than the previous version.`,
        ];

    review = pool3[Math.floor(rng.next() * pool3.length)] ?? pool3[0]!;
  } else if (rating === 2) {
    title = "Frustrating experience in key flow";
    const pool2 = isPayment
      ? [
          `Encountered payment gateway friction: card error validation gave a generic code instead of explaining which field failed. Almost abandoned the purchase.`,
          `Payment redirect hung on 3D Secure verification for nearly a minute. Felt insecure and frustrating.`,
          `Checkout failed on my corporate debit card without explanation. Had to retry with a personal card.`,
          `Billing address validation keeps rejecting valid zip codes. High friction during purchase.`,
        ]
      : isLogin
        ? [
          `Had login session issues: redirected back to login screen after entering 2FA code. Frustrating experience that blocks daily work.`,
          `SSO SAML login threw an invalid state error on initial try. Required clearing browser cookies.`,
          `Session expires way too quickly, forcing re-authentication every 15 minutes.`,
        ]
        : [
          `${feature} introduces unnecessary friction. Too many clicks required compared to the previous version, causing drop-offs in our team.`,
          `Performance regression: layout shifts when loading and buttons become unclickable for several seconds.`,
        ];

    review = pool2[Math.floor(rng.next() * pool2.length)] ?? pool2[0]!;
  } else {
    title = "Critical blocker — abandoned flow";
    const pool1 = isPayment
      ? [
          `Critical payment failure: the gateway modal timed out during 3D Secure verification and didn't restore the cart. Completely blocked from purchasing.`,
          `Payment gateway crashed at the final checkout step with error 'Transaction could not be processed'. Cart was lost and card was declined.`,
          `Unable to complete purchase: card processing failed with a 500 error and no alternative payment options were provided. Left the app.`,
          `Fatal checkout bug: clicking 'Pay Now' triggers an endless loading spinner without charging or confirming. Completely broken.`,
        ]
      : isLogin
        ? [
          `Fatal authentication bug: unable to log in with our company SSO domain. Received a 401 Unauthorized error with no recovery option.`,
          `Authentication loop: entering valid credentials continuously redirects back to the login screen without error explanation.`,
          `2FA authentication failure: verification code refused and locked account access. Entire workflow halted.`,
        ]
        : [
          `Severe usability regression in ${primaryFocus}. The new update breaks my primary workflow, freezes the page, and caused team-wide confusion.`,
          `Critical defect: clicking the main action button triggers an application error screen. Cannot complete core tasks.`,
        ];

    review = pool1[Math.floor(rng.next() * pool1.length)] ?? pool1[0]!;
  }

  const focusAreaFeedback: FocusAreaFeedback[] = focusAreas.map((area) => {
    const areaRating = rating;
    const areaSentiment = rating >= 4 ? "positive" : rating === 3 ? "neutral" : "negative";
    let comment = "";
    if (rating >= 4) {
      comment = `High satisfaction with ${area}. Works reliably without friction.`;
    } else if (rating === 3) {
      comment = `Adequate, but ${area} has minor UX quirks and discoverability friction.`;
    } else if (rating === 2) {
      comment = `Noticeable friction and validation issues identified in ${area}. Needs engineering polish.`;
    } else {
      comment = `Critical blocker / defect encountered in ${area}. Causes immediate drop-off and user churn.`;
    }

    return {
      area,
      rating: areaRating,
      sentiment: areaSentiment,
      frictionScore: rating <= 2 ? Math.round(clamp(80 + rng.range(-10, 15))) : rating === 3 ? Math.round(clamp(45 + rng.range(-10, 10))) : Math.round(clamp(15 + rng.range(-10, 10))),
      comment,
    };
  });

  return { review, title, focusAreaFeedback };
}
