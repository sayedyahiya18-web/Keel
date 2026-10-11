/**
 * Domain model for ProductIQ - PM Feature Intelligence & Customer Review Simulator.
 * Single source of truth shared by the customer persona engine, persistence, API, and UI.
 */

// ---------------------------------------------------------------------------
// Application / Feature input & files
// ---------------------------------------------------------------------------

export type AppFileType =
  | "screenshot"
  | "prd_doc"
  | "spec"
  | "code"
  | "mockup"
  | "config"
  | "complaint_csv"
  | "other";

export interface AppFileAsset {
  id: string;
  fileName: string;
  /** bytes */
  fileSize: number;
  mimeType: string;
  fileType: AppFileType;
  fileUrl: string | null;
  textSnippet?: string | null;
  uploadStatus: "idle" | "uploading" | "ready" | "error";
  uploadError?: string;
  createdAt: string;
}

/** Backward compatibility alias */
export type VideoMimeType = string;
export type VideoAsset = AppFileAsset & {
  duration?: number;
  thumbnailUrl?: string | null;
};

export type FeatureChangeType =
  | "new_feature"
  | "major_update"
  | "ux_redesign"
  | "pricing_checkout"
  | "onboarding"
  | "bug_fix";

// ---------------------------------------------------------------------------
// Feature profile (Phase 2) — produced by FeatureAnalyzer
// ---------------------------------------------------------------------------

export type ContentType =
  | "new_feature"
  | "checkout_payment"
  | "login_auth"
  | "onboarding_flow"
  | "ui_redesign"
  | "pricing_update"
  | "error_handling"
  | "product_demo"
  | "tutorial"
  | "announcement"
  | "thought_leadership"
  | "case_study"
  | "entertainment"
  | "story";

export type ContentTone =
  | "technical"
  | "frictionless"
  | "complex"
  | "intuitive"
  | "transactional"
  | "educational"
  | "promotional"
  | "entertaining"
  | "inspirational";

/**
 * Feature signals — behavioural customer friction and adoption drivers (0..1)
 */
export interface ContentSignalsExtended {
  hookStrength: number; // First impression / discovery clarity
  novelty: number; // How new/innovative the feature is
  visualClarity: number; // UI/UX clarity and cleanliness
  humor: number; // Delight factor
  emotionalIntensity: number; // User excitement / frustration stakes
  surprise: number; // Unexpected UX behavior or delight
  relatability: number; // Problem-solution fit for everyday user
  replayability: number; // Feature retention / repeat usage
  utility: number; // Core practical value to user
  controversy: number; // Friction / user resistance to change
  socialCurrency: number; // Brag-worthiness / team advocacy
  shareability: number; // Organic referral / advocacy likelihood
  commentability: number; // Feedback volume / ticket generation propensity
  saveability: number; // Bookmark / favorite / daily workflow integration
  absurdity: number; // Edge-case friction
  identitySignaling: number; // Brand alignment / status
  visualImmediacy: number; // Instant comprehensibility
  broadAppeal: number; // Usability across non-technical users
}

export interface FocusAreaFeedback {
  area: string;
  sentiment: "positive" | "neutral" | "negative";
  rating: number; // 1-5
  comment: string;
  frictionScore: number; // 0-100
}

export interface GroundedTicket {
  ticket_id: string;
  timestamp?: string;
  quote: string;
  similarity_score: number; // 0..1
  source?: string;
  category?: string;
  customer_segment?: string;
}

export interface HtmlElementTarget {
  tag: string;
  selector: string;
  issue_type: string;
  snippet?: string;
  attributes?: Record<string, string>;
}

export interface ScreenshotEvidence {
  url?: string;
  svg_data?: string;
  caption: string;
  viewport: "mobile" | "desktop";
  highlight_selector: string;
  error_callout?: string;
  status_code?: string;
  timestamp: string;
}

