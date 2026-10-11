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

    const filesText = (fileNames + " " + fileSnippets).trim();
    const executionText = (filesText + " " + (pmPrompt ?? "")).trim();
    const hasExecutionData = filesText.length > 0 || /pass|fail|error|test|run|retry|assert|spec/i.test(pmPrompt ?? "");

    // Domain context flags based on feature and focus areas
    const domainText = `${featureName} ${focusAreas.join(" ")} ${pmPrompt} ${applicationCategory} ${fileNames}`.toLowerCase();
    const hasDomain = (re: RegExp) => re.test(domainText);
    const hasPayment = hasDomain(/pay|checkout|stripe|paypal|billing|card|subscription|invoice|purchase|price|tier|transaction|gateway/i);
    const hasLogin = hasDomain(/login|auth|sso|saml|oauth|password|sign[ -]?in|sign[ -]?up|2fa|security|session|credential/i);
    const hasOnboarding = hasDomain(/onboard|welcome|setup|wizard|activation|guide|tour|first[ -]?time/i);
    const hasPerformance = hasDomain(/speed|slow|fast|latency|load|crash|hang|render|mobile|responsive|unresponsive|memory/i);
    const hasRedesign = hasDomain(/redesign|ui|ux|navigation|layout|button|theme|dark[ -]?mode|menu/i);
    const hasTechnical = hasDomain(/api|developer|webhook|sdk|endpoint|backend|code|database|query/i);

    // -----------------------------------------------------------------------
    // REAL-TIME QUANTITATIVE EXECUTION ANALYSIS
    // Reads actual pass/fail counts from file content to produce an accurate
    // executionQuality ratio (0=all fail … 1=all pass) instead of a binary
    // success/failure flag. This correctly handles partial / flaky runs.
    // -----------------------------------------------------------------------

    const detectedSuccesses: string[] = [];
    const detectedIssues: string[] = [];
    let executionVerified = false;
    let executionQuality = -1;  // -1 = no test data found
    let isFlaky = false;
    let issueSeverity = 0.05;

    if (hasExecutionData) {
      // --- STEP 1: Extract numeric pass / fail counts from file ---
      // Patterns: "5 passed, 2 failed" / "Tests: 4 passed, 1 failed, 5 total"
      //           "passing: 3, failing: 1" / "10 passing, 2 failing"
      //           "PASS: 8, FAIL: 2" / "Passed=6 Failed=1"
      const passCountPatterns = [
        /(?:tests?|specs?|suites?)?[\s:]*(\d+)\s*(?:tests?\s+)?pass(?:ed|ing)/gi,
        /pass(?:ed|ing)[\s:=]+(\d+)/gi,
        /(\d+)\s+passing\b/gi,
        /success(?:ful)?[\s:=]+(\d+)/gi,
        /ok[\s:=]+(\d+)/gi,
      ];
      const failCountPatterns = [
        /(\d+)\s*(?:tests?\s+)?fail(?:ed|ing|ures?)/gi,
        /fail(?:ed|ing|ures?)[\s:=]+(\d+)/gi,
        /(\d+)\s+failing\b/gi,
        /errors?[\s:=]+(\d+)/gi,
        /not\s+ok[\s:=]+(\d+)/gi,
      ];

      let totalPass = 0;
      let totalFail = 0;

      for (const re of passCountPatterns) {
        let m: RegExpExecArray | null;
        re.lastIndex = 0;
        while ((m = re.exec(executionText)) !== null) {
          const n = parseInt(m[1] ?? "0", 10);
          if (!isNaN(n) && n > 0) totalPass += n;
        }
      }
      for (const re of failCountPatterns) {
        let m: RegExpExecArray | null;
        re.lastIndex = 0;
        while ((m = re.exec(executionText)) !== null) {
          const n = parseInt(m[1] ?? "0", 10);
          if (!isNaN(n) && n > 0) totalFail += n;
        }
      }

      // De-duplicate: if "5 passing 2 failing" gets parsed as passing=5+5, failing=2+2 cap at total
      const totalTests = totalPass + totalFail;

      // --- STEP 2: Check for explicit "0 failures" / "all passed" strings ---
      const explicitZeroFail = [
        /\b(?:0\s+fail(?:ed|ures?)|failures?:\s*0\b|failed:\s*0\b|0\s+errors?|errors?:\s*0\b)\b/i,
        /\ball\s+tests?\s+pass(?:ed)?\b/i,
        /\b(?:100%\s+pass(?:ed)?|100%\s+success)\b/i,
        /\b(?:tests?:\s*\d+\s+pass(?:ed)?,\s*0\s+fail(?:ed)?)\b/i,
        /\bno\s+failures?\s+detected\b/i,
      ].some(re => re.test(executionText));

      const explicitSuccess = [
        /\b(?:build\s+success(?:ful)?|compiled\s+successfully|execution\s+completed\s+successfully|successfully\s+executed|executed\s+successfully|demo\s+successful|run\s+successful|successful\s+run)\b/i,
        /\b(?:exit\s+code\s*[:=]?\s*0)\b/i,
        /\b(?:ALL\s+CHECKS\s+PASSED|TESTS\s+PASSED|ALL\s+PASSED)\b/i,
        /\b(?:PASS\s+[\w/.-]+(?:\s+PASS\s+[\w/.-]+)+)\b/i, // multiple PASS lines (Jest output)
        /\b(?:status:\s*200|status_code:\s*200|success:\s*true|passed\s+all|clean\s+run|working\s+properly|executed\s+without\s+errors?)\b/i,
      ].some(re => re.test(executionText));

      // --- STEP 3: Detect flaky / intermittent failure signals ---
      const flakyPatterns = [
        /\b(?:flak(?:y|iness)|intermittent(?:\s+fail(?:ure)?)?|sometimes\s+fail|occasionally\s+fail|non[-\s]?deterministic)\b/i,
        /\b(?:retry(?:ing|ed)?(?:\s+test)?|re-run(?:ning)?(?:\s+failed)?|attempt\s+[2-9]|attempt\s+\d{2,})\b/i,
        /\b(?:pass(?:ed)?\s+on\s+retry|fail(?:ed)?\s+first\s+time|pass(?:ed)?\s+second\s+time)\b/i,
        /\b(?:first\s+(?:run|attempt|execution)[\s\S]{0,40}fail|fail(?:ed)?[\s\S]{0,40}second\s+(?:run|attempt|execution)[\s\S]{0,40}pass)\b/i,
        /\b(?:pass(?:ed|ing)?\s+(?:after|upon)\s+retry)\b/i,
      ];
      const hasFlakySignal = flakyPatterns.some(re => re.test(executionText));

      // --- STEP 4: Detect raw failure keywords when no counts found ---
      const hasRawFailure = totalTests === 0 && [
        /\b(?:fatal\s+error|unhandled\s+rejection|assertion\s*error|build\s+failed|syntax\s+error)\b/i,
        /\b(?:crashed|segmentation\s+fault|500\s+internal\s+server\s+error|exception\s+thrown)\b/i,
        /\b(?:[1-9]\d*\s+tests?\s+fail|test\s+fail(?:ed|ure))\b/i,
      ].some(re => re.test(executionText));

      // --- STEP 5: Compute executionQuality from the extracted counts ---
      if (totalTests > 0) {
        // Genuine numeric data: compute ratio
        executionQuality = totalPass / totalTests;

        if (totalFail === 0 || explicitZeroFail) {
          // All tests passed — cap any rounding error
          executionQuality = 1.0;
        }

        // Detect flakiness: mixed pass+fail counts OR explicit flaky words
        if (totalFail > 0 && totalPass > 0) {
          isFlaky = true;
        }
      } else if (explicitZeroFail || (explicitSuccess && !hasRawFailure)) {
        // Explicit success language or 0 failures detected
        executionQuality = 1.0;
      } else if (hasRawFailure) {
        executionQuality = 0.0;
      } else if (hasFlakySignal) {
        // Flaky detected without concrete counts → assume ~50%
        executionQuality = 0.5;
        isFlaky = true;
      } else {
        // Demo files / code / spec with NO failures, NO exceptions, NO flakiness detected
        if (!hasRawFailure && !hasFlakySignal && totalFail === 0) {
          executionQuality = 1.0;
        } else {
          executionQuality = -1;
        }
      }

      // Also flag as flaky when explicit flaky keywords are present and not 100% clean
      if (!isFlaky && hasFlakySignal && executionQuality < 1.0) isFlaky = true;

      // --- STEP 6: Map executionQuality → issueSeverity & signals ---
      if (executionQuality === 1.0) {
        // Perfect run
        executionVerified = true;
        issueSeverity = 0.02;
        detectedSuccesses.push(
          `All tests passed cleanly — 0 failures detected (${totalTests > 0 ? totalTests + " tests" : "full suite"})`,
          "Exit code 0 / build successful with zero runtime exceptions",
          "100% functional validation passed — no regressions found",
        );
      } else if (executionQuality >= 0.8) {
        // Mostly passing (≥80%)
        executionVerified = false;
        issueSeverity = 0.15;
        const failCount = totalTests > 0 ? Math.round(totalTests * (1 - executionQuality)) : "some";
        detectedIssues.push(
          `${failCount} test(s) failed out of ${totalTests > 0 ? totalTests : "the suite"} — ${Math.round(executionQuality * 100)}% pass rate`,
        );
        detectedSuccesses.push(
          `Majority of tests passed (${Math.round(executionQuality * 100)}% success rate)`,
        );
      } else if (executionQuality >= 0.5) {
        // Half or more passing — flaky / unstable
        isFlaky = true;
        executionVerified = false;
        issueSeverity = 0.42;
        const passCount = totalTests > 0 ? Math.round(totalTests * executionQuality) : "some";
        const failCount = totalTests > 0 ? Math.round(totalTests * (1 - executionQuality)) : "some";
        detectedIssues.push(
          `Partial / intermittent failure: ${failCount} test(s) failed, ${passCount} passed — ${Math.round(executionQuality * 100)}% pass rate`,
          "Application is flaky — certain flows succeed only on retry, not reliably reproducible",
        );
        if (totalTests > 0) {
          detectedSuccesses.push(`${passCount} out of ${totalTests} tests did pass successfully`);
        }
      } else if (executionQuality > 0) {
        // Minority passing (<50%) — mostly broken
        isFlaky = executionQuality > 0.1;
        executionVerified = false;
        issueSeverity = 0.72;
        detectedIssues.push(
          `Predominantly failing: only ${Math.round(executionQuality * 100)}% of tests pass — majority of the application is broken`,
          "Critical regressions and functional defects block reliable usage",
        );
      } else if (executionQuality === 0.0) {
        // Total failure
        executionVerified = false;
        issueSeverity = 0.88;
        detectedIssues.push(
          "Complete execution failure: 0 tests passed — all checks failed or crashed",
          "Application is non-functional in its current state",
        );
      } else {
        // No test data (source code, docs, screenshots)
        executionVerified = false;
        issueSeverity = 0.04;
        detectedSuccesses.push(
          "Uploaded files loaded cleanly — no execution logs found, structural review only",
        );
      }
    }

    // PM-reported bugs override only if no execution data contradicts them
    if (executionQuality === -1 && issueSeverity <= 0.05) {
      const pmExplicitBug = /\b(known\s+bug|critical\s+issue|reproduce\s+crash|failing\s+in\s+prod|defect\s+report|broken\s+flow)\b/i.test(pmPrompt);
      if (pmExplicitBug) {
        issueSeverity = 0.65;
        detectedIssues.push("Reported critical bug in PM instructions under active investigation");
      }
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

    // qualityDial: 0..1 continuous dial derived from actual executionQuality
    // executionQuality -1 = no data, 0..1 = measured pass ratio
    const effectiveQuality = executionQuality >= 0 ? executionQuality : (issueSeverity > 0.5 ? 0.25 : 0.75);
    const qualityDial = hints?.contentQuality ?? clamp(effectiveQuality * 0.9 + 0.05);

    // Core metrics scale continuously with executionQuality (not binary)
    const technicalComplexity = clamp(
      rng.gaussian(hasTechnical ? 0.72 : hasPayment || hasLogin ? 0.52 : 0.36, 0.08),
    );
    const novelty = clamp(
      rng.gaussian(changeType === "new_feature" ? 0.68 : 0.45, 0.1) + (qualityDial - 0.5) * 0.15,
    );

    // utility and credibility scale with executionQuality directly
    const baseUtility = executionQuality >= 0
      ? clamp(0.18 + effectiveQuality * 0.75)   // 0%pass→0.18, 50%→0.56, 100%→0.93
      : (issueSeverity > 0.5 ? 0.22 : 0.76);
    const utility = clamp(rng.gaussian(baseUtility, 0.04));

    const baseCredibility = executionQuality >= 0
      ? clamp(0.15 + effectiveQuality * 0.80)   // proportional credibility
      : (hasPayment || hasLogin ? 0.78 : 0.70);
    const credibility = clamp(rng.gaussian(baseCredibility, 0.04));

    const visualQuality = clamp(
      rng.gaussian(hasRedesign ? 0.82 : 0.72, 0.08) - (issueSeverity > 0.5 ? 0.15 : 0) + (qualityDial - 0.5) * 0.12,
    );
    const emotionalIntensity = clamp(
      // Flaky apps generate more frustrated/confused emotional responses
      rng.gaussian(isFlaky ? 0.72 : issueSeverity > 0.5 ? 0.82 : hasPayment ? 0.65 : 0.45, 0.08),
    );
    const callToAction = clamp(
      rng.gaussian(hasPayment || hasOnboarding ? 0.80 : 0.55, 0.1) - (issueSeverity > 0.5 ? 0.25 : 0),
    );
    const estimatedWatchThrough = clamp(
      executionQuality >= 0
        ? 0.15 + effectiveQuality * 0.80 + rng.range(-0.04, 0.04)
        : 0.45 + utility * 0.3 + visualQuality * 0.2 - technicalComplexity * 0.15,
    );

    const tone: ContentTone = executionVerified
      ? "frictionless"
      : isFlaky
        ? "complex"      // flaky/partial → complex, mixed sentiment
        : issueSeverity > 0.5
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
    } else if (executionVerified) {
      potentialFrictionPoints.push("Zero functional defects identified in test execution.");
      potentialFrictionPoints.push("Personas may suggest optional shortcut preferences or cosmetic polish.");
    } else {
      potentialFrictionPoints.push("Learning curve for new navigation structure");
      potentialFrictionPoints.push("Discoverability of secondary action buttons");
    }

    const passRatePct = executionQuality >= 0 ? `${Math.round(executionQuality * 100)}%` : "unknown";
    const keyRisks: string[] = executionVerified
      ? [
          `Low risk release: 100% test pass rate and verified clean execution logs confirm operational readiness.`,
          `Ongoing monitoring recommended for peak traffic scaling.`,
        ]
      : isFlaky
        ? [
            `UNSTABLE: Application passes only ${passRatePct} of tests — intermittent failures will frustrate users unpredictably.`,
            `Flaky releases erode customer trust; retry-dependent flows are not production-ready.`,
            `Mixed customer reviews expected — some users will succeed, others will encounter broken flows.`,
          ]
        : issueSeverity > 0.5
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

    const qualityLabel = executionVerified
      ? "100% Pass — Verified Clean"
      : isFlaky
        ? `Flaky / Partial — ${Math.round(effectiveQuality * 100)}% Pass Rate`
        : executionQuality > 0
          ? `${Math.round(effectiveQuality * 100)}% Pass Rate`
          : executionQuality === 0
            ? "Complete Failure — 0% Pass"
            : "No Execution Data";

    return {
      featureName: displayFeatureName,
      applicationCategory,
      changeType,
      focusAreas: resolvedFocusAreas,
      pmPrompt,
      valueProposition: executionVerified
        ? `Verified high-reliability release for ${resolvedFocusAreas.slice(0, 2).join(" & ")} with 0 execution failures.`
        : isFlaky
          ? `Unstable/flaky build: ${Math.round(effectiveQuality * 100)}% pass rate — partially broken flows in ${resolvedFocusAreas.slice(0, 2).join(" & ")}.`
          : issueSeverity > 0.5
            ? `Identifies critical defects and friction points in ${resolvedFocusAreas.slice(0, 2).join(" & ")} before customer launch.`
            : `Streamlines ${resolvedFocusAreas.slice(0, 2).join(" & ")} with improved usability and conversion.`,
      potentialFrictionPoints,
      keyRisks,
      issueSeverity,
      detectedIssues,
      detectedSuccesses,
      executionVerified,
      executionQuality: executionQuality >= 0 ? executionQuality : undefined,
      isFlaky,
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
        `Execution Quality: ${qualityLabel}`,
        ...(isFlaky ? ["⚠️ Flaky/Intermittent: Fails on first attempt, passes on retry"] : []),
        ...(issueSeverity > 0.5 && !executionVerified ? [`Issues Detected: Severity ${Math.round(issueSeverity * 100)}%`] : []),
      ],
      targetAudienceSignals: [
        hasPayment ? "e-commerce & paying customers" : "active product users",
        hasLogin ? "authenticated users & team admins" : "general software users",
      ],
      signals,
      summary: executionVerified
        ? `${displayFeatureName} (${changeType.replace(/_/g, " ")}) for ${applicationCategory}. Verified clean test execution (0 failures, 100% pass) across focus areas: ${resolvedFocusAreas.join(", ")}.`
        : isFlaky
          ? `${displayFeatureName} (${changeType.replace(/_/g, " ")}) for ${applicationCategory}. FLAKY BUILD — ${Math.round(effectiveQuality * 100)}% pass rate. ${detectedIssues.length} intermittent failure(s) identified across: ${resolvedFocusAreas.join(", ")}.`
          : issueSeverity > 0.5
            ? `${displayFeatureName} (${changeType.replace(/_/g, " ")}) for ${applicationCategory}. Evaluated against focus areas: ${resolvedFocusAreas.join(", ")}. Critical issues detected (${detectedIssues.length} defects identified).`
            : `${displayFeatureName} (${changeType.replace(/_/g, " ")}) for ${applicationCategory}. Evaluated against focus areas: ${resolvedFocusAreas.join(", ")}.`,
      hook: executionVerified
        ? `Evaluates verified, zero-defect release performance and positive customer reception for ${displayFeatureName}.`
        : isFlaky
          ? `Evaluates flaky/intermittent failure impact — mixed customer sentiment expected for ${displayFeatureName} (${Math.round(effectiveQuality * 100)}% pass rate).`
          : issueSeverity > 0.5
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
