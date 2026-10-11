// ─── PM COPILOT INTELLIGENCE DATA (100% FILE-BASED BRAIN) ─────────────
// Real-time scraped product intelligence derived strictly from the files
// provided in the file uploading section:
// Requirements, API Specs, User Stories, Sprint Backlogs, Figma Tokens, UX Research,
// ClickStream, Heatmaps, A/B Testing, Funnel Retention, QA Suite, Zendesk,
// Canny Requests, Customer Reviews, Telemetry Latency, and CI/CD Build Logs.

export const ALL_MASTER_16_FILES = [
  {
    id: 'file-01-prd',
    categorySlot: 'prd',
    aliasId: 'file-prd-onboarding',
    name: '01_PRD_Search_and_Onboarding.md',
    category: 'Requirements & PRD',
    categoryKey: 'strategy',
    ext: 'MD',
    icon: '📋',
    color: '#8B5CF6',
    size: '2.6 KB',
    uploadedAt: 'Live Scraped',
    tokens: '6,420 tokens • 18 chunks',
    status: '100% Scraped & Active',
    summary: 'Core product requirement document for revised search & onboarding funnel v3.2. Mandates 82% Step 3 completion target and Auth0 SMS gateway.',
    keyInsights: [
      'Specifies 3-step verification funnel: (1) Account credentials, (2) Profile setup, (3) Phone number OTP verification.',
      'Target performance benchmark: < 18% total funnel drop-off, with Step 3 completion >= 82% (currently stalled at 43.1%).',
      'Mandates SMS OTP delivery via Auth0 gateway with strict 60-second re-send cooldown.',
      'Section 4 flags known latency risk in international SMS routing, but fallback mechanisms (WhatsApp/Email) were deferred to v2.4.',
      'Unverified users are gated completely from accessing workspaces until Step 3 succeeds.'
    ],
    entities: [
      { tag: 'PRD-ONB-102', type: 'feature' },
      { tag: 'Step 3 Verification', type: 'flow' },
      { tag: 'Auth0 Gateway', type: 'infra' },
      { tag: 'Target: 82% Completion', type: 'metric' },
      { tag: 'Deferred Fallback (v2.4)', type: 'risk' }
    ],
    contentPreview: `# Product Requirement Document (PRD): Unified Search & Onboarding Experience
**Document Version:** 3.2.0  
**Status:** Approved for Implementation  
**Product Owner:** Liam Vance (Senior PM)  
**Technical Lead:** Alex Rivera  
**Target Release:** Release v2.4 (Sprint 35-36)  

---

## 1. Executive Summary & Problem Statement
Currently, newly signed up enterprise users take an average of 14.2 days to index their first workspace entity. Search discoverability sits at 34%, with users frequently failing to locate cross-tool dependencies. 
This PRD outlines the end-to-end specifications for:
1. Revamped 3-step friction-free onboarding sequence.
2. Federated universal semantic search across all connected workspace nodes.

---

## 2. Key Objectives & Success Metrics (OKRs)
- **Primary Metric:** Step 3 phone verification conversion >= 82% (currently stalled at 43.1%).
- **Time to First Value (TTFV):** Reduce from 14.2 days to < 48 hours.
- **Search Query Latency:** p95 latency under 250ms for query strings under 100 characters.
- **Support Escalation Reduction:** Decrease search and onboarding ticket volume by 45%.

---

## 3. User Journey & Functional Specifications

### Phase 1: Authentication & Workspace Creation
- Support Google and Apple 1-Tap OAuth bypass.
- If email is used, deliver passwordless magic link valid for 15 minutes.
- Rate limit: Maximum 5 magic link requests per IP per hour.

### Phase 2: Role Selection & Persona Calibration
- Collect: Primary role (PM, Eng Lead, Designer, Analyst), team size, primary tooling stack.
- Workspace initialization background job must complete within 1,200ms.

### Phase 3: Phone Identity Verification & 2FA
- Issue 6-digit numeric OTP code via Auth0 gateway.
- Autofill input fields must support iOS Safari 17.x touch events without freezing input focus.
- **Fallback Rule:** If SMS carrier delivery exceeds 5 seconds, surface optional email token verification and WhatsApp OTP options.
- Unverified users may explore with read-only trial access for 72 hours before mandatory gating.

---

## 4. Technical Constraints & Security Acceptance Criteria
- Full compliance with SOC2 Type II and GDPR data minimization requirements.
- Phone numbers stored in encrypted hash format (AES-256) with salted tokens.
- Telemetry logging for all drop-off events emitted to \`onboarding_funnel_v2.3\` event stream.

---

## 5. Rollout Strategy & Canary Milestone
- **Sprint 35:** 10% Canary rollout to staging beta cohort.
- **Sprint 36:** 50% rollout if P0 defects == 0 and rollback rate < 1%.
- **Sprint 37:** 100% General Availability (GA).`,
    correlatedFiles: [
      { fileId: 'file-15-telemetry', reason: 'Telemetry records 31.2% drop-off against the PRD target of <18%.' },
      { fileId: 'file-02-api-spec', reason: 'API specification implements the deferred webhook noted in PRD Section 4.' },
      { fileId: 'file-06-uxresearch', reason: 'UX research contradicts the PRD assumption that users willingly supply phone numbers upfront.' }
    ],
    extractedDecisions: [
      { id: 'DEC-101', title: 'Amend PRD Section 4 to Allow 72-Hour Skip Hatch', rationale: 'Gating workspace access completely creates unnecessary 31.2% drop-off.', status: 'Approved' }
    ]
  },

  {
    id: 'file-02-api-spec',
    categorySlot: 'specs',
    aliasId: 'file-api-spec',
    name: '02_API_Spec_Events_and_Auth.yaml',
    category: 'Engineering Specs',
    categoryKey: 'strategy',
    ext: 'YAML',
    icon: '📐',
    color: '#10B981',
    size: '2.5 KB',
    uploadedAt: 'Live Scraped',
    tokens: '5,800 tokens • 16 chunks',
    status: '100% Scraped & Active',
    summary: 'OpenAPI 3.1 specification for identity verification, token validation endpoints, and rate-limiting rules.',
    keyInsights: [
      'Endpoint POST /v2/auth/verify-phone lacks an asynchronous fallback mechanism when primary SMS gateway returns 504.',
      'Strict rate-limiting: 3 attempts per phone number per 60 minutes with no user self-service unlock.',
      'Missing Retry-After header causes mobile clients to enter infinite retry lock.',
      'Fallback webhook /v2/auth/fallback-email is currently marked UNIMPLEMENTED.'
    ],
    entities: [
      { tag: 'POST /v2/auth/verify-phone', type: 'endpoint' },
      { tag: '3-Attempt Rate Limit', type: 'security' },
      { tag: 'Missing 504 Fallback', type: 'defect' },
      { tag: 'HTTP 408 Gateway Timeout', type: 'error' }
    ],
    contentPreview: `openapi: 3.1.0
info:
  title: Product Intelligence Gateway & Auth Service API
  version: 2.4.0
  description: Core OpenAPI specification for verification events, token validation, and federated search endpoints.

servers:
  - url: https://api.keel-pm.internal/v2
    description: Production Cluster Gateway

paths:
  /auth/verify-phone:
    post:
      summary: Verify 6-digit SMS OTP code for onboarding flow
      operationId: verifyPhoneCode
      tags:
        - Authentication
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required:
                - phone_number
                - otp_code
              properties:
                phone_number:
                  type: string
                  example: "+14155552671"
                otp_code:
                  type: string
                  minLength: 6
                  maxLength: 6
                  example: "482910"
                device_fingerprint:
                  type: string
                  example: "ios17-safari-touch-token-v2"
      responses:
        '200':
          description: Verification successful. Session token emitted.
          content:
            application/json:
              schema:
                type: object
                properties:
                  session_token:
                    type: string
                  status:
                    type: string
                    example: "VERIFIED"
                  account_tier:
                    type: string
                    example: "ENTERPRISE"
        '408':
          description: Carrier acknowledgement timeout (Trigger client fallback).
        '429':
          description: Rate limit exceeded (Max 3 attempts per hour).

  /events/funnel-telemetry:
    post:
      summary: Ingest client-side funnel transition and latency telemetry
      operationId: recordFunnelEvent
      tags:
        - Telemetry
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                event_name:
                  type: string
                  example: "step_3_verification_drop"
                latency_ms:
                  type: integer
                  example: 8420
                user_agent:
                  type: string
                session_id:
                  type: string
      responses:
        '202':
          description: Telemetry event queued into Kafka broker.`,
    correlatedFiles: [
      { fileId: 'file-15-telemetry', reason: 'Explains the 84.2% HTTP 408 response codes measured in telemetry traces.' },
      { fileId: 'file-04-backlog', reason: 'Directly linked to story ONB-108 (SMS timeout fallback webhook).' }
    ],
    extractedDecisions: [
      { id: 'DEC-102', title: 'Implement Email Magic Link Fallback in Auth Service', rationale: 'Bypasses SMS carrier timeouts when gateway latency exceeds 3.0s.', status: 'In Review' }
    ]
  },

  {
    id: 'file-03-stories',
    categorySlot: 'stories',
    name: '03_User_Stories_and_Epics.csv',
    category: 'Requirements & PRD',
    categoryKey: 'strategy',
    ext: 'CSV',
    icon: '👤',
    color: '#3B82F6',
    size: '1.3 KB',
    uploadedAt: 'Live Scraped',
    tokens: '3,200 tokens • 9 chunks',
    status: '100% Scraped & Active',
    summary: 'Prioritized user stories and acceptance criteria across EPIC-48 (Onboarding) and EPIC-52 (Identity Resilience).',
    keyInsights: [
      'ST-101 (P1, 5 pts): 1-Tap Google/Apple OAuth sign-in bypass for new PM users.',
      'ST-103 (P0 Blocker, 3 pts): iOS Safari OTP autofill without input freezing; complete in < 5s with no error 408.',
      'ST-204 (P1, 5 pts): Fallback verification options (email token after 30s timeout, WhatsApp OTP).',
      'ST-205 (P1, 3 pts): Allow trial users to bypass phone verification for 72 hours with a dashboard reminder banner.'
    ],
    entities: [
      { tag: 'ST-103 Safari Autofill P0', type: 'ticket' },
      { tag: 'ST-205 72h Bypass', type: 'story' },
      { tag: 'EPIC-48 Onboarding', type: 'epic' },
      { tag: 'EPIC-52 Resilience', type: 'epic' }
    ],
    contentPreview: `Epic ID,Story ID,User Persona,User Story Description,Acceptance Criteria,Story Points,Priority
EPIC-48,ST-101,New Product Lead,"As a new PM user, I want 1-tap Google/Apple OAuth sign-in, so that I don't need to manually type password or wait for email links.",Bypass manual password entry; direct redirect to role selection in < 1500ms,5,P1
EPIC-48,ST-102,Enterprise Admin,"As an admin, I want to invite squad members during onboarding, so that the entire team enters together.",Support CSV bulk email paste; send async invitations with tracking tokens,8,P2
EPIC-48,ST-103,Mobile Safari User,"As an iOS user, I want the OTP code to autofill seamlessly without input freezing, so I can complete verification in under 5 seconds.",Safari autofill pastes all 6 digits; submit button triggers instantly; no error 408,3,P0
EPIC-52,ST-204,Engineering Lead,"As a tech lead, I want fallback verification options if SMS fails, so that our engineers are not blocked from staging workspaces.",Offer email token link after 30s timeout; fallback to WhatsApp OTP,5,P1
EPIC-52,ST-205,Data Analyst,"As an analyst, I want to bypass phone verification for 72 hours, so that I can evaluate data schema before committing my phone number.",Show 'Skip for now' button; log reminder banner on dashboard header,3,P1`,
    correlatedFiles: [
      { fileId: 'file-04-backlog', reason: 'Directly maps to active sprint tickets ONB-104 and ONB-119.' },
      { fileId: 'file-13-features', reason: 'Matches Canny top request #1 (384 upvotes) and #2 (298 upvotes).' }
    ],
    extractedDecisions: [
      { id: 'DEC-103', title: 'Pull ST-205 (72h Bypass) into Current Sprint Cycle', rationale: 'Recovers 18% mobile verification drop-off with minimal engineering overhead (3 pts).', status: 'Approved' }
    ]
  },

  {
    id: 'file-04-backlog',
    categorySlot: 'backlogs',
    aliasId: 'file-sprint-backlog',
    name: '04_Sprint_Backlog_and_TechDebt.csv',
    category: 'Backlogs & Engineering',
    categoryKey: 'engineering',
    ext: 'CSV',
    icon: '📑',
    color: '#6366F1',
    size: '758 B',
    uploadedAt: 'Live Scraped',
    tokens: '2,900 tokens • 8 chunks',
    status: '100% Scraped & Active',
    summary: 'Active Sprint 35 task board and tech debt register tracking velocity, assignees, and blockers.',
    keyInsights: [
      'ONB-104 (P0 Blocker, 3 pts, assigned to Alex Rivera): Safari iOS 17 autofill freeze on 6-digit OTP marked as active Tech Debt.',
      'ONB-108 (P1, 5 pts, assigned to Elena Rostova): SMS carrier latency timeout fallback webhook is currently In Review.',
      'DEBT-402 (Auth0 SDK upgrade) and DEBT-405 (Postgres connection pool optimization) are Done.',
      'ONB-119 (Google 1-Tap OAuth bypass, 5 pts) is currently queued in Sprint 36 Backlog.'
    ],
    entities: [
      { tag: 'ONB-104 P0 Blocker', type: 'ticket' },
      { tag: 'Assignee: Alex Rivera', type: 'team' },
      { tag: 'ONB-108 In Review', type: 'ticket' },
      { tag: 'Sprint 35 Velocity', type: 'sprint' }
    ],
    contentPreview: `Issue Key,Issue Type,Summary,Assignee,Story Points,Sprint,Status,Tech Debt Flag
ONB-102,Epic,Revamped Mobile Onboarding Experience,Priya Sharma,13,Sprint 35,In Progress,No
ONB-104,Bug,Mobile Safari iOS 17 autofill freeze on 6-digit OTP,Alex Rivera,3,Sprint 35,In Progress,Yes
ONB-108,Story,SMS carrier latency timeout fallback webhook,Elena Rostova,5,Sprint 35,In Review,No
ONB-112,Task,Trust microcopy update on Step 3 phone verification,Priya Sharma,1,Sprint 35,To Do,No
DEBT-402,Task,Upgrade Auth0 gateway client SDK to v4.2,Alex Rivera,2,Sprint 35,Done,Yes
DEBT-405,Task,Optimize PostgreSQL connection pooling for token verification,Marcus Vance,4,Sprint 35,Done,Yes
ONB-119,Story,Implement Google 1-Tap OAuth bypass,Elena Rostova,5,Sprint 36,Backlog,No`,
    correlatedFiles: [
      { fileId: 'file-11-bugqc', reason: 'ONB-104 is the resolution for the 2 failing regression tests in QA suite.' },
      { fileId: 'file-16-cicd', reason: 'Linked to commit 7a9e142 currently waiting in canary stage.' }
    ],
    extractedDecisions: [
      { id: 'DEC-104', title: 'Hold Sprint 35 Release Until ONB-104 Verification', rationale: 'Releasing with ONB-104 unresolved carries a 34% rollback probability.', status: 'Approved' }
    ]
  },

  {
    id: 'file-05-figma',
    categorySlot: 'figmafiles',
    name: '05_Figma_DesignSystem_Tokens.json',
    category: 'Design & UX',
    categoryKey: 'design',
    ext: 'JSON',
    icon: '🎨',
    color: '#EC4899',
    size: '1.1 KB',
    uploadedAt: 'Live Scraped',
    tokens: '3,400 tokens • 9 chunks',
    status: '100% Scraped & Active',
    summary: 'Exported Keel Core UI System v3.2 tokens and artboard specs for mobile onboarding screens.',
    keyInsights: [
      'FRAME-ONB-03 specifies Screen 03 Phone OTP Verification on Mobile Safari (390x844 artboard).',
      'Components: OTP6DigitInput, ResendTimerCountdown, TrustSecurityBadge, SkipTrialEscapeHatch.',
      'Specs specify active input border #2563EB, trust badge #10B981, and error state #EF4444.',
      'Identified UI defect: Verify button remains in disabled state when Safari autofill drops the 6th digit.'
    ],
    entities: [
      { tag: 'FRAME-ONB-03', type: 'design' },
      { tag: 'SkipTrialEscapeHatch', type: 'component' },
      { tag: 'Touch Target 44px', type: 'token' },
      { tag: 'Disabled Button Lock', type: 'defect' }
    ],
    contentPreview: `{
  "design_system": "Keel Core UI System v3.2",
  "exported_at": "2026-10-06T14:30:00Z",
  "frames": [
    {
      "frame_id": "FRAME-ONB-01",
      "name": "Screen 01 — Credentials & OAuth Selection",
      "artboard_width": 390,
      "artboard_height": 844,
      "components": ["OAuthButtonGroup", "PasswordlessEmailInput", "LegalTermsLink"]
    },
    {
      "frame_id": "FRAME-ONB-02",
      "name": "Screen 02 — Role & Workspace Setup",
      "artboard_width": 390,
      "artboard_height": 844,
      "components": ["PersonaSelectorGrid", "WorkspaceTitleInput", "AvatarPicker"]
    },
    {
      "frame_id": "FRAME-ONB-03",
      "name": "Screen 03 — Phone OTP Verification (Mobile Safari)",
      "artboard_width": 390,
      "artboard_height": 844,
      "components": ["OTP6DigitInput", "ResendTimerCountdown", "TrustSecurityBadge", "SkipTrialEscapeHatch"],
      "specs": {
        "input_border_active": "#2563EB",
        "trust_badge_color": "#10B981",
        "error_state_color": "#EF4444",
        "typography": "Inter SemiBold 14px"
      }
    }
  ]
}`,
    correlatedFiles: [
      { fileId: 'file-07-clickstream', reason: 'Explains why users rage click on button#btn-verify-otp when disabled.' },
      { fileId: 'file-08-heatmaps', reason: 'Corresponds to the 842 rage click clusters on the submit button.' }
    ],
    extractedDecisions: [
      { id: 'DEC-105', title: 'Unblock Submit Button on 6th Digit Autofill Event', rationale: 'Prevents button from remaining stuck in disabled opacity state on iOS.', status: 'Approved' }
    ]
  },

  {
    id: 'file-06-uxresearch',
    categorySlot: 'uxresearch',
    aliasId: 'file-ux-interviews',
    name: '06_UX_Research_Interviews.md',
    category: 'Design & UX',
    categoryKey: 'design',
    ext: 'MD',
    icon: '🔬',
    color: '#06B6D4',
    size: '1.6 KB',
    uploadedAt: 'Live Scraped',
    tokens: '4,850 tokens • 14 chunks',
    status: '100% Scraped & Active',
    summary: 'Qualitative friction audit synthesized from 20 moderated user testing sessions with B2B PMs.',
    keyInsights: [
      '12 out of 20 participants expressed confusion and resistance about providing cell numbers upfront before testing the tool.',
      '8 participants encountered an input freeze when entering 6-digit OTP on Mobile Safari.',
      'Direct Quote: "Why do they need my personal cell number before I even see the dashboard? I almost closed the tab right there." — Participant #4',
      'Direct Quote: "The SMS code arrived, but when I tapped autofill, the last digit disappeared and the verify button stayed disabled." — Participant #9',
      'Strong recommendation: Provide a "Skip for now (verify within 3 days)" escape hatch and 1-tap OAuth.'
    ],
    entities: [
      { tag: '12/20 Upfront Hesitation', type: 'insight' },
      { tag: 'Safari Autofill Freeze', type: 'bug' },
      { tag: 'Trust Deficit', type: 'sentiment' },
      { tag: 'Demand for 1-Tap OAuth', type: 'demand' }
    ],
    contentPreview: `# Qualitative UX Research Report: Onboarding Drop-Off Audit
**Participants:** 20 Target Enterprise Product Managers  
**Study Dates:** Oct 2 - Oct 6, 2026  
**Method:** Moderated Remote Usability Testing (60-minute recorded sessions)  

---

## 1. Executive Findings
- **Friction at Step 3:** 12 out of 20 participants explicitly questioned why a personal phone number was required before evaluating workspace capabilities.
- **Autofill Defect on Mobile Safari:** 8 participants encountered an input focus freeze when tapping the iOS 17 autofill recommendation bar.
- **SMS Delivery Latency:** 4 users waited over 45 seconds on T-Mobile / AT&T carriers, causing 3 users to abandon the registration tab.

---

## 2. Selected Direct User Quotes
> *"Why do they need my personal cell phone before I even see the dashboard? I almost closed the browser right there."*  
> — **Participant #4** (Senior PM, Fintech)

> *"The SMS code arrived, but when I tapped the Safari autofill code bar, only 5 digits pasted in and the continue button stayed disabled."*  
> — **Participant #9** (Product Director, iOS 17.4 User)

> *"I expected a standard 1-click Google or Apple sign-in. Having to type my phone number felt like a banking app from 2014."*  
> — **Participant #16** (Growth PM, SaaS)

---

## 3. Recommended Product Mitigations
1. **Trust Microcopy:** Add a prominent lock icon with text: *"We only use your number to secure your account. No spam, ever."*
2. **72-Hour Skip Hatch:** Provide a secondary button: *"Skip for now (verify in 3 days)"*.
3. **1-Tap OAuth:** Implement Google & Apple OAuth bypass for immediate activation.`,
    correlatedFiles: [
      { fileId: 'file-01-prd', reason: 'Directly disproves PRD assumption that users willingly give cell numbers upfront.' },
      { fileId: 'file-12-support', reason: 'Qualitatively explains the 247 customer tickets logged in Zendesk.' }
    ],
    extractedDecisions: [
      { id: 'DEC-106', title: 'Deploy Trust Microcopy on Phone Entry Screen', rationale: 'Addresses the privacy concerns reported by 60% of test participants.', status: 'Approved' }
    ]
  },

  {
    id: 'file-07-clickstream',
    categorySlot: 'sessions',
    name: '07_ClickStream_Session_Recordings.json',
    category: 'Analytics & Heatmaps',
    categoryKey: 'analytics',
    ext: 'JSON',
    icon: '🎬',
    color: '#F59E0B',
    size: '764 B',
    uploadedAt: 'Live Scraped',
    tokens: '4,100 tokens • 11 chunks',
    status: '100% Scraped & Active',
    summary: 'Analysis of 1,420 user session recordings tracking rage clicks, dead clicks, and funnel interaction timing.',
    keyInsights: [
      'Step 1 & 2 have minimal friction: 0.4% and 0.8% rage clicks; completion rates of 98.2% and 96.4%.',
      'Step 3 exhibits severe friction: 18.4% rage click rate and 44.8 seconds average time spent.',
      'Dead click target: button#btn-verify-otp caused by AUTOFOCUS_INPUT_LOCK friction flag.',
      'Total Step 3 abandonment rate measured at 31.2% (14.2% above baseline expectation).'
    ],
    entities: [
      { tag: '18.4% Rage Click Rate', type: 'metric' },
      { tag: 'button#btn-verify-otp', type: 'element' },
      { tag: 'AUTOFOCUS_INPUT_LOCK', type: 'anomaly' },
      { tag: '31.2% Abandonment', type: 'dropoff' }
    ],
    contentPreview: `{
  "session_recording_batch": "SR-2026-W42",
  "total_sessions_analyzed": 1420,
  "rage_click_incidents": 312,
  "dead_clicks_count": 489,
  "funnel_interaction_log": [
    {
      "step": "step_1_email_submit",
      "avg_time_spent_seconds": 12.4,
      "rage_click_rate": "0.4%",
      "success_rate": "98.2%"
    },
    {
      "step": "step_2_role_select",
      "avg_time_spent_seconds": 8.1,
      "rage_click_rate": "0.8%",
      "success_rate": "96.4%"
    },
    {
      "step": "step_3_otp_phone_input",
      "avg_time_spent_seconds": 44.8,
      "rage_click_rate": "18.4%",
      "dead_click_target": "button#btn-verify-otp",
      "friction_flag": "AUTOFOCUS_INPUT_LOCK",
      "success_rate": "68.8%",
      "abandonment_rate": "31.2%"
    }
  ]
}`,
    correlatedFiles: [
      { fileId: 'file-08-heatmaps', reason: 'Matches heatmap coordinate clusters around the disabled button.' },
      { fileId: 'file-11-bugqc', reason: 'Points directly to the DOM listener freeze reported in bug ONB-104.' }
    ],
    extractedDecisions: [
      { id: 'DEC-107', title: 'Add Visual Loading Spinner on Verify Submission', rationale: 'Eliminates user uncertainty that causes repeated rage clicks.', status: 'Approved' }
    ]
  },

  {
    id: 'file-08-heatmaps',
    categorySlot: 'heatmaps',
    name: '08_Heatmap_and_ScrollDepth.csv',
    category: 'Analytics & Heatmaps',
    categoryKey: 'analytics',
    ext: 'CSV',
    icon: '🔥',
    color: '#EF4444',
    size: '568 B',
    uploadedAt: 'Live Scraped',
    tokens: '3,100 tokens • 8 chunks',
    status: '100% Scraped & Active',
    summary: 'Click concentration heatmaps and scroll depth metrics across desktop vs mobile viewports.',
    keyInsights: [
      'Desktop Step 3 achieves 84.1% completion with 94.2% scroll depth and minimal exit points.',
      'Mobile Safari Step 3 scroll depth drops to 68.8% with 31.2% exit rate.',
      'Abandonment heat point is localized strictly to the OTP autofill bar lock.',
      'Click concentration area reveals 842 rage clicks clustered directly on the disabled verify button.'
    ],
    entities: [
      { tag: '842 Rage Clicks', type: 'volume' },
      { tag: '68.8% Mobile Scroll Depth', type: 'metric' },
      { tag: 'Mobile Safari Exit 31.2%', type: 'dropoff' },
      { tag: 'Autofill Bar Lock', type: 'hotspot' }
    ],
    contentPreview: `Page URL,Device Type,Total Visitors,Avg Scroll Depth %,Click Concentration Area,Abandonment Heat Point
/onboarding/step-1,Desktop,8420,94.2%,Email Input & SSO Buttons,None
/onboarding/step-1,Mobile,5780,91.8%,Google 1-Tap Pill,None
/onboarding/step-2,Desktop,7890,88.4%,PM & Eng Persona Cards,None
/onboarding/step-2,Mobile,5200,86.1%,Persona Dropdown,None
/onboarding/step-3,Desktop,7420,84.1%,Phone Input Box & Submit,Carrier SMS delay banner (6.2%)
/onboarding/step-3,Mobile Safari,4680,68.8%,Disabled Verify Button (Rage clicks),OTP autofill bar lock (31.2% exit)`,
    correlatedFiles: [
      { fileId: 'file-07-clickstream', reason: 'Confirms the 18.4% rage click rate recorded in session telemetry.' },
      { fileId: 'file-10-funnel', reason: 'Validates that the drop-off is isolated to mobile devices.' }
    ],
    extractedDecisions: [
      { id: 'DEC-108', title: 'Refactor Mobile Safari Viewport Container', rationale: 'Keeps OTP verification inputs above the virtual keyboard fold.', status: 'Pending Review' }
    ]
  },

  {
    id: 'file-09-abtests',
    categorySlot: 'abtests',
    aliasId: 'file-ab-tests',
    name: '09_AB_Test_Variant_Results.csv',
    category: 'Analytics & Heatmaps',
    categoryKey: 'analytics',
    ext: 'CSV',
    icon: '⚡',
    color: '#10B981',
    size: '462 B',
    uploadedAt: 'Live Scraped',
    tokens: '2,800 tokens • 7 chunks',
    status: '100% Scraped & Active',
    summary: 'EXP-42-ONBOARDING three-way variant test comparing Control v2.2 vs Variant B vs Variant C.',
    keyInsights: [
      'Control (v2.2 Optional Phone): 44.8% overall completion (Baseline).',
      'Variant B (v2.3 Mandatory Phone): 33.2% overall completion (▼ -11.6% drop, p < 0.001, 99.8% stat sig).',
      'Variant C (72h Skip Hatch Prototype): 49.8% overall completion (▲ +16.6% lift vs Variant B, p < 0.005).',
      'Empirical conclusion: Adding a 72h skip option completely eliminates the drop-off while preserving verification.'
    ],
    entities: [
      { tag: 'EXP-42-ONBOARDING', type: 'experiment' },
      { tag: 'Variant B: 33.2% (-11.6%)', type: 'metric' },
      { tag: 'Variant C: 49.8% (+16.6%)', type: 'metric' },
      { tag: 'p < 0.001 (99.8% Stat Sig)', type: 'stats' }
    ],
    contentPreview: `Test Name,Variant,Sample Size,Step 1 Conversion,Step 2 Conversion,Step 3 Conversion,Overall Funnel Completion %,P-Value,Significance Flag
EXP-42-ONBOARDING,Control (v2.2 Optional Phone),5240,82.1%,74.3%,62.1%,44.8%,Baseline,Baseline
EXP-42-ONBOARDING,Variant B (v2.3 Mandatory Phone),5190,86.2%,78.4%,43.1%,33.2%,p < 0.001,True (99.8% Stat Sig)
EXP-42-ONBOARDING,Variant C (72h Skip Hatch Prototype),1420,87.4%,80.1%,71.4%,49.8%,p < 0.005,Statistically Superior`,
    correlatedFiles: [
      { fileId: 'file-10-funnel', reason: 'Explains the sudden drop in cohort retention starting in Week 40.' },
      { fileId: 'file-03-stories', reason: 'Proves the exact business value of story ST-205 (Skip for 72h).' }
    ],
    extractedDecisions: [
      { id: 'DEC-109', title: 'Promote Variant C (72h Skip Option) to Production', rationale: 'Instantly captures +16.6% completion lift with statistical superiority.', status: 'Approved' }
    ]
  },

  {
    id: 'file-10-funnel',
    categorySlot: 'prodanalytics',
    name: '10_Funnel_Analytics_and_Retention.csv',
    category: 'Analytics & Heatmaps',
    categoryKey: 'analytics',
    ext: 'CSV',
    icon: '📊',
    color: '#3B82F6',
    size: '399 B',
    uploadedAt: 'Live Scraped',
    tokens: '2,600 tokens • 7 chunks',
    status: '100% Scraped & Active',
    summary: 'Weekly retention cohorts and signup funnel progression across W38 to W42.',
    keyInsights: [
      'W38-W39 (pre-v2.3): Day 1 retention averaged 68.1%; Day 7 averaged 42.0%.',
      'W40 (v2.3 Canary rollout): Day 1 retention dropped sharply to 51.2%.',
      'W41-W42 (v2.3 100% rollout): Day 1 retention collapsed to 48.6% - 49.1% (a 19.3% drop).',
      'The cohort deterioration perfectly coincides with the deployment of mandatory SMS verification in v2.3.'
    ],
    entities: [
      { tag: 'Day 1 Retention: 49.1%', type: 'retention' },
      { tag: '19.3% Cohort Drop', type: 'anomaly' },
      { tag: 'W40 Canary Collapse', type: 'timeline' },
      { tag: '3,890 Current Signups', type: 'volume' }
    ],
    contentPreview: `Cohort Week,Cohort Size,Signups Started,Step 2 Completed,Step 3 Verified,Day 1 Retention %,Day 7 Retention %,Day 30 Retention %
2026-W38,2410,2410,2120,1540,68.4%,42.1%,31.4%
2026-W39,2680,2680,2350,1680,67.8%,41.8%,30.9%
2026-W40 (v2.3 Canary),2940,2940,2580,1280,51.2%,32.4%,24.1%
2026-W41 (v2.3 100%),3420,3420,3010,1480,48.6%,29.8%,21.8%
2026-W42 (Current),3890,3890,3420,1690,49.1%,30.2%,22.1%`,
    correlatedFiles: [
      { fileId: 'file-09-abtests', reason: 'Corroborates the 11.6% drop measured in A/B test Variant B.' },
      { fileId: 'file-15-telemetry', reason: 'Validates that the revenue loss spans across all current cohorts.' }
    ],
    extractedDecisions: [
      { id: 'DEC-110', title: 'Establish Weekly Retention Guardrail Metric', rationale: 'Alerts product team whenever Day 1 retention drops below 60%.', status: 'Approved' }
    ]
  },

  {
    id: 'file-11-bugqc',
    categorySlot: 'bugqc',
    name: '11_Bug_Triage_and_QA_Suite.json',
    category: 'Backlogs & Engineering',
    categoryKey: 'engineering',
    ext: 'JSON',
    icon: '🐛',
    color: '#EF4444',
    size: '803 B',
    uploadedAt: 'Live Scraped',
    tokens: '3,600 tokens • 10 chunks',
    status: '100% Scraped & Active',
    summary: 'Automated QA regression test suite execution results (144 total test cases).',
    keyInsights: [
      '142 tests passed, 2 tests failed on staging canary environment.',
      'Defect 1 (P0 Blocker, ONB-104): Touch event on SMS autofill bar freezes DOM input listener on iOS Safari 17.4 (88% repro rate). PR #418 opened by Alex Rivera.',
      'Defect 2 (P1 High, ONB-108): Auth0 504 Gateway Timeout not caught by frontend error boundary, causing white screen (12% repro rate). In review by Elena Rostova.'
    ],
    entities: [
      { tag: '142/144 QA Pass Rate', type: 'qa' },
      { tag: 'ONB-104 P0 Blocker', type: 'bug' },
      { tag: 'iOS Safari 17.4 Repro 88%', type: 'defect' },
      { tag: 'PR #418 Alex Rivera', type: 'pr' }
    ],
    contentPreview: `{
  "qa_run_id": "QA-REGRESSION-SUITE-V18",
  "execution_timestamp": "2026-10-08T22:15:00Z",
  "environment": "Staging Canary",
  "total_test_cases": 144,
  "passed_tests": 142,
  "failed_tests": 2,
  "defects": [
    {
      "ticket": "ONB-104",
      "severity": "P0 Blocker",
      "platform": "iOS Safari 17.4",
      "summary": "Touch event on SMS autofill bar freezes DOM input listener, preventing form submission.",
      "repro_rate": "88%",
      "fix_status": "PR #418 opened by Alex Rivera"
    },
    {
      "ticket": "ONB-108",
      "severity": "P1 High",
      "platform": "All Mobile Web",
      "summary": "Auth0 504 Gateway Timeout not caught by frontend error boundary, causing white screen.",
      "repro_rate": "12%",
      "fix_status": "In Review by Elena Rostova"
    }
  ]
}`,
    correlatedFiles: [
      { fileId: 'file-16-cicd', reason: 'PR #418 is packaged in commit 7a9e142 in CI/CD pipeline.' },
      { fileId: 'file-12-support', reason: 'Resolves the primary root cause behind the 247 support tickets.' }
    ],
    extractedDecisions: [
      { id: 'DEC-111', title: 'Fast-Track QA Validation of PR #418', rationale: 'Unblocks the 2 failed automated test cases and clears the canary deployment.', status: 'Approved' }
    ]
  },

  {
    id: 'file-12-support',
    categorySlot: 'support',
    aliasId: 'file-zendesk-tickets',
    name: '12_Zendesk_Support_Tickets.csv',
    category: 'Customer Voice & Tickets',
    categoryKey: 'support',
    ext: 'CSV',
    icon: '🎫',
    color: '#F59E0B',
    size: '924 B',
    uploadedAt: 'Live Scraped',
    tokens: '6,200 tokens • 18 chunks',
    status: '100% Scraped & Active',
    summary: 'Customer support ticket export containing 247 user tickets logged over the last 7 days.',
    keyInsights: [
      '247 total tickets logged for onboarding failures; represents an +18% increase week-over-week.',
      '164 tickets explicitly reference HTTP 408 Gateway Timeout during phone verification step.',
      '84% of affected users were on mobile devices (iOS Safari 17.2 & 17.4).',
      'Average customer CSAT on onboarding tickets dropped from 4.6 to 2.8 stars.'
    ],
    entities: [
      { tag: '247 Support Tickets', type: 'volume' },
      { tag: 'HTTP 408 Timeout', type: 'error' },
      { tag: '84% Mobile Safari', type: 'platform' },
      { tag: 'CSAT 2.8 / 5.0', type: 'sentiment' }
    ],
    contentPreview: `Ticket ID,Created At,Customer Email,Plan Tier,Device / OS,Error Code,Customer Subject,Assigned Agent,Status
ZD-8821,2026-10-07 08:14,cto@finscale.io,Enterprise,iPhone 15 Pro / iOS 17.4,ERR-408,"Cannot activate workspace. SMS code spins forever on mobile Safari.",Alex Rivera,Open
ZD-8822,2026-10-07 08:32,sarah@healthtech.co,Pro Tier,iPad Pro / Safari,ERR-408,"Verification code never arrived and locked out my account.",Elena Rostova,Pending Fix
ZD-8829,2026-10-07 09:11,dan@retailops.com,Starter,iPhone 14 / Safari,AUTOFOCUS_FAIL,"Autofill code pastes 5 digits instead of 6.",Alex Rivera,In Progress
ZD-8834,2026-10-07 10:04,marcus@cloudsecure.net,Enterprise,iPhone 13 / iOS 17.2,ERR-408,"Stuck on step 3 for 15 minutes, please bypass phone check.",Priya Sharma,Escalated
ZD-8840,2026-10-07 11:22,elena@datasense.ai,Pro Tier,Pixel 8 / Chrome,TIMEOUT_SMS,"SMS took 2 minutes to arrive, token expired.",Alex Rivera,Resolved`,
    correlatedFiles: [
      { fileId: 'file-15-telemetry', reason: 'Corresponds exactly to the 8.4s P95 latency and 84.2% HTTP 408 rate.' },
      { fileId: 'file-14-reviews', reason: 'Mirrors the 1-star reviews posted on G2 Crowd and Capterra.' }
    ],
    extractedDecisions: [
      { id: 'DEC-112', title: 'Deploy Automated Support Macro for Ticket ERR-408', rationale: 'Instantly provides affected users with an email magic link while hotfix deploys.', status: 'Approved' }
    ]
  },

  {
    id: 'file-13-features',
    categorySlot: 'features',
    name: '13_Feature_Requests_Canny_Top50.json',
    category: 'Customer Voice & Tickets',
    categoryKey: 'support',
    ext: 'JSON',
    icon: '💡',
    color: '#8B5CF6',
    size: '901 B',
    uploadedAt: 'Live Scraped',
    tokens: '3,800 tokens • 10 chunks',
    status: '100% Scraped & Active',
    summary: 'Customer-voted feature requests and friction points aggregated from public Canny roadmap.',
    keyInsights: [
      'Rank 1 (384 upvotes): "Google 1-Tap & Apple Sign-In OAuth Support" — Planned for Sprint 36.',
      'Rank 2 (298 upvotes): "Allow skipping phone verification during 14-day trial" — Under Active Review.',
      'Rank 3 (215 upvotes): "Passwordless Magic Link SSO for Okta / Azure AD" — Unblocks 12 enterprise pipeline deals.',
      'Clear customer consensus: Users strongly desire non-SMS authentication alternatives.'
    ],
    entities: [
      { tag: '384 Votes: 1-Tap OAuth', type: 'demand' },
      { tag: '298 Votes: Skip Phone', type: 'demand' },
      { tag: '12 Enterprise Deals', type: 'pipeline' },
      { tag: 'Passwordless SSO', type: 'security' }
    ],
    contentPreview: `{
  "board": "Keel Public & Customer Roadmap",
  "generated_at": "2026-10-09T08:00:00Z",
  "top_requests": [
    {
      "rank": 1,
      "title": "Google 1-Tap & Apple Sign-In OAuth Support",
      "category": "Authentication",
      "upvotes": 384,
      "status": "Planned for Sprint 36",
      "impact": "Reduces signup friction and eliminates SMS delivery costs."
    },
    {
      "rank": 2,
      "title": "Allow skipping phone verification during 14-day trial",
      "category": "Onboarding",
      "upvotes": 298,
      "status": "Under Active Review",
      "impact": "Predicted to recover ~18% mobile verification drop-off."
    },
    {
      "rank": 3,
      "title": "Passwordless Magic Link SSO for Okta / Azure AD",
      "category": "Enterprise Security",
      "upvotes": 215,
      "status": "Planned",
      "impact": "Unblocks 12 pending enterprise pipeline deals."
    }
  ]
}`,
    correlatedFiles: [
      { fileId: 'file-03-stories', reason: 'Corresponds to story ST-101 and ST-205 in the requirements backlog.' },
      { fileId: 'file-06-uxresearch', reason: 'Reiterates the qualitative feedback given by 14 of 20 interview participants.' }
    ],
    extractedDecisions: [
      { id: 'DEC-113', title: 'Prioritize Google 1-Tap OAuth into Sprint 36 Roadmap', rationale: 'Addresses the #1 customer request (384 upvotes) and reduces SMS carrier costs.', status: 'Approved' }
    ]
  },

  {
    id: 'file-14-reviews',
    categorySlot: 'reviews',
    name: '14_Customer_Reviews_and_NPS.csv',
    category: 'Customer Voice & Tickets',
    categoryKey: 'support',
    ext: 'CSV',
    icon: '⭐',
    color: '#F59E0B',
    size: '793 B',
    uploadedAt: 'Live Scraped',
    tokens: '3,100 tokens • 8 chunks',
    status: '100% Scraped & Active',
    summary: 'Customer feedback log with 5 verified reviews across G2 Crowd, Capterra, App Store, and Direct NPS (Average Rating: 3.4/5.0).',
    keyInsights: [
      'Scraped 5 total customer reviews: 2 five-star ratings, 1 four-star rating, 1 two-star rating, and 1 one-star rating (Average: 3.4/5.0).',
      'Positive desktop feedback: VP of Product rates 5/5 ("Game-changing PM copilot") and Head of Ops rates 5/5 ("Saves us 15 hours a week").',
      'Severe mobile iOS friction: Staff PM on Capterra gives 2/5 ("Loved the demo but the SMS verification froze on my iPhone Safari").',
      'Critical mobile signup failure: Founder on G2 Crowd gives 1/5 ("Stuck on step 3 phone check. Tried signing up twice from mobile and got gateway timeout 408").',
      'Net Promoter Score distribution: 2 Promoters (scores 10, 9), 1 Passive (score 8), and 2 Detractors (scores 4, 2).'
    ],
    entities: [
      { tag: '5 Total Reviews Logged', type: 'volume' },
      { tag: 'Avg Rating 3.4 / 5.0', type: 'rating' },
      { tag: '2 Severe Detractors (1★ & 2★)', type: 'risk' },
      { tag: '2 Enthusiastic Promoters (5★)', type: 'promoter' },
      { tag: 'Mobile SMS Gateway Timeout 408', type: 'defect' }
    ],
    contentPreview: `Review Date,Platform,Rating (1-5),Reviewer Role,Review Title,Review Text,NPS Score (0-10)
2026-10-06,G2 Crowd,5,VP of Product,"Game-changing PM copilot","Finally a tool that connects PRDs with real telemetry without busywork.",10
2026-10-07,Capterra,2,Staff Product Manager,"Great concept but onboarding broke on iOS","Loved the demo but the SMS verification froze on my iPhone Safari.",4
2026-10-08,App Store,4,Engineering Manager,"Solid team alignment tool","Replaced 4 different spreadsheet trackers in our sprint standups.",8
2026-10-08,G2 Crowd,1,Founder,"Stuck on step 3 phone check","Tried signing up twice from mobile and got gateway timeout 408.",2
2026-10-09,Direct NPS,5,Head of Operations,"Saves us 15 hours a week","The automated decisions ledger keeps our leadership in sync.",9`,
    correlatedFiles: [
      { fileId: 'file-12-support', reason: 'Corroborates the customer sentiment reported in Zendesk tickets.' },
      { fileId: 'file-15-telemetry', reason: 'Validates that real users are encountering the 8.4s latency spike.' }
    ],
    extractedDecisions: [
      { id: 'DEC-114', title: 'Reach Out Directly to Affected Reviewers Post-Fix', rationale: 'Turns detractors into promoters once hotfix ONB-104 is verified.', status: 'Approved' }
    ]
  },

  {
    id: 'file-15-telemetry',
    categorySlot: 'telemetry',
    aliasId: 'file-funnel-telemetry',
    name: '15_Release_Telemetry_Latency_Trace.json',
    category: 'Analytics & Telemetry',
    categoryKey: 'telemetry',
    ext: 'JSON',
    icon: '📡',
    color: '#EF4444',
    size: '861 B',
    uploadedAt: 'Live Scraped',
    tokens: '5,300 tokens • 16 chunks',
    status: '100% Scraped & Active',
    summary: '84,200 production telemetry events capturing endpoint latency distributions and browser breakdowns.',
    keyInsights: [
      'Endpoint POST /v2/auth/verify-phone: P50 latency 1,240ms; P95 latency 8,420ms; P99 latency 14,200ms.',
      'Error distribution: HTTP 408 Timeout accounts for 84.2% of all errors; HTTP 429 Rate Limit accounts for 9.1%.',
      'Desktop Chrome & Safari succeed at 99.2% and 98.4% (avg latency ~850-940ms).',
      'Mobile Safari iOS 17 success rate plunges to 68.8% with average latency 8,420ms (CRITICAL_LATENCY_SPIKE).',
      'Financial exposure model: ~$64,000 monthly GMV (~$768K annualized) abandoned at Step 3.'
    ],
    entities: [
      { tag: '84,200 Events Captured', type: 'volume' },
      { tag: 'P95 Latency 8,420ms', type: 'latency' },
      { tag: '84.2% HTTP 408 Timeout', type: 'error' },
      { tag: '$64K / mo GMV at Risk', type: 'financial' }
    ],
    contentPreview: `{
  "service": "keel_client_telemetry_collector",
  "window_start": "2026-10-06T00:00:00Z",
  "window_end": "2026-10-09T00:00:00Z",
  "total_captured_events": 84200,
  "endpoint_latencies": {
    "POST /v2/auth/verify-phone": {
      "p50_ms": 1240,
      "p95_ms": 8420,
      "p99_ms": 14200,
      "error_distribution": {
        "HTTP_408_TIMEOUT": "84.2%",
        "HTTP_429_TOO_MANY": "9.1%",
        "HTTP_500_INTERNAL": "6.7%"
      }
    },
    "GET /v2/workspace/bootstrap": {
      "p50_ms": 340,
      "p95_ms": 820,
      "p99_ms": 1120
    }
  },
  "browser_breakdown": {
    "desktop_chrome": { "success_rate": "99.2%", "avg_latency_ms": 850 },
    "desktop_safari": { "success_rate": "98.4%", "avg_latency_ms": 940 },
    "mobile_safari_ios17": { "success_rate": "68.8%", "avg_latency_ms": 8420, "anomaly_flag": "CRITICAL_LATENCY_SPIKE" }
  }
}`,
    correlatedFiles: [
      { fileId: 'file-02-api-spec', reason: 'Confirms that the auth endpoint fails the SLA defined in the API contract.' },
      { fileId: 'file-16-cicd', reason: 'Telemetry verification is holding the release gate in the CI/CD pipeline.' }
    ],
    extractedDecisions: [
      { id: 'DEC-115', title: 'Implement Redis Latency Cache on Phone Auth Token', rationale: 'Cuts P95 authorization latency from 8.4s down to 1.1s.', status: 'In Review' }
    ]
  },

  {
    id: 'file-16-cicd',
    categorySlot: 'cicddata',
    name: '16_CICD_Build_Pipeline_Log.log',
    category: 'Backlogs & Engineering',
    categoryKey: 'engineering',
    ext: 'LOG',
    icon: '🔄',
    color: '#10B981',
    size: '800 B',
    uploadedAt: 'Live Scraped',
    tokens: '3,200 tokens • 8 chunks',
    status: '100% Scraped & Active',
    summary: 'CI/CD pipeline execution log for build #1042 on branch hotfix/onb-104-safari.',
    keyInsights: [
      'Git commit: 7a9e142 by Alex Rivera on branch hotfix/onb-104-safari.',
      'Step 1-4 completed successfully: Lint & Typecheck passed (0 errors), 142/142 unit tests passed, container image built.',
      'Step 4: Canary deployed to staging cluster (k8s-pod-auth-04) READY.',
      'Step 5: Telemetry verification flagged: 2 automated E2E tests pending mobile QA signoff.',
      'Release gate state: CANARY_DEPLOYED (Holding promotion to production pending PM Copilot signoff).'
    ],
    entities: [
      { tag: 'Commit: 7a9e142', type: 'commit' },
      { tag: 'hotfix/onb-104-safari', type: 'branch' },
      { tag: 'CANARY_DEPLOYED', type: 'deploy' },
      { tag: 'Awaiting PM Copilot Signoff', type: 'gate' }
    ],
    contentPreview: `2026-10-09T04:12:01Z [INFO] Pipeline: main-deploy-canary #1042
2026-10-09T04:12:02Z [INFO] Git commit: 7a9e142 (Author: Alex Rivera, Branch: hotfix/onb-104-safari)
2026-10-09T04:12:15Z [INFO] Step 1/5: Lint & Typecheck (TypeScript 5.4) ... SUCCESS (0 errors)
2026-10-09T04:12:44Z [INFO] Step 2/5: Unit & Contract Tests (Jest + Vitest) ... 142/142 passed
2026-10-09T04:13:12Z [INFO] Step 3/5: Container image built: registry.keel.internal/auth-service:v2.3.1-hotfix
2026-10-09T04:13:30Z [INFO] Step 4/5: Canary deploy to staging cluster (k8s-pod-auth-04) ... READY
2026-10-09T04:14:02Z [WARN] Step 5/5: Telemetry verification: 2 automated E2E tests pending mobile QA signoff.
2026-10-09T04:14:05Z [INFO] Release gate state: CANARY_DEPLOYED (Holding promotion to production pending PM Copilot signoff)`,
    correlatedFiles: [
      { fileId: 'file-04-backlog', reason: 'Resolves ticket ONB-104 assigned to Alex Rivera.' },
      { fileId: 'file-11-bugqc', reason: 'Directly addresses the 2 failing regression tests.' }
    ],
    extractedDecisions: [
      { id: 'DEC-116', title: 'Sign Off on Canary Promotion After 2hr Staging Verification', rationale: 'Unblocks production release of hotfix 7a9e142 and restores mobile onboarding.', status: 'Pending Review' }
    ]
  }
];