export interface GroundedEvidence {
  grounded_tickets: GroundedTicket[];
  html_element_target?: HtmlElementTarget | null;
  cohort_prevalence?: string;
  confidence_score?: number; // 0..1
  match_percentage?: number; // 0..100
  severity?: string;
  evidence_count?: number;
  screenshot?: ScreenshotEvidence;
}

export interface CustomerReview {
  rating: number; // 1 to 5 stars
  title: string;
  review: string;
  focusAreaFeedback: FocusAreaFeedback[];
  frictionScore: number; // 0-100
  adoptionProbability: number; // 0-100
  netPromoterScore: number; // 0-100
  keyConcerns: string[];
  praisedAspects: string[];
  evidence?: GroundedEvidence;
  screenshot?: ScreenshotEvidence;
}

export interface ContentProfile {
  featureName?: string;
  applicationCategory?: string;
  changeType?: FeatureChangeType;
  focusAreas?: string[];
  pmPrompt?: string;
  contentType: ContentType;
  topics: string[];
  keywords: string[];
  productCategory: string | null;
  audienceSignals: string[];
  targetAudienceSignals: string[];
  technicalComplexity: number; // 0..1
  novelty: number; // 0..1
  utility: number; // 0..1
  emotionalIntensity: number; // 0..1
  credibility: number; // 0..1 (security/trustworthiness)
  visualQuality: number; // 0..1 (UI polish)
  callToAction: number; // 0..1 (conversion driver)
  valueProposition?: string;
  potentialFrictionPoints?: string[];
  keyRisks?: string[];
  issueSeverity?: number; // 0..1 (detected defect/blocker severity)
  detectedIssues?: string[]; // Specific issue/bug descriptions extracted from files/prompt
  detectedSuccesses?: string[]; // Specific successful test/execution indicators extracted from files
  executionVerified?: boolean; // True only when 100% clean run detected (0 failures)
  executionQuality?: number; // 0..1 — ratio of passing tests (0=all fail, 0.5=half pass, 1=all pass)
  isFlaky?: boolean; // True when intermittent/flaky execution detected (some pass, some fail)
  /** Layer 1 behavioural signals */
  signals: ContentSignalsExtended;
  // presentation metadata
  summary: string;
  hook: string; // Key takeaway / Value hook
  tone: ContentTone;
  estimatedWatchThrough: number; // 0..1 (completion / adoption rate)
  analyzedBy: string;
}

export type ContentSignals = ContentProfile;

// ---------------------------------------------------------------------------
// Target Customer Segments & Audience configuration
// ---------------------------------------------------------------------------

export type PersonaDimensionKey =
  | "age"
  | "location"
  | "profession"
  | "interests"
  | "technicalSophistication"
  | "purchasingPower"
  | "socialActivity"
  | "productAffinity"
  | "riskTolerance"
  | "contentPreferences";

export interface AudienceConfig {
  targetDescription: string;
  audienceSize: AudienceSize;
  dimensionWeights: Record<PersonaDimensionKey, number>;
}

export type AudienceSize = 100 | 250 | 500 | 1000 | 5000 | 10000;

// ---------------------------------------------------------------------------
// Simulation configuration
// ---------------------------------------------------------------------------

export interface SimulationConfig {
  seedCount: number;
  rounds: number;
  networkDensity: number; // 0..1
  contentQuality: number; // 0..1 (Feature polish / QA completeness)
  audienceRelevance: number; // 0..1 (Target segment match)
  initialEngagementProbability: number; // 0..1
  shareProbability: number; // 0..1 (Advocacy / referral probability)
  commentProbability: number; // 0..1 (Review / ticket filing probability)
  likeProbability: number; // 0..1 (High rating probability)
  ignoreProbability: number; // 0..1 (Abandonment / pass probability)
  randomSeed: number;
  aiMode: boolean;
  maxAgents: number;
  maxLlmCalls: number;
  contentSignalOverrides?: Partial<ContentSignalsExtended>;
}

export type DecisionSentiment = "positive" | "neutral" | "negative";
export type DecisionSource = "deterministic" | "agent" | "fallback";

