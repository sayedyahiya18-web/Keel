import type {
  AppFileAsset,
  ContentProfile,
  ContentSignalsExtended,
  ContentTone,
  ContentType,
  FeatureChangeType,
} from "@/types";
import { clamp } from "@/lib/utils";
import { INTERESTS_CORE, INTERESTS_WIDE } from "./constants";
import { deriveContentSignals } from "./estimation/content-signals";
import { hashSeed, Rng } from "./prng";

export interface ContentAnalysisInput {
  featureName?: string;
  appFiles?: AppFileAsset[];
  pmPrompt?: string;
  focusAreas?: string[];
  applicationCategory?: string;
  changeType?: FeatureChangeType;
  video?: { fileName: string; duration?: number; mimeType?: string } | null;
  targetDescription: string;
  hints?: {
    contentQuality?: number;
    audienceRelevance?: number;
    signalOverrides?: Partial<ContentSignalsExtended>;
  };
}

export interface ContentAnalyzer {
  readonly id: string;
  analyze(input: ContentAnalysisInput): Promise<ContentProfile>;
}

const TONES: ContentTone[] = [
  "frictionless",
  "intuitive",
  "technical",
  "complex",
  "transactional",
  "educational",
  "promotional",
];

const CONTENT_TYPES: ContentType[] = [
  "new_feature",
  "checkout_payment",
  "login_auth",
  "onboarding_flow",
  "ui_redesign",
  "pricing_update",
  "product_demo",
  "tutorial",
  "case_study",
];