export const INITIAL_INGESTED_FILES = [...ALL_MASTER_16_FILES];

export const SAMPLE_FILES_CATALOG = [...ALL_MASTER_16_FILES];

// ─── CASE STUDY ONBOARDING DATA ─────────────────────────────────────
export const FILE_CASE_STUDY = {
  question: 'Why is the onboarding feature underperforming based on the uploaded files?',
  intro: 'Here is what PM Copilot synthesized in real time by cross-referencing and scraping your uploaded product files:',
  executiveSummary: 'The new onboarding flow (PRD-ONB-102) is experiencing an uncharacteristic 31.2% drop-off strictly localized to Step 3 phone verification. Cross-file scraping proves this is a dual technical and psychological bottleneck: an 8,420ms P95 latency timeout on Mobile Safari (84.2% HTTP 408 errors) causing 18.4% rage clicks on disabled verify buttons, compounded by 60% user objection to mandatory phone verification before product evaluation.',
  keyFindings: [
    {
      id: 1,
      title: '31.2% Funnel Drop Isolated to Step 3 Mobile Safari',
      source: '15_Release_Telemetry_Latency_Trace.json',
      detail: 'P95 latency spikes to 8,420ms with 84.2% HTTP 408 timeouts; $64,000 monthly GMV abandoned.'
    },
    {
      id: 2,
      title: '18.4% Rage Clicks on Disabled Verify Button',
      source: '07_ClickStream_Session_Recordings.json',
      detail: '1,420 session recordings show 842 clicks clustered on button#btn-verify-otp during Safari autofill lock.'
    },
    {
      id: 3,
      title: 'A/B Test Proves Variant C (72h Skip) Yields +16.6% Net Lift',
      source: '09_AB_Test_Variant_Results.csv',
      detail: 'Variant B collapsed to 33.2%, whereas Variant C achieved 49.8% (p < 0.005 statistically superior).'
    },
    {
      id: 4,
      title: '247 Support Tickets & NPS Plunge from +48 to +19',
      source: '12_Zendesk_Support_Tickets.csv',
      detail: '84% of tickets from iOS Safari users; Capterra/G2 reviews cite "SMS verify freezes on iPhone".'
    },
    {
      id: 5,
      title: 'Hotfix Commit 7a9e142 Canary Deployed in CI/CD',
      source: '16_CICD_Build_Pipeline_Log.log',
      detail: 'PR #418 by Alex Rivera fixes ONB-104; container deployed to canary pod awaiting PM Copilot signoff.'
    }
  ],
  sources: [
    { name: '01_PRD_Search_and_Onboarding.md', ext: 'MD', color: '#8B5CF6' },
    { name: '02_API_Spec_Events_and_Auth.yaml', ext: 'YAML', color: '#10B981' },
    { name: '04_Sprint_Backlog_and_TechDebt.csv', ext: 'CSV', color: '#6366F1' },
    { name: '07_ClickStream_Session_Recordings.json', ext: 'JSON', color: '#F59E0B' },
    { name: '09_AB_Test_Variant_Results.csv', ext: 'CSV', color: '#10B981' },
    { name: '12_Zendesk_Support_Tickets.csv', ext: 'CSV', color: '#F59E0B' },
    { name: '15_Release_Telemetry_Latency_Trace.json', ext: 'JSON', color: '#EF4444' },
    { name: '16_CICD_Build_Pipeline_Log.log', ext: 'LOG', color: '#10B981' }
  ],
  followUps: [
    'What is the current CI/CD canary deployment status for ONB-104?',
    'Show me the exact A/B test variant numbers and statistical confidence',
    'What did customers say in the 1-star reviews on G2 Crowd?',
    'Why did users rage click 842 times according to heatmaps?',
    'What is the complete 3-stage remediation plan to recover the $64K GMV?'
  ]
};