export interface AgentRunMeta {
  mode: "deterministic" | "ai";
  provider: string;
  model: string;
  requested: number;
  llmCalls: number;
  fallbacks: number;
  cacheHits: number;
  promptTokens: number;
  completionTokens: number;
  estimatedCostUsd: number;
  startedAt: string;
  finishedAt: string | null;
  note: string | null;
}

// ---------------------------------------------------------------------------
// Customer Persona behaviour & archetypes
// ---------------------------------------------------------------------------

export type PersonaArchetypeKey =
  | "power_user"
  | "first_time_user"
  | "skeptic_customer"
  | "price_sensitive"
  | "busy_executive"
  | "mobile_first"
  | "developer_admin"
  | "churn_risk"
  | "casual_buyer"
  | "enterprise_buyer"
  | "early_adopter"
  // Legacy aliases for backward compatibility
  | "tech_enthusiast"
  | "skeptic"
  | "casual_user"
  | "creator"
  | "influencer"
  | "indie_hacker"
  | "founder"
  | "developer"
  | "marketer"
  | "general_consumer";

export type PersonaAction =
  | "adopt"
  | "praise"
  | "critique"
  | "report_issue"
  | "abandon"
  | "churn"
  | "pass"
  // Legacy aliases
  | "ignore"
  | "watch"
  | "like"
  | "comment"
  | "share"
  | "save"
  | "follow";

export type PersonaState =
  | "neutral"
  | "target"
  | "exposed"
  | "watched"
  | "engaged"
  | "adopted"
  | "praised"
  | "critiqued"
  | "reported_issue"
  | "abandoned"
  | "churned"
  | "passed"
  | "liked"
  | "commented"
  | "shared"
  | "saved"
  | "followed"
  | "ignored"
  | "seed";

export interface BehaviorProfile {
  noveltySeeking: number; // 0..1 (openness to new UI/features)
  loyalty: number; // 0..1 (brand loyalty / churn resistance)
  attentionSpan: number; // 0..1 (patience with complex flows)
}

export interface DecisionFactors {
  audienceFit: number;
  interestMatch: number;
  contentAffinity: number;
  influenceScore: number;
  socialActivity: number;
  skepticism: number; // Security/friction vigilance
  novelty: number;
  contentUtility: number;
  relationshipStrength: number;
  previousExposure: number;
  currentRound: number;
}

export interface PersonaDecision {
  action: PersonaAction;
  rating: number; // 1-5 stars
  customerReview: CustomerReview;
  engagementScore: number; // 0..1
  probability: number; // 0..1
  watchedPct: number; // Flow completion rate (0..1)
  factors: DecisionFactors;
  reason: string; // Summary review text
  decidedBy: DecisionSource;
  sentiment: DecisionSentiment;
  viralityScore: number; // Feature adoption score (0..100)
  predictedShareProbability: number; // Referral / NPS advocacy (0..100)
}

export interface EngagementEvent {
  round: number;
  action: PersonaAction | "exposed" | "seed";
  rating?: number;
  customerReview?: CustomerReview;
  watchedPct: number;
  engagementScore: number;
  probability: number;
  reason: string;
  sourcePersonaId: string | null;
  factors: DecisionFactors | null;
  decidedBy: DecisionSource;
  sentiment: DecisionSentiment;
  viralityScore: number;
  predictedShareProbability: number;
}

export interface Persona {
  id: string;
  name: string;
  age: number;
  location: string;
  profession: string;
  interests: string[];
  archetype: PersonaArchetypeKey;
  behaviorProfile: BehaviorProfile;
  technicalLevel: number; // 0..1
  socialActivity: number; // 0..1
  influenceScore: number; // 0..1
  audienceFit: number; // 0..1
  contentAffinity: number; // 0..1
  skepticism: number; // 0..1
  actionPropensities: Record<PersonaAction, number>;
  networkConnections: string[];
  isTarget: boolean;
  isSeed: boolean;
  currentState: PersonaState;
  exposureCount: number;
  engagementHistory: EngagementEvent[];
}

