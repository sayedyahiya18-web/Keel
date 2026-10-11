// ─── TOOLS (Phase 1: Connected Integrations) ──────────────────────────
export const TOOLS_CONFIG = [
  {
    id: 'jira', name: 'Jira Software', vendor: 'Atlassian',
    category: 'project', categoryName: 'Issue & Sprint Tracking',
    badgeColor: '#0052CC', lightBadge: '#E9F2FF',
    iconSvg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.53 2c0 5.27 4.27 9.54 9.54 9.54v2.93c-6.88 0-12.47-5.59-12.47-12.47H11.53zM8.6 6.94c0 3.65 2.96 6.61 6.61 6.61v2.93a9.54 9.54 0 0 1-9.54-9.54H8.6zm-2.93 4.94c0 2.03 1.65 3.68 3.68 3.68v2.93A6.61 6.61 0 0 1 2.74 11.88h2.93z"/></svg>`,
    shortDesc: 'Sync sprint backlogs, epics, story point velocities, and engineering blockers.',
    defaultScopes: ['Read Issues', 'Manage Sprints', 'Webhook Subscriptions'],
    authType: 'Atlassian Cloud OAuth 2.0',
    defaultDomain: 'company-core.atlassian.net',
    connectedData: { activeSprint: 'Sprint 34 (H2 Foundation)', sprintProgress: 78, openIssues: 24, closedToday: 7, blockers: 1, storyPoints: '142 / 180 SP', recentItem: 'ENG-1042: Real-time event streaming pipeline latency fix' }
  },
  {
    id: 'figma', name: 'Figma', vendor: 'Figma Inc.',
    category: 'design', categoryName: 'Design Systems & Specs',
    badgeColor: '#F24E1E', lightBadge: '#FFF0ED',
    iconSvg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 2a4 4 0 0 0 0 8h4V2H8zm8 0h-4v8h4a4 4 0 0 0 0-8zm-8 8a4 4 0 0 0 0 8h4v-8H8zm8 0h-4v8h4a4 4 0 0 0 0-8zm-8 8a4 4 0 0 0 0 8 4 4 0 0 0 4-4v-4H8z"/></svg>`,
    shortDesc: 'Inspect Figma component specs, live canvas prototypes, and design tokens.',
    defaultScopes: ['Read Files', 'Inspect Components', 'Design System Sync'],
    authType: 'Figma Access Token',
    defaultDomain: 'figma.com/@product-design-system',
    connectedData: { activeFile: 'Global Design System v3.2', syncedComponents: 384, unresolvedComments: 3, version: 'v3.2.14 published 2h ago', recentItem: 'Modal-V2: High-contrast state verified' }
  },
  {
    id: 'cicd', name: 'CI / CD Pipelines', vendor: 'GitHub Actions / Argo',
    category: 'deployment', categoryName: 'Continuous Delivery & Builds',
    badgeColor: '#0F766E', lightBadge: '#F0FDF4',
    iconSvg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14.5v-9l6 4.5-6 4.5z"/></svg>`,
    shortDesc: 'Automated test suites, staging builds, zero-downtime production releases.',
    defaultScopes: ['Workflow Triggers', 'Deployment Status', 'Environment Secrets'],
    authType: 'Deploy Webhook & Runner Token',
    defaultDomain: 'github.com/org/core-services/actions',
    connectedData: { environment: 'Production (us-east-1)', lastDeploy: 'v2.18.4 deployed 12m ago', buildStatus: 'Passing (100%)', activeRunners: 8, rollbackReadiness: 'Verified', recentItem: 'Release #1491: Automated canary 100% traffic' }
  },
  {
    id: 'googleanalytics', name: 'Google Analytics (GA4)', vendor: 'Google LLC',
    category: 'analytics', categoryName: 'Traffic & Acquisition Channels',
    badgeColor: '#D97706', lightBadge: '#FFFBEB',
    iconSvg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-5h2v5zm4 0h-2v-9h2v9zm4 0h-2v-3h2v3z"/></svg>`,
    shortDesc: 'Global user acquisition, real-time website visitors, search traffic attribution.',
    defaultScopes: ['Analytics Data API (Read)', 'Realtime Reporting'],
    authType: 'Google Cloud Service Account',
    defaultDomain: 'analytics.google.com/analytics/web',
    connectedData: { realtimeActive: '942 active on site', topChannel: 'Organic Search (48.2%)', bounceRate: '24.1%', avgSessionDuration: '4m 32s', conversionsToday: 318, recentItem: 'ProductHunt Launch: +1,840 signups' }
  }
];