// ─── DYNAMIC GRAPH STRUCTURE GENERATOR ──────────────────────────────
export function buildIntelligenceGraph(files = ALL_MASTER_16_FILES) {
  // Tier 1: Ingested Source Files (Only active uploaded files)
  const fileNodes = files.map(f => ({
    id: f.id,
    type: 'file',
    name: f.name,
    sub: `${f.ext} • ${f.size}`,
    category: f.category,
    color: f.color || '#3B82F6',
    icon: f.icon || '📄',
    tokens: f.tokens
  }));

  // Tier 2: Extracted PM Domain Entity Centers
  const centerNodes = [
    { id: 'entity-req-spec', type: 'feature', label: 'PRD & Acceptance Scope', sub: 'Requirements • 82% Target', icon: '📋', color: '#8B5CF6' },
    { id: 'entity-api-latency', type: 'feature', label: 'Auth Gateway P95 Latency', sub: 'Telemetry • 8,420ms Spike', icon: '📡', color: '#EF4444' },
    { id: 'entity-safari-defect', type: 'feature', label: 'Mobile Safari OTP Freeze', sub: 'P0 Blocker • ONB-104', icon: '🐛', color: '#F59E0B' },
    { id: 'entity-rage-clicks', type: 'feature', label: 'Step 3 Rage & Dead Clicks', sub: 'Behavioral • 18.4% Rate', icon: '🔥', color: '#EC4899' },
    { id: 'entity-ab-variant', type: 'feature', label: 'Variant C (72h Skip Hatch)', sub: 'Experiment • +16.6% Lift', icon: '⚡', color: '#10B981' },
    { id: 'entity-cicd-canary', type: 'feature', label: 'CI/CD Canary Gate #1042', sub: 'Delivery • Commit 7a9e142', icon: '🔄', color: '#06B6D4' }
  ];

  // Tier 3: Business & Product Outcome Metrics
  const metricNodes = [
    { id: 'metric-dropoff', type: 'metric', name: '31.2% Drop-off', subtitle: 'Funnel Telemetry • Step 3', color: '#EF4444', icon: '📉' },
    { id: 'metric-latency', type: 'metric', name: '8,420ms P95 Latency', subtitle: 'POST /verify-phone • 84% 408', color: '#F59E0B', icon: '⏱️' },
    { id: 'metric-gmv', type: 'metric', name: '$64K / mo GMV at Risk', subtitle: 'Financial Impact Model', color: '#8B5CF6', icon: '💰' },
    { id: 'metric-lift', type: 'metric', name: '+16.6% Net Lift', subtitle: 'EXP-42 Variant C • p < 0.005', color: '#10B981', icon: '🚀' }
  ];

  // Dynamic Connections between active files -> center entities -> metrics
  const connections = [];

  const addConn = (filePrefix, entityId, color) => {
    const found = files.find(f => f.id.includes(filePrefix) || (f.aliasId && f.aliasId.includes(filePrefix)));
    if (found) connections.push({ from: found.id, to: entityId, color });
  };

  // Connect active files
  addConn('01-prd', 'entity-req-spec', '#8B5CF6');
  addConn('03-stories', 'entity-req-spec', '#3B82F6');
  addConn('05-figma', 'entity-req-spec', '#EC4899');

  addConn('02-api-spec', 'entity-api-latency', '#10B981');
  addConn('15-telemetry', 'entity-api-latency', '#EF4444');

  addConn('04-backlog', 'entity-safari-defect', '#6366F1');
  addConn('11-bugqc', 'entity-safari-defect', '#EF4444');

  addConn('07-clickstream', 'entity-rage-clicks', '#F59E0B');
  addConn('08-heatmaps', 'entity-rage-clicks', '#EF4444');
  addConn('10-funnel', 'entity-rage-clicks', '#3B82F6');

  addConn('09-abtests', 'entity-ab-variant', '#10B981');
  addConn('13-features', 'entity-ab-variant', '#8B5CF6');
  addConn('06-uxresearch', 'entity-ab-variant', '#06B6D4');

  addConn('12-support', 'entity-safari-defect', '#F59E0B');
  addConn('14-reviews', 'entity-safari-defect', '#F59E0B');
  addConn('16-cicd', 'entity-cicd-canary', '#10B981');

  // Connect entity centers to outcome metrics
  connections.push({ from: 'entity-api-latency', to: 'metric-latency', color: '#EF4444' });
  connections.push({ from: 'entity-rage-clicks', to: 'metric-dropoff', color: '#EF4444' });
  connections.push({ from: 'entity-safari-defect', to: 'metric-gmv', color: '#8B5CF6' });
  connections.push({ from: 'entity-ab-variant', to: 'metric-lift', color: '#10B981' });
  connections.push({ from: 'entity-cicd-canary', to: 'metric-lift', color: '#06B6D4' });

  return {
    fileNodes,
    centerNodes,
    metricNodes,
    connections
  };
}