// ---------------------------------------------------------------------------
// Network & Cohort Structure
// ---------------------------------------------------------------------------

export type ConnectionType = "follows" | "peer" | "community" | "team";

export interface PersonaConnection {
  id: string;
  sourceId: string;
  targetId: string;
  type: ConnectionType;
  strength: number; // 0..1
  activated: boolean;
  activatedRound: number | null;
  createdRound: number | null;
}

export interface NodePosition {
  id: string;
  x: number;
  y: number;
  cluster: number;
}

export interface NetworkGraph {
  nodes: NodePosition[];
  connections: PersonaConnection[];
  clusterCount: number;
}

// ---------------------------------------------------------------------------
// Events, interactions & rounds
// ---------------------------------------------------------------------------

export interface SimulationEvent {
  id: string;
  round: number;
  timestamp: number;
  personaId: string;
  personaName?: string;
  action: PersonaAction | "exposed" | "seed";
  rating?: number;
  customerReview?: CustomerReview;
  sourcePersonaId: string | null;
  targetPersonaIds: string[];
  reason: string;
  probability: number;
  decidedBy: DecisionSource;
  sentiment: DecisionSentiment;
  viralityScore: number;
}

export interface Interaction {
  id: string;
  round: number;
  personaId: string;
  sourcePersonaId: string | null;
  action: PersonaAction;
  rating?: number;
  customerReview?: CustomerReview;
  watchedPct: number;
  engagementScore: number;
  probability: number;
  reason: string;
  decidedBy: DecisionSource;
  sentiment: DecisionSentiment;
  viralityScore: number;
  predictedShareProbability: number;
  createdAt: string;
}

export interface SimulationRound {
  index: number;
  label: string;
  newlyExposed: number;
  engagements: number;
  watches: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  follows: number;
  ignores: number;
  adoptions?: number;
  abandonments?: number;
  issuesReported?: number;
  interactions: Interaction[];
  terminationReason: string | null;
}

// ---------------------------------------------------------------------------
// PM Metrics, Review Insights & Verdict
// ---------------------------------------------------------------------------

export interface FocusAreaMetric {
  area: string;
  reviewCount: number;
  avgRating: number;
  positiveCount: number;
  negativeCount: number;
  frictionIndexPct: number;
  topIssues: string[];
}

export interface SimulationMetric {
  totalReachPct: number;
  reachedCount: number;
  inTargetReached: number;
  outTargetReached: number;
  targetReachPct: number;
  adoptionRatePct: number;
  dropoffRatePct: number;
  avgCustomerRating: number; // 1.0 to 5.0
  csatScorePct: number; // Customer Satisfaction % (4+5 star reviews / total)
  netPromoterScore: number; // -100 to +100 NPS
  frictionIndexPct: number; // 0..100%
  focusAreaMetrics: FocusAreaMetric[];
  /** @deprecated backward compat */
  shareRatePct: number;
  /** @deprecated backward compat */
  engagementRatePct: number;
  sampleShareOfReactorsPct: number;
  sampleActionRatePct: number;
  shareToLikeRatio: number;
  secondaryExposuresPerShare: number;
  cascadeDepth: number;
  peakRound: number;
  seedAmplification: number;
  virality: number;
  actionTotals: Record<PersonaAction, number>;
  reachByRound: number[];
  sentimentBreakdown: { positive: number; neutral: number; negative: number };
  avgAgentViralityScore: number;
  topPositiveThemes: string[];
  topCriticalBlockers: string[];
}

// ---------------------------------------------------------------------------
// Projection & Launch Prediction
// ---------------------------------------------------------------------------

export interface PerExposureRates {
  adopt?: number;
  praise?: number;
  critique?: number;
  reportIssue?: number;
  abandon?: number;
  pass?: number;
  like: number;
  comment: number;
  save: number;
  send: number;
  repost: number;
  follow: number;
  ignore: number;
}