function tokens(...parts: string[]): string[] {
  return parts
    .join(" ")
    .toLowerCase()
    .replace(/[_\-.]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export class DeterministicContentAnalyzer implements ContentAnalyzer {
  readonly id = "deterministic";

  async analyze(input: ContentAnalysisInput): Promise<ContentProfile> {
    const {
      featureName = "",
      appFiles = [],
      pmPrompt = "",
      focusAreas = [],
      applicationCategory = "B2B SaaS / Web App",
      changeType = "new_feature",
      video,
      targetDescription = "",
      hints,
    } = input;

    const fileNames = appFiles.map((f) => f.fileName).join(" ") + (video?.fileName ? ` ${video.fileName}` : "");
    const fileSnippets = appFiles.map((f) => f.textSnippet ?? "").join(" ");
    const seedKey = `${featureName}:${fileNames}:${pmPrompt}:${focusAreas.join(",")}:${targetDescription}`;
    const rng = new Rng(hashSeed(seedKey));

    const combinedText = `${featureName} ${pmPrompt} ${focusAreas.join(" ")} ${fileNames} ${fileSnippets} ${targetDescription} ${applicationCategory}`.toLowerCase();
    const has = (re: RegExp) => re.test(combinedText);

    // Context domain flags for PM feature analysis
    const hasPayment = has(/pay|checkout|stripe|paypal|billing|card|subscription|invoice|purchase|price|tier|transaction|gateway/i);
    const hasLogin = has(/login|auth|sso|saml|oauth|password|sign[ -]?in|sign[ -]?up|2fa|security|session|credential/i);
    const hasOnboarding = has(/onboard|welcome|setup|wizard|activation|guide|tour|first[ -]?time/i);
    const hasPerformance = has(/speed|slow|fast|latency|load|crash|hang|render|mobile|responsive|unresponsive|memory/i);
    const hasRedesign = has(/redesign|ui|ux|navigation|layout|button|theme|dark[ -]?mode|menu/i);
    const hasTechnical = has(/api|developer|webhook|sdk|endpoint|backend|code|database|query/i);

    // --- ISSUE & DEFECT DETECTION ALGORITHM ---
    const detectedIssues: string[] = [];
    let issueSeverity = 0.05;

    // Payment defect patterns
    const hasPaymentIssue = has(
      /payment[ -]?(issue|fail|error|bug|problem|glitch|crash)|(fail|error|issue|bug|problem|declined|timeout|broken|reject).*(pay|checkout|stripe|card|billing|gateway)|(pay|checkout|stripe|card|billing|gateway).*(fail|error|issue|bug|problem|declined|timeout|broken|reject)|3d[ -]?secure.*(timeout|fail|error|hang)|card.*(decline|error|invalid|fail)|cannot pay|unable to pay|lost cart|cart drop/i,
    );
    if (hasPaymentIssue) {
      issueSeverity = Math.max(issueSeverity, 0.82);
      detectedIssues.push("Payment gateway failure / 3D Secure timeout during checkout verification");
      detectedIssues.push("Card decline errors with unhelpful error messaging causing customer drop-off");
      detectedIssues.push("Missing fallback payment options and shopping cart persistence failure");
    }

    // Login & Auth defect patterns
    const hasLoginIssue = has(
      /login[ -]?(issue|fail|error|bug|problem|loop)|(fail|error|issue|bug|loop|timeout|broken).*(login|auth|sso|saml|oauth|2fa|session)|(login|auth|sso|saml|oauth|2fa|session).*(fail|error|issue|bug|loop|timeout|broken)|cannot log|cant log|unauthorized|401|403|token expir/i,
    );
    if (hasLoginIssue) {
      issueSeverity = Math.max(issueSeverity, 0.78);
      detectedIssues.push("Authentication / SSO infinite redirect loop preventing account access");
      detectedIssues.push("2FA verification timeout and premature session termination");
    }

    // Performance / Crash defect patterns
    const hasCrashOrPerfIssue = has(
      /crash|freeze|hang|unresponsive|500 internal|infinite loop|memory leak|high latency|laggy|extreme slow/i,
    );
    if (hasCrashOrPerfIssue) {
      issueSeverity = Math.max(issueSeverity, 0.75);
      detectedIssues.push("Application instability / page freeze under standard workload");
    }

    // General defect / bug indicators
    const hasGeneralIssue = has(
      /\b(bug|bugs|error|errors|issue|issues|fail|fails|failed|failure|broken|problem|problems|regression|defect|blocker|incident|ticket)\b/i,
    );
    if (hasGeneralIssue && issueSeverity <= 0.05) {
      issueSeverity = 0.55;
      detectedIssues.push("Reported functional defects and workflow regressions in feature spec");
    }

    // Check if changeType was explicitly marked as bug_fix or pricing_checkout with issues
    if (changeType === "bug_fix" && issueSeverity <= 0.05) {
      issueSeverity = 0.45;
      detectedIssues.push("Edge-case regressions and unresolved customer bugs under testing");
    }

    const resolvedFocusAreas = focusAreas.length > 0
      ? focusAreas
      : [
          ...(hasPayment ? ["Payment Gateway & Checkout"] : []),
          ...(hasLogin ? ["Login, SSO & Authentication"] : []),
          ...(hasOnboarding ? ["Onboarding & First-Time Flow"] : []),
          ...(hasPerformance ? ["Performance & Mobile UI"] : []),
          ...(hasRedesign ? ["Navigation & Visual Hierarchy"] : []),
        ];

    if (resolvedFocusAreas.length === 0) {
      resolvedFocusAreas.push("Feature Usability & Value Fit");
    }

    let contentType: ContentType = "new_feature";
    if (hasPayment) contentType = "checkout_payment";
    else if (hasLogin) contentType = "login_auth";
    else if (hasOnboarding) contentType = "onboarding_flow";
    else if (hasRedesign) contentType = "ui_redesign";

    const qualityDial = hints?.contentQuality ?? (issueSeverity > 0.5 ? 0.3 : 0.7);

    // Calculate core metrics driven by issue severity
    const technicalComplexity = clamp(
      rng.gaussian(hasTechnical ? 0.72 : hasPayment || hasLogin ? 0.58 : 0.38, 0.1),
    );
    const novelty = clamp(
      rng.gaussian(changeType === "new_feature" ? 0.68 : 0.45, 0.12) + (qualityDial - 0.5) * 0.15,
    );

    // When severe issues exist, utility and credibility crash
    const baseUtility = issueSeverity > 0.5
      ? 0.22 + (1 - issueSeverity) * 0.2
      : 0.72;
    const utility = clamp(rng.gaussian(baseUtility, 0.08) + (qualityDial - 0.5) * 0.2);

    const baseCredibility = issueSeverity > 0.5
      ? 0.18 + (1 - issueSeverity) * 0.25
      : (hasPayment || hasLogin ? 0.75 : 0.65);
    const credibility = clamp(
      rng.gaussian(baseCredibility, 0.08) + (qualityDial - 0.5) * 0.2,
    );

    const visualQuality = clamp(
      rng.gaussian(hasRedesign ? 0.76 : 0.65, 0.12) - (issueSeverity > 0.5 ? 0.15 : 0) + (qualityDial - 0.5) * 0.2,
    );
    const emotionalIntensity = clamp(
      rng.gaussian(issueSeverity > 0.5 ? 0.82 : hasPayment ? 0.65 : 0.45, 0.1),
    );
    const callToAction = clamp(
      rng.gaussian(hasPayment || hasOnboarding ? 0.75 : 0.5, 0.14) - (issueSeverity > 0.5 ? 0.25 : 0),
    );
    const estimatedWatchThrough = clamp(
      issueSeverity > 0.5
        ? 0.18 + (1 - issueSeverity) * 0.2
        : 0.45 + utility * 0.3 + visualQuality * 0.2 - technicalComplexity * 0.15,
    );

    const tone: ContentTone = issueSeverity > 0.5
      ? "complex"
      : hasLogin || hasPayment
        ? "transactional"
        : hasTechnical
          ? "technical"
          : hasRedesign
            ? "intuitive"
            : "frictionless";

    // Potential friction points based on detected issues, PM prompt, and feature type
    const potentialFrictionPoints: string[] = [];
    if (detectedIssues.length > 0) {
      potentialFrictionPoints.push(...detectedIssues);
    }
    if (hasPayment && potentialFrictionPoints.length < 3) {
      potentialFrictionPoints.push("3D-Secure timeout or bank redirection delays");
      potentialFrictionPoints.push("Lack of alternative payment methods (Apple Pay, PayPal)");
      potentialFrictionPoints.push("Unexpected VAT/tax calculation at final checkout step");
    }
    if (hasLogin && potentialFrictionPoints.length < 3) {
      potentialFrictionPoints.push("Social OAuth redirect loop on mobile browsers");
      potentialFrictionPoints.push("Confusing 2FA SMS vs Authenticator App setup");
      potentialFrictionPoints.push("Session expiration during multi-step work");
    }
    if (hasOnboarding && potentialFrictionPoints.length < 3) {
      potentialFrictionPoints.push("Too many mandatory form inputs before showing value");
      potentialFrictionPoints.push("Empty state lacks clear actionable templates");
    }
    if (hasPerformance && potentialFrictionPoints.length < 3) {
      potentialFrictionPoints.push("Laggy UI updates on large datasets");
      potentialFrictionPoints.push("Small tap targets on mobile screens");
    }
    if (potentialFrictionPoints.length === 0) {
      potentialFrictionPoints.push("Learning curve for new navigation structure");
      potentialFrictionPoints.push("Discoverability of secondary action buttons");
    }

    const keyRisks: string[] = issueSeverity > 0.5
      ? [
          `Critical blockers in ${resolvedFocusAreas[0] ?? "primary flow"} will cause severe customer drop-offs and negative app reviews.`,
          `Security-conscious and paying customer cohorts face severe friction and churn risk.`,
          `High influx of customer support tickets expected if released in current state without bug fixes.`,
        ]
      : [
          `Friction in ${resolvedFocusAreas[0] ?? "primary flow"} may elevate drop-off rate among first-time users.`,
          `Skeptical / security-conscious customer cohort requires explicit trust signals.`,
          `Power users may critique workflow changes if keyboard shortcuts or rapid actions are altered.`,
        ];

    const topics = [
      ...resolvedFocusAreas,
      applicationCategory,
      ...(hasPayment ? ["Payment Processing", "Checkout Flow"] : []),
      ...(hasLogin ? ["Authentication", "SSO"] : []),
    ].slice(0, 5);

    const keywords = Array.from(
      new Set([
        ...tokens(featureName, pmPrompt, ...resolvedFocusAreas),
        ...INTERESTS_CORE.slice(0, 4),
      ]),
    ).slice(0, 10);

    const base = {
      contentType,
      technicalComplexity,
      novelty,
      utility,
      emotionalIntensity,
      credibility,
      visualQuality,
      callToAction,
      estimatedWatchThrough,
      tone,
      topics,
    };

    const signalHints: Partial<ContentSignalsExtended> = { ...hints?.signalOverrides };
    if (issueSeverity > 0.5) {
      signalHints.utility = utility;
      signalHints.controversy = clamp(0.7 + issueSeverity * 0.25); // High friction & customer backlash
      signalHints.relatability = clamp(0.3);
      signalHints.commentability = clamp(0.85); // High complaint volume
    } else if (hasPayment || hasLogin) {
      signalHints.utility = clamp(0.85);
      signalHints.controversy = clamp(0.35);
    }
    const signals = deriveContentSignals(base, signalHints);

    const displayFeatureName = featureName.trim() || (appFiles[0]?.fileName ? appFiles[0].fileName.replace(/\.[^/.]+$/, "") : "New Feature Update");

    return {
      featureName: displayFeatureName,
      applicationCategory,
      changeType,
      focusAreas: resolvedFocusAreas,
      pmPrompt,
      valueProposition: issueSeverity > 0.5
        ? `Identifies critical defects and friction points in ${resolvedFocusAreas.slice(0, 2).join(" & ")} before customer launch.`
        : `Streamlines ${resolvedFocusAreas.slice(0, 2).join(" & ")} with improved usability and conversion.`,
      potentialFrictionPoints,
      keyRisks,
      issueSeverity,
      detectedIssues,
      contentType,
      technicalComplexity,
      novelty,
      utility,
      emotionalIntensity,
      credibility,
      visualQuality,
      callToAction,
      estimatedWatchThrough,
      tone,
      topics,
      keywords,
      productCategory: applicationCategory,
      audienceSignals: [
        `Focus: ${resolvedFocusAreas.join(", ")}`,
        `App Type: ${applicationCategory}`,
        `Change: ${changeType.replace(/_/g, " ")}`,
        ...(issueSeverity > 0.5 ? [`Issues Detected: Severity ${Math.round(issueSeverity * 100)}%`] : []),
      ],
      targetAudienceSignals: [
        hasPayment ? "e-commerce & paying customers" : "active product users",
        hasLogin ? "authenticated users & team admins" : "general software users",
      ],
      signals,
      summary: issueSeverity > 0.5
        ? `${displayFeatureName} (${changeType.replace(/_/g, " ")}) for ${applicationCategory}. Evaluated against focus areas: ${resolvedFocusAreas.join(", ")}. Critical issues detected (${detectedIssues.length} defects identified).`
        : `${displayFeatureName} (${changeType.replace(/_/g, " ")}) for ${applicationCategory}. Evaluated against focus areas: ${resolvedFocusAreas.join(", ")}.`,
      hook: issueSeverity > 0.5
        ? `Evaluates critical defect exposure, friction, and negative customer reviews for ${displayFeatureName}.`
        : `Evaluates customer reaction, usability friction, and review sentiment for ${displayFeatureName}.`,
      analyzedBy: this.id,
    };
  }
}

const registry = new Map<string, ContentAnalyzer>();
const deterministic = new DeterministicContentAnalyzer();
registry.set(deterministic.id, deterministic);

export function registerContentAnalyzer(analyzer: ContentAnalyzer): void {
  registry.set(analyzer.id, analyzer);
}

export function getContentAnalyzer(id?: string): ContentAnalyzer {
  return (id && registry.get(id)) || deterministic;
}
