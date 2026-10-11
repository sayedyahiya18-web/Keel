import type {
  AppFileAsset,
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

import { GroundingEngine } from "./grounding-engine";

interface DecisionContext {
  persona: Persona;
  source: Persona | null;
  relationshipStrength: number;
  round: number;
  previousExposure: number;
}

export class PersonaDecisionEngine {
  private groundingEngine: GroundingEngine;

  constructor(
    private content: ContentProfile,
    private config: SimulationConfig,
    appFiles: AppFileAsset[] = [],
  ) {
    this.groundingEngine = new GroundingEngine(appFiles);
  }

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
    const executionQuality = c.executionQuality;           // 0..1 or undefined
    const isFlaky = c.isFlaky === true;
    const isVerifiedSuccess = c.executionVerified === true || (executionQuality !== undefined && executionQuality >= 0.95 && !isFlaky && issueSeverity <= 0.1);
    // Effective quality for continuous scoring (undefined = no file data → use issueSeverity)
    const effectiveQuality = executionQuality !== undefined ? executionQuality : (isVerifiedSuccess ? 1.0 : issueSeverity > 0.5 ? 0.2 : 0.75);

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

    const baseFriction = clamp(
      issueSeverity * 0.65 +
        securityStress * 0.35 +
        complexityGap * 0.2 +
        (1 - c.credibility) * 0.2 +
        (persona.archetype === "churn_risk" ? 0.35 : 0) +
        // Flaky apps add significant frustration friction
        (isFlaky ? 0.18 : 0) +
        rng.gaussian(0, 0.04),
    );

    const friction = isVerifiedSuccess
      ? clamp(baseFriction * 0.22, 0.04, 0.18)
      : baseFriction;

    // netScore is proportional to executionQuality when available
    const netScore = isVerifiedSuccess
      ? clamp(0.85 + featureValue * 0.1 + rng.range(-0.03, 0.08), 0.72, 0.98)
      : executionQuality !== undefined
        ? clamp(0.12 + effectiveQuality * 0.82 + rng.range(-0.06, 0.06))
        : clamp(
            featureValue - friction * 0.85 + (source ? source.influenceScore * 0.05 : 0),
          );

    // --- STAR RATING: driven by continuous executionQuality ratio ---
    let rating = 3;
    if (isVerifiedSuccess) {
      // Perfect run — overwhelmingly positive
      const r = rng.next();
      rating = r < 0.72 ? 5 : r < 0.96 ? 4 : 3;
    } else if (executionQuality !== undefined) {
      // Proportional distribution based on measured pass ratio
      // eq=1.0 → ~(72%×5 + 24%×4 + 4%×3)  avg≈4.7
      // eq=0.5 → ~(10%×5 + 25%×4 + 32%×3 + 25%×2 + 8%×1) avg≈2.95
      // eq=0.0 → ~(0×5 + 2%×4 + 8%×3 + 35%×2 + 55%×1)    avg≈1.5
      const r = rng.next();
      const q = effectiveQuality; // 0..1

      // Thresholds interpolated linearly from quality
      const p5 = q * q * 0.72;                       // 5-star prob: 0% at q=0, 72% at q=1
      const p4 = p5 + (0.02 + q * 0.46);             // 4-star cumulative
      const p3 = p4 + (0.08 + q * 0.24 - q * q * 0.18); // 3-star cumulative
      const p2 = p3 + ((1 - q) * 0.55);              // 2-star cumulative
      // rest → 1-star

      if (r < p5) rating = 5;
      else if (r < p4) rating = 4;
      else if (r < p3) rating = 3;
      else if (r < p2) rating = 2;
      else rating = 1;

      // Clamp: fully broken (eq≤0.05) can't get >2 stars; fully passing (eq≥0.95) can't get <3
      if (effectiveQuality <= 0.05) rating = Math.min(rating, 2);
      if (effectiveQuality >= 0.95) rating = Math.max(rating, 3);
    } else if (issueSeverity >= 0.6) {
      // Critical issue detected — no numeric test data
      const r = rng.next();
      rating = r < 0.62 ? 1 : r < 0.90 ? 2 : r < 0.97 ? 3 : 4;
    } else if (issueSeverity >= 0.3) {
      // Moderate friction/issue detected
      const r = rng.next();
      if (r < 0.25) rating = 1;
      else if (r < 0.65) rating = 2;
      else if (r < 0.90) rating = 3;
      else rating = 4;
    } else {
      // Normal/healthy release — no file data
      if (netScore >= 0.70 && friction < 0.32) rating = 5;
      else if (netScore >= 0.50 && friction < 0.45) rating = 4;
      else if (netScore >= 0.32 && friction < 0.60) rating = 3;
      else if (netScore >= 0.18) rating = 2;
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

    const evidence = this.groundingEngine.groundReview(
      persona,
      c,
      rating,
      review,
      action,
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
      evidence,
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

  const isVerifiedSuccess = c.executionVerified === true || ((c.executionQuality ?? 0) >= 0.95 && !c.isFlaky && (c.issueSeverity ?? 0) <= 0.1);
  const isFlaky = c.isFlaky === true;
  const qualityPct = c.executionQuality !== undefined ? Math.round(c.executionQuality * 100) : null;

  let title = "Feature Review";
  let review = "";


  if (rating === 5) {
    title = isFlaky
      ? `Passed on retry — but shouldn't need one`
      : isPayment
        ? "Seamless payment checkout!"
        : isLogin
          ? "Instant & secure login experience"
          : isVerifiedSuccess
            ? `${feature} tested flawlessly with zero defects`
            : `${feature} is a huge productivity upgrade`;

    const pool5 = isFlaky
      ? [
          `Works great — once it decides to cooperate. Failed on first attempt but passed cleanly on retry. Needs to be consistent from the start.`,
          `Love the feature when it runs, but it's unreliable. Got a clean result on second try. Still, that first failure is a concern for production.`,
          `Feature passed on my second run. First attempt threw an error but it recovered. Solid when it works, just needs stability polish.`,
        ]
      : isPayment
        ? [
            `Checked out using the payment gateway—card verification was instant and 3D Secure resolved with zero delay. Excellent work.`,
            `Flawless purchase experience. Transaction processed within 2 seconds and confirmation receipt arrived immediately.`,
            `Payment flow is smooth and transparent. Currency conversion and receipt breakdown were super clear.`,
            `Verified payment flow executed with 0 errors. Card authentication and currency calculations worked perfectly.`,
          ]
        : isLogin
          ? [
              `Logged in via SSO seamlessly. The authentication flow is fast, crisp, and retained my active session perfectly.`,
              `Authentication works without a hitch. 2FA prompt was instant and biometric login worked smoothly.`,
              `Zero login redirect issues. Session persisted reliably across tabs and devices with zero authentication errors.`,
            ]
          : [
              `As ${spec.roleDescription.toLowerCase()}, ${feature} directly addresses my daily workflow. UI is polished, intuitive, and saves considerable time.`,
              `Incredible improvement! ${feature} is snappy, well designed, and passed our workflow checks with 100% reliability.`,
              `Execution was completely smooth on first attempt. High reliability, responsive UI, and zero functional friction.`,
            ];

    review = pool5[Math.floor(rng.next() * pool5.length)] ?? pool5[0]!;
  } else if (rating === 4) {
    title = isFlaky
      ? "Mostly good, but intermittent issues"
      : isVerifiedSuccess
        ? "High reliability with smooth workflow"
        : "Solid improvement with minor polish needed";
    const pool4 = isFlaky
      ? [
          `${feature} ran cleanly on second attempt. First run produced an error but retrying worked fine. Mostly satisfied but the inconsistency worries me.`,
          `${qualityPct !== null ? qualityPct + "% of my test runs passed" : "Most runs passed"}, which is decent but not what I'd call production-ready. Worth another iteration.`,
          `Solid feature when it's working, but I saw occasional failures in my testing. Needs reliability fixes before launch.`,
        ]
      : isPayment
        ? [
            `The payment process was straightforward and clear. Would love to see Apple Pay / Google Pay supported as default quick-options alongside credit cards.`,
            `Checkout was successful, but would appreciate saving multiple cards for quick switching.`,
            `Card transaction went through fine, though the invoice download link took a moment to generate.`,
            `Payment processed cleanly with zero errors. Flow is fast and secure.`,
          ]
        : isLogin
          ? [
              `Authentication works reliably. The 2FA prompt was clear, though switching between team workspaces right after login could be one click faster.`,
              `SSO works well. Just wish session persistence remembered my tab state across browser restarts.`,
              `Clean login execution. Seamless sign-in with prompt 2FA verification.`,
            ]
          : [
              `${feature} is well thought out. The core flow works smoothly, though a couple of tooltips or shortcuts would make discoverability even better.`,
              `Good release. Solves the main pain point cleanly with zero blockers and clean execution.`,
              `Solid update! Tested without any functional errors and integrated nicely with our team workflows.`,
            ];

    review = pool4[Math.floor(rng.next() * pool4.length)] ?? pool4[0]!;
  } else if (rating === 3) {
    title = isFlaky ? "Inconsistent — passes sometimes, fails others" : "Functional but has noticeable friction";
    const pool3 = isFlaky
      ? [
          `Got mixed results. ${qualityPct !== null ? qualityPct + "% of attempts succeeded" : "Some attempts succeeded"} — but a production app should be deterministic. This feels unfinished.`,
          `Feature behaves differently on each run. Passed twice, failed once. That kind of inconsistency would frustrate real users in production.`,
          `Some scenarios work great, others fail without clear reason. The non-determinism here needs to be addressed before launch.`,
          `Intermittent — not reliable enough to trust in a live environment.`,
        ]
      : isPayment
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
    title = isFlaky ? "Unreliable — too many failures to trust" : "Frustrating experience in key flow";
    const pool2 = isFlaky
      ? [
          `This is not ready for production. ${qualityPct !== null ? "Only " + qualityPct + "% of test cases passed" : "Too many test cases failed"}. I had to retry multiple times just to get basic functionality working.`,
          `Intermittent failures make this app frustrating to use. Sometimes it works, often it doesn't. I can't rely on it for important tasks.`,
          `Ran several tests — results were inconsistent. Failing flows with no clear error message. The app needs significant stability work.`,
          `First run failed, second passed. That's not acceptable for anything customer-facing. Please fix the non-determinism before launch.`,
        ]
      : isPayment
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
    title = isFlaky ? "Complete failure — unreliable and broken" : "Critical blocker — abandoned flow";
    const pool1 = isFlaky
      ? [
          `Completely unreliable. Application crashed on first attempt and only barely recovered on retry. Not suitable for any user-facing environment.`,
          `This build is fundamentally broken. Failures outnumber successes. Cannot recommend testing on real users in this state.`,
          `Tested multiple times — most runs failed. The few that passed feel like luck rather than reliable engineering.`,
        ]
      : isPayment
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
      comment = isFlaky
        ? `${area}: Mostly worked, though ${qualityPct !== null ? (100 - qualityPct) + "% of runs" : "some runs"} produced failures. Reliability needs improvement.`
        : isVerifiedSuccess
          ? `High satisfaction with ${area}. Verified clean test execution with 0 errors and zero friction.`
          : `High satisfaction with ${area}. Works reliably without friction.`;
    } else if (rating === 3) {
      comment = isFlaky
        ? `${area}: Intermittent failures make this area unpredictable. Passes sometimes, fails others.`
        : `Adequate, but ${area} has minor UX quirks and discoverability friction.`;
    } else if (rating === 2) {
      comment = isFlaky
        ? `${area}: Unreliable execution — too many failures. Needs stability fixes before release.`
        : `Noticeable friction and validation issues identified in ${area}. Needs engineering polish.`;
    } else {
      comment = isFlaky
        ? `${area}: Predominantly failing. This area is not functional in its current state.`
        : `Critical blocker / defect encountered in ${area}. Causes immediate drop-off and user churn.`;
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