export interface Per10kPrediction {
  adoptions?: number;
  positiveReviews?: number;
  issuesReported?: number;
  dropoffs?: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  reposts: number;
}

export interface RecommendationEstimate {
  score: number; // 0..1
  multiplier: number;
  drivers: { label: string; value: number }[];
}

export interface ReachEstimate {
  p10: number;
  median: number;
  expected: number;
  p90: number;
}

export type ViralityClass = "weak" | "niche" | "breakout" | "viral";

export interface ClassDistribution {
  weak: number;
  niche: number;
  breakout: number;
  viral: number;
}

export interface AudienceTierReach {
  key: string;
  label: string;
  affinity: number;
  reachedFraction: number;
}

export interface ViralityProjection {
  cohortViews: number;
  perExposureRates: PerExposureRates;
  per10k: Per10kPrediction;
  recommendation: RecommendationEstimate;
  projectedViews: ReachEstimate;
  reachMultiple: ReachEstimate;
  organicMultiplier: number;
  algorithmicMultiplier: number;
  crossAudiencePenetration: number;
  expectedCascadeGenerations: number;
  saturationPeriod: number;
  decayHalfLifePeriods: number;
  breakoutProbability: number;
  viralProbability: number;
  classDistribution: ClassDistribution;
  viralityClass: ViralityClass;
  calibratedConfidence: number;
  audienceTiers: AudienceTierReach[];
  assumptions: string[];
  bass: { p: number; q: number; marketPotentialMultiple: number };
}

export type VerdictLabel =
  | "READY TO SHIP"
  | "NEEDS POLISH"
  | "HIGH FRICTION RISK"
  | "BLOCKED - CRITICAL ISSUES"
  | "NICHE HIT"
  | "BROAD REACH"
  | "WEAK SIGNAL"
  | "FAILED TO SPREAD";

export interface Verdict {
  label: VerdictLabel;
  headline: string;
  explanation: string;
  confidence: number;
  drivers: string[];
  csatScore?: number;
  frictionIndex?: number;
  recommendedAction?: "ship" | "iterate_ui" | "fix_payment_auth" | "redesign";
  viralityClass?: ViralityClass;
  classDistribution?: ClassDistribution;
  projectedViews?: ReachEstimate;
}

// ---------------------------------------------------------------------------
// Agents
// ---------------------------------------------------------------------------

export type AgentRole =
  | "researcher"
  | "product-analyst"
  | "ux-researcher"
  | "qa-tester"
  | "customer-advocate"
  | "content-analyst"
  | "audience-analyst"
  | "simulation-agent"
  | "marketing-agent"
  | "report-agent";

export type AgentStatus =
  | "online"
  | "working"
  | "waiting"
  | "blocked"
  | "error"
  | "offline";

export type ToolName =
  | "analyze_feature"
  | "analyze_video"
  | "create_audience"
  | "generate_personas"
  | "run_simulation"
  | "inspect_persona"
  | "compare_simulations"
  | "generate_report"
  | "create_ticket"
  | "update_ticket"
  | "search_knowledge"
  | "send_message";

export type ToolPermission = "safe" | "requires_approval" | "blocked";

export interface Agent {
  id: string;
  name: string;
  avatar: string;
  role: AgentRole;
  description: string;
  status: AgentStatus;
  capabilities: string[];
  model: string;
  systemPrompt: string;
  tools: ToolName[];
  currentTask: string | null;
  createdAt: string;
  lastActiveAt: string;
}

// ---------------------------------------------------------------------------
// PM Tickets / Action Items
// ---------------------------------------------------------------------------

export type TicketStatus =
  | "pending"
  | "draft"
  | "open"
  | "in_progress"
  | "review"
  | "blocked"
  | "done";

export type TicketPriority = "low" | "medium" | "high" | "urgent";