// ─── FILE UPLOADS (Phase 2: Product Context) ─────────────────────────
export const FILE_CATEGORIES = [
  {
    id: 'prd', name: 'PRDs', icon: '📋', category: 'strategy',
    desc: 'Product Requirement Documents, feature briefs, and scope definitions.',
    sampleFiles: ['PRD-v3.2-SearchRedesign.pdf', 'PRD-Onboarding-Flow-Q4.docx'],
    feedsInto: ['jira'], feedsWorker: 'prd-specs',
    keelNode: 'Requirements Layer'
  },
  {
    id: 'specs', name: 'Product Specifications', icon: '📐', category: 'strategy',
    desc: 'Technical specifications, API contracts, and system architecture docs.',
    sampleFiles: ['API-Spec-v2-Events.yaml', 'Arch-Spec-Microservices.md'],
    feedsInto: ['cicd', 'jira'], feedsWorker: 'prd-specs',
    keelNode: 'Requirements Layer'
  },
  {
    id: 'stories', name: 'User Stories', icon: '👤', category: 'strategy',
    desc: 'Epics, user stories, acceptance criteria and job-to-be-done frameworks.',
    sampleFiles: ['Epic-48-UserOnboarding.csv', 'JTBD-Framework-Core.xlsx'],
    feedsInto: ['jira'], feedsWorker: 'prioritization',
    keelNode: 'Requirements Layer'
  },
  {
    id: 'backlogs', name: 'Backlogs', icon: '📑', category: 'engineering',
    desc: 'Prioritized engineering backlogs, tech debt registers, and sprint queues.',
    sampleFiles: ['Backlog-Q4-Prioritized.csv', 'TechDebt-Register-2026.xlsx'],
    feedsInto: ['jira'], feedsWorker: 'prioritization',
    keelNode: 'Execution Layer'
  },
  {
    id: 'figmafiles', name: 'Figma Design Files', icon: '🎨', category: 'design',
    desc: 'Exported Figma frames, prototypes, and component library snapshots.',
    sampleFiles: ['DesignSystem-v3.2-Export.fig', 'Prototype-Checkout-V2.fig'],
    feedsInto: ['figma'], feedsWorker: 'ux-analysis',
    keelNode: 'Design Layer'
  },
  {
    id: 'uxresearch', name: 'UX Research', icon: '🔬', category: 'design',
    desc: 'User interview transcripts, survey results, persona documents.',
    sampleFiles: ['UserInterview-Batch-12.pdf', 'Persona-PowerUser-v2.pdf'],
    feedsInto: ['figma'], feedsWorker: 'ux-analysis',
    keelNode: 'Design Layer'
  },
  {
    id: 'sessions', name: 'Session Recordings', icon: '🎬', category: 'analytics',
    desc: 'User session replay exports, interaction heatmaps, and click-stream data.',
    sampleFiles: ['SessionExport-Week42.zip', 'ClickStream-Checkout.json'],
    feedsInto: ['googleanalytics'], feedsWorker: 'behaviour-analytics',
    keelNode: 'Behavioral Layer'
  },
  {
    id: 'heatmaps', name: 'Heatmaps', icon: '🔥', category: 'analytics',
    desc: 'Click heatmaps, scroll depth maps, and attention tracking reports.',
    sampleFiles: ['Heatmap-Homepage-Oct.png', 'ScrollDepth-Pricing.svg'],
    feedsInto: ['googleanalytics'], feedsWorker: 'behaviour-analytics',
    keelNode: 'Behavioral Layer'
  },
  {
    id: 'abtests', name: 'A/B Test Results', icon: '⚡', category: 'analytics',
    desc: 'Experiment outcomes, statistical significance reports, variant analysis.',
    sampleFiles: ['AB-Test-CTA-Color-Results.csv', 'Experiment-42-Report.pdf'],
    feedsInto: ['googleanalytics'], feedsWorker: 'behaviour-analytics',
    keelNode: 'Experimentation Layer'
  },
  {
    id: 'prodanalytics', name: 'Product Analytics', icon: '📊', category: 'analytics',
    desc: 'Custom dashboards, funnel exports, retention cohort CSVs.',
    sampleFiles: ['Funnel-Signup-Activation.csv', 'RetentionCohort-Q3.xlsx'],
    feedsInto: ['googleanalytics'], feedsWorker: 'behaviour-analytics',
    keelNode: 'Behavioral Layer'
  },
  {
    id: 'bugqc', name: 'Bug / QC Logs', icon: '🐛', category: 'engineering',
    desc: 'QA test reports, bug triage logs, regression test suites.',
    sampleFiles: ['BugTriage-Sprint34.csv', 'QA-Regression-Suite-v18.json'],
    feedsInto: ['jira', 'cicd'], feedsWorker: 'quality-control',
    keelNode: 'Quality Layer'
  },
  {
    id: 'support', name: 'Support Tickets', icon: '🎫', category: 'support',
    desc: 'Customer support ticket exports, escalation logs, SLA tracking.',
    sampleFiles: ['Zendesk-Export-Oct2026.csv', 'Escalation-Log-P0.xlsx'],
    feedsInto: ['jira'], feedsWorker: 'ai-insights',
    keelNode: 'Voice of Customer Layer'
  },
  {
    id: 'features', name: 'Feature Requests', icon: '💡', category: 'support',
    desc: 'User-submitted feature requests, voting data, roadmap suggestions.',
    sampleFiles: ['FeatureBoard-Export-Q4.csv', 'Canny-Requests-Top50.json'],
    feedsInto: ['jira'], feedsWorker: 'roadmap',
    keelNode: 'Voice of Customer Layer'
  },
  {
    id: 'reviews', name: 'Customer Reviews', icon: '⭐', category: 'support',
    desc: 'App store reviews, G2/Capterra ratings, NPS survey responses.',
    sampleFiles: ['AppStore-Reviews-2026.csv', 'NPS-Survey-Q3.xlsx'],
    feedsInto: ['googleanalytics'], feedsWorker: 'ai-insights',
    keelNode: 'Voice of Customer Layer'
  },
  {
    id: 'telemetry', name: 'Release Telemetry', icon: '📡', category: 'engineering',
    desc: 'Post-release metrics, error rate tracking, performance baselines.',
    sampleFiles: ['Release-v2.18-Telemetry.json', 'ErrorRate-PostDeploy.csv'],
    feedsInto: ['cicd'], feedsWorker: 'deployment-dora',
    keelNode: 'Delivery Layer'
  },
  {
    id: 'cicddata', name: 'CI/CD Data', icon: '🔄', category: 'engineering',
    desc: 'Build logs, deployment manifests, pipeline configuration exports.',
    sampleFiles: ['BuildLog-Pipeline-main.log', 'ArgoCD-Manifest-Prod.yaml'],
    feedsInto: ['cicd'], feedsWorker: 'deployment-dora',
    keelNode: 'Delivery Layer'
  }
];