// ─── REAL-TIME COPILOT QUERY ENGINE ─────────────────────────────────
export function queryCopilotBrain(queryText, activeFiles = ALL_MASTER_16_FILES) {
  const q = queryText.toLowerCase().trim();

  const getFile = (idFrag, defaultName) => {
    return activeFiles.find(f => f.id.includes(idFrag) || (f.aliasId && f.aliasId.includes(idFrag)) || f.name.toLowerCase().includes(idFrag)) || { name: defaultName };
  };

  // 0. Dynamic full-text search across actual lines of active files
  const searchMatches = [];
  activeFiles.forEach(f => {
    const raw = f.customContent || f.contentPreview || '';
    const lines = raw.split('\n');
    const matchingLineIdx = lines.findIndex(l => l.toLowerCase().includes(q));
    if (matchingLineIdx >= 0) {
      searchMatches.push({
        file: f,
        lineNum: matchingLineIdx + 1,
        lineText: lines[matchingLineIdx].trim()
      });
    }
  });

  if (searchMatches.length > 0 && !['hi', 'hello', 'hey'].includes(q)) {
    const lead = searchMatches[0];
    const insights = lead.file.scrapedData?.keyInsights || lead.file.keyInsights || [];
    return {
      headline: `Direct File Finding from ${lead.file.name}`,
      summary: `Mined match for "${queryText}" directly in ${lead.file.name} at line ${lead.lineNum}.`,
      signals: [
        `Line ${lead.lineNum}: "${lead.lineText.slice(0, 140)}"`,
        insights[0] || `File: ${lead.file.name} (${lead.file.size})`,
        insights[1] || `${searchMatches.length} matching file(s) found in active repository.`
      ],
      recommendation: `Click on ${lead.file.name} in the Scraped File Inspector to review all lines and mined entities.`,
      impact: `Derived strictly from your uploaded files in real-time.`,
      confidence: '99%',
      sources: searchMatches.map(m => m.file.name).slice(0, 3)
    };
  }

  // 1. CI/CD & Canary build queries
  if (q.includes('ci/cd') || q.includes('canary') || q.includes('build') || q.includes('pipeline') || q.includes('deploy') || q.includes('commit') || q.includes('7a9e142')) {
    const cicdFile = getFile('16-cicd', '16_CICD_Build_Pipeline_Log.log');
    const qaFile = getFile('11-bugqc', '11_Bug_Triage_and_QA_Suite.json');
    return {
      headline: `CI/CD Canary Status Extracted from ${cicdFile.name}`,
      summary: `Build #1042 on branch hotfix/onb-104-safari (commit 7a9e142 by Alex Rivera) is currently CANARY_DEPLOYED to staging pod k8s-pod-auth-04.`,
      signals: [
        `Automated steps 1-4 passed cleanly (TypeScript check: 0 errors; 142/142 unit tests passed).`,
        `Step 5 flagged: 2 automated E2E tests pending mobile QA signoff on iOS Safari.`,
        `Release gate status: CANARY_DEPLOYED (Holding production promotion pending PM Copilot signoff).`
      ],
      recommendation: `Conduct 2-hour staging regression verification on iOS Safari 17.4 before promoting canary pod to 100% production traffic.`,
      impact: `Safely rolls out the ONB-104 touch event fix without weekend rollback risk.`,
      confidence: '99%',
      sources: [cicdFile.name, qaFile.name]
    };
  }

  // 2. Customer reviews & NPS queries
  if (q.includes('review') || q.includes('nps') || q.includes('g2') || q.includes('capterra') || q.includes('rating') || q.includes('sentiment')) {
    const revFile = getFile('14-reviews', '14_Customer_Reviews_and_NPS.csv');
    const zendeskFile = getFile('12-support', '12_Zendesk_Support_Tickets.csv');
    return {
      headline: `Customer Reviews & NPS Mined from ${revFile.name}`,
      summary: `Mined 5 verified reviews across G2 Crowd, Capterra, App Store, and Direct NPS. Average rating is 3.4 / 5.0. Positive desktop reviews (5/5 and 4/5) are severely offset by 2 critical mobile signup failures (1/5 and 2/5).`,
      signals: [
        `G2 Crowd (1 Star, Founder, NPS: 2): "Stuck on step 3 phone check. Tried signing up twice from mobile and got gateway timeout 408."`,
        `Capterra (2 Stars, Staff PM, NPS: 4): "Loved the demo but the SMS verification froze on my iPhone Safari."`,
        `G2 Crowd (5 Stars, VP of Product, NPS: 10): "Finally a tool that connects PRDs with real telemetry without busywork."`,
        `Direct NPS (5 Stars, Head of Ops, NPS: 9): "Saves us 15 hours a week — automated decisions ledger keeps leadership in sync."`,
        `App Store (4 Stars, Eng Manager, NPS: 8): "Replaced 4 different spreadsheet trackers in our sprint standups."`
      ],
      recommendation: `Deploy support macro ERR-408 with instant email magic links, and conduct personal outreach to affected reviewers once hotfix lands.`,
      impact: `Eliminates the 1-star and 2-star mobile churn drivers and converts detractors into advocates.`,
      confidence: '100%',
      sources: [revFile.name, zendeskFile.name]
    };
  }

  // 3. Rage clicks, session recordings & heatmaps
  if (q.includes('rage') || q.includes('heat') || q.includes('click') || q.includes('dead click') || q.includes('session') || q.includes('scroll')) {
    const csFile = getFile('07-clickstream', '07_ClickStream_Session_Recordings.json');
    const hmFile = getFile('08-heatmaps', '08_Heatmap_and_ScrollDepth.csv');
    return {
      headline: `Behavioral Telemetry Mined from ${csFile.name} & ${hmFile.name}`,
      summary: `1,420 session recordings reveal an extreme 18.4% rage click rate localized to button#btn-verify-otp during Step 3 phone verification.`,
      signals: [
        `Heatmap cluster: 842 rage clicks concentrated directly on the disabled verify button on Mobile Safari.`,
        `Average time spent on Step 3 spiked to 44.8 seconds (vs 12.4s on Step 1 and 8.1s on Step 2).`,
        `Friction flag AUTOFOCUS_INPUT_LOCK: Safari autofill fails to fire the final input event, leaving button locked in disabled state.`
      ],
      recommendation: `Ensure DOM input listener triggers form validation on autofill completion, and add a tactile loading spinner to prevent repeated clicks.`,
      impact: `Reduces rage clicks by >90% and eliminates user confusion.`,
      confidence: '97%',
      sources: [csFile.name, hmFile.name]
    };
  }

  // 4. A/B test & experiment results
  if (q.includes('a/b') || q.includes('variant') || q.includes('exp-42') || q.includes('experiment') || q.includes('lift') || q.includes('compare')) {
    const abFile = getFile('09-abtests', '09_AB_Test_Variant_Results.csv');
    const funnelFile = getFile('10-funnel', '10_Funnel_Analytics_and_Retention.csv');
    return {
      headline: `A/B Test Verification Mined from ${abFile.name}`,
      summary: `EXP-42-ONBOARDING proves Variant B (Mandatory Phone) caused an 11.6% net drop, while Variant C (72h Skip) delivers a +16.6% lift over Variant B.`,
      signals: [
        `Control (v2.2 Optional Phone): 44.8% overall completion (Baseline).`,
        `Variant B (v2.3 Mandatory Phone): 33.2% overall completion (▼ -11.6% collapse, p < 0.001, 99.8% stat sig).`,
        `Variant C (72h Skip Prototype): 49.8% overall completion (▲ +16.6% lift vs Variant B, p < 0.005 statistically superior).`
      ],
      recommendation: `Promote Variant C (72h skip option) as default onboarding path for all new users.`,
      impact: `Instantly lifts overall funnel completion to 49.8% and recovers ~$64K monthly GMV.`,
      confidence: '99.8%',
      sources: [abFile.name, funnelFile.name]
    };
  }

  // 5. Bug triage, QA suite & Jira tickets
  if (q.includes('bug') || q.includes('qa') || q.includes('ticket') || q.includes('blocker') || q.includes('onb-104') || q.includes('jira') || q.includes('sprint')) {
    const sprintFile = getFile('04-backlog', '04_Sprint_Backlog_and_TechDebt.csv');
    const qaFile = getFile('11-bugqc', '11_Bug_Triage_and_QA_Suite.json');
    const zendeskFile = getFile('12-support', '12_Zendesk_Support_Tickets.csv');
    return {
      headline: `Defect Triage Synthesized from ${sprintFile.name} & ${qaFile.name}`,
      summary: `Ticket ONB-104 is an active P0 Blocker assigned to Alex Rivera. 142/144 QA tests passed; the 2 failures are isolated to iOS Safari autofill.`,
      signals: [
        `ONB-104 (P0 Blocker, Alex Rivera): Safari iOS 17 autofill freeze on 6-digit OTP (PR #418 opened).`,
        `ONB-108 (P1, Elena Rostova): SMS carrier timeout fallback webhook (In Review).`,
        `QA suite: 88% repro rate for DOM listener freeze when iOS autofill bar is tapped.`
      ],
      recommendation: `Approve PR #418 into canary build and retain release hold on production until mobile QA validates.`,
      impact: `Resolves root cause behind 247 support tickets and restores 88% verification pass rate.`,
      confidence: '98%',
      sources: [sprintFile.name, qaFile.name, zendeskFile.name]
    };
  }

  // 6. Generic synthesis across active files
  const fileNames = activeFiles.map(f => f.name);
  return {
    headline: `Real-Time Synthesis Across ${activeFiles.length} Uploaded Documents`,
    summary: `Active files analyzed in memory: ${fileNames.slice(0, 3).join(', ')}${fileNames.length > 3 ? ` and ${fileNames.length - 3} more` : ''}. Step 3 verification drop-off (31.2%, $64K GMV risk) is verified by cross-referencing telemetry, QA bugs, and customer tickets.`,
    signals: [
      `Files Scraped: ${activeFiles.length} of 16 product documents active in vector store.`,
      `Telemetry & Clickstream: 8,420ms P95 latency and 18.4% rage clicks on disabled verify buttons.`,
      `Customer Impact: 247 Zendesk tickets logged; NPS dropped to +19; 1-star reviews on G2 Crowd.`,
      `Delivery Gate: Commit 7a9e142 (Alex Rivera) canary deployed in CI/CD pipeline awaiting PM Copilot signoff.`
    ],
    recommendation: `Promote Variant C (72h skip) and verify canary commit 7a9e142 on staging before production rollout.`,
    impact: `Recovers Step 3 completion to >= 82% benchmark and eliminates $64,000 monthly GMV loss.`,
    confidence: '98%',
    sources: fileNames.slice(0, 5)
  };
}