export type TicketType =
  | "bug"
  | "friction_fix"
  | "payment_issue"
  | "auth_issue"
  | "ux_improvement"
  | "analysis"
  | "simulation"
  | "report"
  | "experiment"
  | "research";

export interface Ticket {
  id: string;
  code: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  type: TicketType;
  assigneeAgentId: string | null;
  simulationId: string | null;
  reportId: string | null;
  experimentId: string | null;
  result: string | null;
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Activity feed
// ---------------------------------------------------------------------------

export type ActivityLevel = "system" | "agent" | "approval" | "error";

export interface ActivityEvent {
  id: string;
  ts: string;
  level: ActivityLevel;
  actor: string;
  message: string;
  ticketId: string | null;
  simulationId: string | null;
  agentId: string | null;
  toolName: ToolName | null;
  meta: Record<string, string | number> | null;
}

// ---------------------------------------------------------------------------
// Knowledge / memory
// ---------------------------------------------------------------------------

export type KnowledgeKind =
  | "simulation"
  | "report"
  | "audience"
  | "product"
  | "agent-decision"
  | "success-pattern"
  | "failed-experiment";

export interface KnowledgeItem {
  id: string;
  kind: KnowledgeKind;
  title: string;
  summary: string;
  tags: string[];
  refId: string | null;
  createdAt: string;
  content: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Experiments
// ---------------------------------------------------------------------------

export interface Experiment {
  id: string;
  code: string;
  title: string;
  hypothesis: string;
  changeFromPrevious: string | null;
  parentExperimentId: string | null;
  simulationId: string | null;
  verdictLabel: VerdictLabel | null;
  shareRatePct: number | null;
  targetReachPct: number | null;
  recommendation: string | null;
  status: "planned" | "running" | "analyzed" | "superseded";
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------

export interface ReportSection {
  heading: string;
  body: string;
  bullets?: string[];
}

export interface Report {
  id: string;
  simulationId: string;
  title: string;
  executiveSummary: string;
  sections: ReportSection[];
  risks: string[];
  recommendations: string[];
  suggestedNextExperiment: string;
  generatedBy: string;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Playback
// ---------------------------------------------------------------------------

export type PlaybackSpeed = 0.5 | 1 | 2 | 5;

export interface PlaybackState {
  round: number;
  maxRound: number;
  playing: boolean;
  finished: boolean;
  speed: PlaybackSpeed;
}

export interface SimulationFrame {
  round: number;
  states: Record<string, PersonaState>;
  activeEdgeIds: string[];
  exposedIds: string[];
  eventIds: string[];
  cumulative: { reached: number; engaged: number; shares: number };
}

// ---------------------------------------------------------------------------
// Simulation aggregate
// ---------------------------------------------------------------------------

export type SimulationStatus =
  | "draft"
  | "analyzing"
  | "populating"
  | "networking"
  | "seeding"
  | "running"
  | "complete"
  | "cancelled"
  | "error";

export interface SimulationPhaseState {
  status: SimulationStatus;
  message: string;
  currentRound: number;
  totalRounds: number;
  progress: number;
}

export interface Simulation {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  status: SimulationStatus;
  appFiles?: AppFileAsset[];
  video: VideoAsset | null; // retained for backward compatibility
  focusAreas?: string[];
  pmPrompt?: string;
  contentProfile: ContentProfile | null;
  audience: AudienceConfig;
  config: SimulationConfig;
  personas: Persona[];
  network: NetworkGraph | null;
  seedIds: string[];
  rounds: SimulationRound[];
  events: SimulationEvent[];
  metrics: SimulationMetric | null;
  verdict: Verdict | null;
  projection: ViralityProjection | null;
  agentRun: AgentRunMeta | null;
  phase: SimulationPhaseState;
}

export interface SimulationSummary {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  status: SimulationStatus;
  audienceSize: AudienceSize;
  verdictLabel: VerdictLabel | null;
  totalReachPct: number | null;
  csatScorePct?: number | null;
  avgRating?: number | null;
}