// ─── 10 WORKERS & ASSIGNED ROLES ─────────────────────────────────────
// As requested:
// 1. PM copilot
// 2. PRD & Specs
// 3. Prioritization
// 4. UX analysis
// 5. Behaviour Analytics
// 6. Quality Control
// 7. Test Generation
// 8. Roadmap
// 9. Deployment and DORA
// 10. AI insights
export const WORKER_ROLES = [
  {
    id: 'pm-copilot',
    index: 1,
    role: 'PM Copilot',
    section: 'Product Management & Orchestration',
    shortSection: 'Product Management',
    name: 'Liam Vance',
    avatarInitials: 'LV',
    color: '#3B82F6',
    deskPosition: { x: -5.0, z: -2.0 },
    facing: Math.PI,
    assignedTools: [],
    assignedFiles: ['prd', 'specs', 'stories', 'backlogs', 'uxresearch', 'support', 'telemetry', 'abtests'],
    summary: '100% file-based autonomous product intelligence brain, synthesizing ingested PRDs, research transcripts, support CSVs, and telemetry logs in real time.',
    assignedTasks: [
      'Ingest and synthesize product documents in real time',
      'Correlate cross-file dependencies and bottlenecks',
      'Mine executive decisions directly from files'
    ]
  },
  {
    id: 'prd-specs',
    index: 2,
    role: 'PRD & Specs',
    section: 'Requirements & Technical Architecture',
    shortSection: 'Requirements',
    name: 'Elena Rostova',
    avatarInitials: 'ER',
    color: '#0284C7',
    deskPosition: { x: -2.5, z: -2.0 },
    facing: Math.PI,
    assignedTools: ['jira'],
    assignedFiles: ['prd', 'specs', 'stories'],
    summary: 'PRD parsing, technical contract verification, and acceptance criteria extraction.',
    assignedTasks: [
      'Parse uploaded PRD documents into structured epics',
      'Verify API contract schema parity',
      'Draft Gherkin acceptance criteria'
    ]
  },
  {
    id: 'prioritization',
    index: 3,
    role: 'Prioritization',
    section: 'Backlog Delivery & Velocity',
    shortSection: 'Backlog & Velocity',
    name: 'Marcus Chen',
    avatarInitials: 'MC',
    color: '#0F766E',
    deskPosition: { x: 0.0, z: -2.0 },
    facing: Math.PI,
    assignedTools: ['jira'],
    assignedFiles: ['backlogs', 'stories'],
    summary: 'RICE framework ranking, engineering velocity balance, and debt triage.',
    assignedTasks: [
      'Calculate automated RICE scores from user signals',
      'Identify sprint velocity over-allocation risks',
      'Triage tech debt tickets vs feature requests'
    ]
  },
  {
    id: 'ux-analysis',
    index: 4,
    role: 'UX Analysis',
    section: 'Design Systems & Usability Research',
    shortSection: 'Design & UX',
    name: 'Priya Sharma',
    avatarInitials: 'PS',
    color: '#EA580C',
    deskPosition: { x: 2.5, z: -2.0 },
    facing: Math.PI,
    assignedTools: ['figma'],
    assignedFiles: ['figmafiles', 'uxresearch', 'heatmaps'],
    summary: 'Design token auditing, usability heuristic evaluation, and interaction friction alerts.',
    assignedTasks: [
      'Audit Figma tokens against production CSS',
      'Analyze user interview sentiment markers',
      'Correlate session drop-offs with design frames'
    ]
  },
  {
    id: 'behaviour-analytics',
    index: 5,
    role: 'Behaviour Analytics',
    section: 'Product Analytics & User Funnels',
    shortSection: 'Product Analytics',
    name: 'Jordan Rivera',
    avatarInitials: 'JR',
    color: '#7C3AED',
    deskPosition: { x: 5.0, z: -2.0 },
    facing: Math.PI,
    assignedTools: ['googleanalytics'],
    assignedFiles: ['sessions', 'heatmaps', 'abtests', 'prodanalytics'],
    summary: 'Funnel drop-off detection, retention cohort tracking, and experiment significance.',
    assignedTasks: [
      'Monitor activation funnel drop-offs',
      'Cluster power-user retention cohorts',
      'Compute Bayesian confidence on active A/B tests'
    ]
  },
  {
    id: 'quality-control',
    index: 6,
    role: 'Quality Control',
    section: 'QA Engineering & Defect Tracking',
    shortSection: 'Quality & Bugs',
    name: 'Devon Kim',
    avatarInitials: 'DK',
    color: '#E11D48',
    deskPosition: { x: -5.0, z: -4.8 },
    facing: Math.PI,
    assignedTools: ['jira', 'cicd'],
    assignedFiles: ['bugqc', 'telemetry'],
    summary: 'Defect severity classification, regression risk profiling, and QC release sign-off.',
    assignedTasks: [
      'Triage customer-reported bugs against Jira epics',
      'Score release build regression risk index',
      'Audit staging environment test logs'
    ]
  },
  {
    id: 'test-generation',
    index: 7,
    role: 'Test Generation',
    section: 'Automated Testing & Coverage Radar',
    shortSection: 'Automated Testing',
    name: 'Chloe Bennett',
    avatarInitials: 'CB',
    color: '#059669',
    deskPosition: { x: -2.5, z: -4.8 },
    facing: Math.PI,
    assignedTools: ['cicd'],
    assignedFiles: ['specs', 'bugqc', 'cicddata'],
    summary: 'Automated test suite synthesis, edge-case generation, and test coverage mapping.',
    assignedTasks: [
      'Synthesize Playwright E2E suites from user stories',
      'Generate edge-case property-based tests',
      'Flag uncovered branches in CI build pipeline'
    ]
  },
  {
    id: 'roadmap',
    index: 8,
    role: 'Roadmap',
    section: 'Strategic Planning & Milestone Roadmaps',
    shortSection: 'Strategic Roadmap',
    name: 'Mateo Silva',
    avatarInitials: 'MS',
    color: '#2563EB',
    deskPosition: { x: 0.0, z: -4.8 },
    facing: Math.PI,
    assignedTools: ['jira'],
    assignedFiles: ['prd', 'features'],
    summary: 'Quarterly milestone roadmapping, OKR alignment, and deliverable forecasting.',
    assignedTasks: [
      'Project epic delivery dates using Monte Carlo velocity',
      'Map Jira roadmap milestones to company OKRs',
      'Identify cross-team release scheduling conflicts'
    ]
  },
  {
    id: 'deployment-dora',
    index: 9,
    role: 'Deployment and DORA',
    section: 'DevOps Engineering & DORA Telemetry',
    shortSection: 'DevOps & DORA',
    name: 'Sam Okonkwo',
    avatarInitials: 'SO',
    color: '#D97706',
    deskPosition: { x: 2.5, z: -4.8 },
    facing: Math.PI,
    assignedTools: ['cicd'],
    assignedFiles: ['telemetry', 'cicddata'],
    summary: 'Continuous delivery tracking, deployment velocity, MTTR, and change failure rates.',
    assignedTasks: [
      'Stream real-time DORA metrics (Deploy Freq, Lead Time, MTTR, CFR)',
      'Automate canary release safety verification',
      'Index production rollout logs and crash telemetry'
    ]
  },
  {
    id: 'ai-insights',
    index: 10,
    role: 'Customer Simulation',
    section: 'Agentic Customer Persona & Virality Simulation',
    shortSection: 'Customer Simulation',
    name: 'Aria Thorne',
    avatarInitials: 'CS',
    color: '#4F46E5',
    deskPosition: { x: 5.0, z: -4.8 },
    facing: Math.PI,
    assignedTools: ['googleanalytics', 'jira', 'figma'],
    assignedFiles: ['reviews', 'support', 'abtests', 'telemetry'],
    summary: 'Autonomous multi-agent customer persona simulations, virality prediction, and product experiment calibration.',
    assignedTasks: [
      'Simulate diverse customer persona behavior on product updates',
      'Model virality curves and network-effect diffusion',
      'Run synthetic user audits on unreleased features'
    ]
  }
];

export const TEAM_MEMBERS = WORKER_ROLES;

// ─── KEEL PIPELINE LAYERS ────────────────────────────────────────────
export const KEEL_PIPELINE = [
  { id: 'ingest', name: 'Data Ingestion', desc: 'Tools + Files normalized into unified schema' },
  { id: 'validate', name: 'Validate & Normalize', desc: 'Schema conformance, deduplication, entity linking' },
  { id: 'knowledge', name: 'Product Knowledge Layer', desc: 'Connected graph: PRD ↔ Story ↔ Design ↔ Code ↔ Release ↔ Analytics' },
  { id: 'intelligence', name: 'AI / ML Processing', desc: 'Anomaly detection, pattern recognition, predictive signals' },
  { id: 'insights', name: 'Insights & Recommendations', desc: 'Actionable alerts, risk flags, opportunity scoring' }
];

// ─── PM PROFILE ──────────────────────────────────────────────────────
export const PM_PROFILE = {
  name: 'Alex Vance',
  role: 'Staff Product Manager',
  workspace: 'Apex Global Platform',
  squad: 'Product Operations & Core Architecture',
  avatarInitials: 'AV',
  location: 'Design & Operations Studio'
};
