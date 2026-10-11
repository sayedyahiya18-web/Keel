// ─── WORKER #2: PRD & SPECS — DATA MODEL & INTELLIGENCE STORE ─────────────
// Production-quality data structures representing PRDs, Specs, Requirements,
// User Stories, Acceptance Criteria, Traceability, Gaps, and Change Impact.

export const PRD_KPIS = [
  {
    id: 'kpi-prds',
    value: '12',
    label: 'PRDs Ingested',
    change: '+2 this week',
    changeType: 'positive',
    icon: 'doc'
  },
  {
    id: 'kpi-stories',
    value: '48',
    label: 'User Stories Generated',
    change: '+8 this week',
    changeType: 'positive',
    icon: 'book'
  },
  {
    id: 'kpi-completeness',
    value: '96%',
    label: 'PRD Completeness Avg.',
    progressBar: 96,
    icon: 'check'
  },
  {
    id: 'kpi-gaps',
    value: '6',
    label: 'Gaps Detected',
    change: '> 3 critical',
    changeType: 'critical',
    icon: 'warning'
  },
  {
    id: 'kpi-linked',
    value: '32',
    label: 'Requirements Linked',
    change: '+12 this week',
    changeType: 'positive',
    icon: 'link'
  }
];

export const PRD_DOCUMENTS = [
  {
    id: 'payment-redesign',
    title: 'Payment Redesign PRD',
    version: 'v1.2',
    date: '12 Sep 2026',
    status: 'Analyzed',
    type: 'prd',
    iconColor: '#2563EB',
    bgColor: '#EFF6FF',
    overview: {
      description: 'Redesign the payment experience to improve conversion, reduce drop-offs and support additional payment methods. This initiative focuses on a faster, more secure and mobile-optimized checkout flow.',
      productArea: 'Payments',
      owner: 'Sayed YK',
      ownerAvatar: 'SY',
      targetRelease: 'Q4 2026',
      status: 'In Progress'
    },
    goals: [
      'Increase checkout conversion rate from 62% → 75%',
      'Reduce payment related support tickets by 40%',
      'Support additional payment methods (UPI, Wallets, Cards)',
      'Improve mobile checkout experience'
    ],
    targetUsers: [
      'Existing customers (web + mobile)',
      'New users during signup/first purchase',
      'High value customers'
    ],
    successMetrics: [
      { name: 'Checkout conversion rate', target: '75%', baseline: '62%' },
      { name: 'Time to complete checkout', target: '< 45s', baseline: '92s' },
      { name: 'Payment failure rate', target: '< 1.8%', baseline: '5.2%' },
      { name: 'Support ticket volume', target: '-40%', baseline: '247/wk' }
    ],
    healthScore: {
      score: 92,
      rating: 'Excellent',
      checklist: [
        { label: 'Clear objectives', passed: true },
        { label: 'Defined success metrics', passed: true },
        { label: 'User stories present', passed: true },
        { label: 'Acceptance criteria present', passed: true },
        { label: 'Design linked', passed: true },
        { label: 'Engineering tasks linked', passed: true },
        { label: 'No major gaps found', passed: true }
      ]
    },
    traceability: [
      { type: 'Jira Epics', count: 6, tool: 'jira' },
      { type: 'Jira Stories', count: 18, tool: 'jira' },
      { type: 'Figma Screens', count: 12, tool: 'figma' },
      { type: 'API Specs', count: 4, tool: 'api' },
      { type: 'GitHub PRs', count: 8, tool: 'github' },
      { type: 'Test Cases', count: 10, tool: 'test' }
    ],
    gaps: [
      {
        id: 'gap-1',
        severity: 'Critical',
        title: 'Missing error handling requirements',
        detail: 'Payment failure scenarios not clearly defined for mobile Safari OTP timeout.',
        recommendation: 'Add fallback SMS retry webhook and explicit retry UI requirements.',
        source: 'PostHog / Jira PAY-104'
      },
      {
        id: 'gap-2',
        severity: 'Medium',
        title: 'No design link for refund flow',
        detail: 'Refund screen not linked to Figma v2.3 component library.',
        recommendation: 'Link Figma frame #Payment-Refund-v2 to REQ-008.',
        source: 'Figma Design System'
      },
      {
        id: 'gap-3',
        severity: 'Low',
        title: 'Missing acceptance criteria',
        detail: '2 user stories (US-005, US-007) without AC.',
        recommendation: 'Auto-generate Gherkin Given/When/Then scenarios.',
        source: 'KEEL Requirement Linter'
      }
    ],
    requirements: [
      {
        id: 'REQ-001',
        text: 'Support multi-provider UPI payment gateway with instant deep-linking.',
        type: 'Functional',
        priority: 'P0',
        source: 'Customer Feedback #4218',
        status: 'Approved',
        confidence: '98%',
        linkedArtifacts: ['Figma: Screen #4', 'Linear: PAY-182', 'API: /v2/payments/upi']
      },
      {
        id: 'REQ-002',
        text: 'End-to-end payment transaction latency must resolve in < 1.2 seconds.',
        type: 'Performance',
        priority: 'P0',
        source: 'Amplitude Telemetry',
        status: 'Approved',
        confidence: '95%',
        linkedArtifacts: ['CloudWatch: P99 Metric', 'GitHub: PR #184']
      },
      {
        id: 'REQ-003',
        text: 'PCI-DSS tokenization compliance for saved credit card vaulting.',
        type: 'Security',
        priority: 'P0',
        source: 'Security Audit Q3',
        status: 'Approved',
        confidence: '99%',
        linkedArtifacts: ['API: Vault-Service', 'Jira: SEC-402']
      },
      {
        id: 'REQ-004',
        text: 'Automatic fallback to secondary payment gateway on 504 gateway timeout.',
        type: 'Technical',
        priority: 'P1',
        source: 'Datadog Alert Log',
        status: 'Approved',
        confidence: '92%',
        linkedArtifacts: ['Jira: ONB-108', 'API: Gateway-Failover']
      },
      {
        id: 'REQ-005',
        text: 'One-click wallet checkout integration for Apple Pay and Google Wallet.',
        type: 'UX',
        priority: 'P1',
        source: 'Figma Component Lib',
        status: 'Under Review',
        confidence: '89%',
        linkedArtifacts: ['Figma: Frame #Wallet-Pay', 'Linear: PAY-190']
      },
      {
        id: 'REQ-006',
        text: 'Instant webhook event dispatch for payment.succeeded and payment.failed.',
        type: 'Technical',
        priority: 'P1',
        source: 'Webhook Spec v3',
        status: 'Approved',
        confidence: '96%',
        linkedArtifacts: ['GitHub: payments-service/webhook.ts']
      }
    ],
    userStories: [
      {
        id: 'US-001',
        story: 'As a customer, I want to pay using UPI QR code or app intent so that I do not have to type credit card numbers manually.',
        priority: 'P0',
        reqId: 'REQ-001',
        jiraLink: 'PAY-182',
        status: 'Ready for Dev',
        acceptanceCriteria: [
          'Given customer selects UPI at checkout, When they tap "Pay with App", Then UPI intent opens default UPI application.',
          'Given payment is authorized, When customer returns to browser, Then payment success screen displays within 1.5 seconds.'
        ]
      },
      {
        id: 'US-002',
        story: 'As a returning shopper, I want to use my saved card with 1-click CVV authentication so that checkout takes under 15 seconds.',
        priority: 'P0',
        reqId: 'REQ-003',
        jiraLink: 'PAY-186',
        status: 'In Progress',
        acceptanceCriteria: [
          'Given shopper has saved card tokens, When checkout opens, Then card preview shows last 4 digits and bank logo.',
          'Given valid 3-digit CVV entered, When submit is clicked, Then 3DS authentication modal appears.'
        ]
      },
      {
        id: 'US-003',
        story: 'As a mobile user, I want checkout load times under 1 second so that I never experience checkout abandonment on mobile Safari.',
        priority: 'P1',
        reqId: 'REQ-002',
        jiraLink: 'PAY-194',
        status: 'Ready for Dev',
        acceptanceCriteria: [
          'Given mobile network on 4G, When user navigates to /checkout, Then First Contentful Paint is under 800ms.'
        ]
      }
    ],
    acceptanceCriteriaList: [
      {
        id: 'AC-001',
        title: 'Successful UPI Transaction Flow',
        format: 'Gherkin',
        scenario: 'Given the customer has selected UPI and entered a valid VPA\nWhen the customer submits the payment request\nThen a collect request is sent to the customer\'s PSP app\nAnd the status updates to "Awaiting Confirmation"\nAnd on webhook confirmation, redirects to Order Confirmation page with Order ID.',
        type: 'Happy Path',
        linkedReq: 'REQ-001'
      },
      {
        id: 'AC-002',
        title: 'Payment Gateway Timeout Fallback',
        format: 'Gherkin',
        scenario: 'Given primary gateway times out after 4000ms\nWhen payment request fails with HTTP 504\nThen the payment orchestrator transparently retries via secondary gateway\nAnd user is shown "Securing your transaction..." without error interruption.',
        type: 'Edge Case / Resilience',
        linkedReq: 'REQ-004'
      },
      {
        id: 'AC-003',
        title: 'Invalid Card CVV & Expiry Validation',
        format: 'Given / When / Then',
        scenario: 'Given user enters an expired card month/year\nWhen focus leaves the expiry field\nThen inline error "Card is expired" is displayed immediately\nAnd the submit button remains disabled.',
        type: 'Validation Rule',
        linkedReq: 'REQ-003'
      }
    ],
    designLinks: [
      { name: 'Figma: Payment Gateway Modal v4', url: 'https://figma.com/file/pay-v4', components: 8, status: 'Synced' },
      { name: 'Figma: Mobile Checkout Responsive Specs', url: 'https://figma.com/file/checkout-mob', components: 14, status: 'Synced' },
      { name: 'Figma: Error Handling & Retry States', url: 'https://figma.com/file/pay-errors', components: 6, status: 'Review Needed' }
    ],
    codeLinks: [
      { name: 'payments-service / src/gateways/upi.ts', repo: 'github/payments-service', branch: 'feat/upi-v2', pr: '#182' },
      { name: 'checkout-frontend / components/PaymentDrawer.tsx', repo: 'github/checkout-ui', branch: 'main', pr: '#204' },
      { name: 'contracts / openapi/payments-v2.yaml', repo: 'github/api-contracts', branch: 'v2.1', pr: '#91' }
    ]
  },
  {
    id: 'tech-architecture-spec',
    title: 'Technical Architecture Spec',
    version: 'v1.0',
    date: '10 Sep 2026',
    status: 'Analyzed',
    type: 'spec',
    iconColor: '#7C3AED',
    bgColor: '#F5F3FF',
    overview: {
      description: 'Distributed payment ledger architecture, event-driven settlement queues, and PCI-DSS compliant vaulting topology.',
      productArea: 'Core Architecture',
      owner: 'Elena Rostova',
      ownerAvatar: 'ER',
      targetRelease: 'Q4 2026',
      status: 'Approved'
    },
    goals: [
      'Ensure 99.995% payment pipeline uptime with multi-region failover',
      'Idempotent transaction state machine preventing duplicate billing',
      'Zero plaintext card storage across all application tiers'
    ],
    targetUsers: ['Core Platform Engineering', 'DevOps & SRE', 'Security Compliance'],
    successMetrics: [
      { name: 'Availability SLA', target: '99.995%', baseline: '99.9%' },
      { name: 'P99 Settlement Latency', target: '< 350ms', baseline: '620ms' }
    ],
    healthScore: {
      score: 95,
      rating: 'Excellent',
      checklist: [
        { label: 'Clear objectives', passed: true },
        { label: 'Defined success metrics', passed: true },
        { label: 'User stories present', passed: true },
        { label: 'Acceptance criteria present', passed: true },
        { label: 'Design linked', passed: true },
        { label: 'Engineering tasks linked', passed: true },
        { label: 'No major gaps found', passed: true }
      ]
    },
    traceability: [
      { type: 'Jira Epics', count: 4, tool: 'jira' },
      { type: 'Jira Stories', count: 14, tool: 'jira' },
      { type: 'Figma Screens', count: 4, tool: 'figma' },
      { type: 'API Specs', count: 8, tool: 'api' },
      { type: 'GitHub PRs', count: 12, tool: 'github' },
      { type: 'Test Cases', count: 16, tool: 'test' }
    ],
    gaps: [],
    requirements: [
      {
        id: 'REQ-101',
        text: 'PostgreSQL distributed ledger with optimistic concurrency locking.',
        type: 'Technical',
        priority: 'P0',
        source: 'Architecture Review RFC #12',
        status: 'Approved',
        confidence: '99%',
        linkedArtifacts: ['ArgoCD: prod-cluster', 'GitHub: ledger.sql']
      }
    ],
    userStories: [],
    acceptanceCriteriaList: [],
    designLinks: [],
    codeLinks: []
  },
  {
    id: 'mobile-checkout-prd',
    title: 'Mobile Checkout PRD',
    version: 'v1.0',
    date: '08 Sep 2026',
    status: 'Analyzed',
    type: 'prd',
    iconColor: '#DC2626',
    bgColor: '#FEF2F2',
    overview: {
      description: 'Streamlined mobile-first checkout workflow optimized for mobile Safari and Android Chrome touch devices.',
      productArea: 'Mobile Experience',
      owner: 'Alex Rivera',
      ownerAvatar: 'AR',
      targetRelease: 'Q4 2026',
      status: 'In Progress'
    },
    goals: [
      'Eliminate mobile Safari keyboard freeze during OTP verification',
      'Reduce mobile checkout completion steps from 5 to 2'
    ],
    targetUsers: ['Mobile Shoppers', 'iOS Safari Users', 'Android Chrome Users'],
    successMetrics: [
      { name: 'Mobile conversion rate', target: '68%', baseline: '44%' }
    ],
    healthScore: { score: 88, rating: 'Good', checklist: [] },
    traceability: [],
    gaps: [],
    requirements: [],
    userStories: [],
    acceptanceCriteriaList: [],
    designLinks: [],
    codeLinks: []
  },
  {
    id: 'user-auth-spec',
    title: 'User Authentication Spec',
    version: 'v2.1',
    date: '05 Sep 2026',
    status: 'Analyzed',
    type: 'spec',
    iconColor: '#059669',
    bgColor: '#ECFDF5',
    overview: {
      description: 'OAuth 2.0 / OIDC passkey biometric login and multi-factor authentication specification.',
      productArea: 'Identity & Access',
      owner: 'Priya Sharma',
      ownerAvatar: 'PS',
      targetRelease: 'Q4 2026',
      status: 'Approved'
    },
    goals: ['Implement WebAuthn passkeys for instant biometric checkout login'],
    targetUsers: ['All authenticated users'],
    successMetrics: [{ name: 'Login success rate', target: '99.4%', baseline: '96.1%' }],
    healthScore: { score: 94, rating: 'Excellent', checklist: [] },
    traceability: [],
    gaps: [],
    requirements: [],
    userStories: [],
    acceptanceCriteriaList: [],
    designLinks: [],
    codeLinks: []
  },
  {
    id: 'api-contract-payments',
    title: 'API Contract - Payments',
    version: 'v1.0',
    date: '02 Sep 2026',
    status: 'Analyzed',
    type: 'api',
    iconColor: '#0284C7',
    bgColor: '#F0F9FF',
    overview: {
      description: 'OpenAPI 3.1 schema specification for the unified payments gateway proxy service.',
      productArea: 'API Platform',
      owner: 'Elena Rostova',
      ownerAvatar: 'ER',
      targetRelease: 'Q4 2026',
      status: 'Approved'
    },
    goals: ['Unified JSON API contract supporting Stripe, Adyen, and UPI providers'],
    targetUsers: ['Frontend Engineers', 'Partner Integrators'],
    successMetrics: [{ name: 'API Schema Parity', target: '100%', baseline: '88%' }],
    healthScore: { score: 98, rating: 'Excellent', checklist: [] },
    traceability: [],
    gaps: [],
    requirements: [],
    userStories: [],
    acceptanceCriteriaList: [],
    designLinks: [],
    codeLinks: []
  },
  {
    id: 'onboarding-stories',
    title: 'Onboarding User Stories',
    version: 'v1.0',
    date: '01 Sep 2026',
    status: 'Analyzed',
    type: 'stories',
    iconColor: '#9333EA',
    bgColor: '#FAF5FF',
    overview: {
      description: 'User story breakdown for ONB-102 new user onboarding and welcome tour sequence.',
      productArea: 'Growth & Onboarding',
      owner: 'Liam Vance',
      ownerAvatar: 'LV',
      targetRelease: 'Q3 2026',
      status: 'Completed'
    },
    goals: ['Reduce new user drop-off at step 3'],
    targetUsers: ['First-time signups'],
    successMetrics: [{ name: 'Onboarding completion', target: '85%', baseline: '69%' }],
    healthScore: { score: 90, rating: 'Good', checklist: [] },
    traceability: [],
    gaps: [],
    requirements: [],
    userStories: [],
    acceptanceCriteriaList: [],
    designLinks: [],
    codeLinks: []
  },
  {
    id: 'design-system-guidelines',
    title: 'Design System Guidelines',
    version: 'v1.3',
    date: '28 Aug 2026',
    status: 'Analyzed',
    type: 'design',
    iconColor: '#E11D48',
    bgColor: '#FFF1F2',
    overview: {
      description: 'Figma component tokens, typography scales, accessibility contrasts, and micro-interaction specifications.',
      productArea: 'Design Systems',
      owner: 'Alex Rivera',
      ownerAvatar: 'AR',
      targetRelease: 'Continuous',
      status: 'Approved'
    },
    goals: ['WCAG 2.1 AA accessibility compliance across all form controls'],
    targetUsers: ['Product Designers', 'Frontend Engineers'],
    successMetrics: [{ name: 'Token adherence', target: '100%', baseline: '82%' }],
    healthScore: { score: 96, rating: 'Excellent', checklist: [] },
    traceability: [],
    gaps: [],
    requirements: [],
    userStories: [],
    acceptanceCriteriaList: [],
    designLinks: [],
    codeLinks: []
  },
  {
    id: 'search-feature-prd',
    title: 'Search Feature PRD',
    version: 'v1.0',
    date: '25 Aug 2026',
    status: 'Analyzed',
    type: 'prd',
    iconColor: '#0D9488',
    bgColor: '#F0FDFA',
    overview: {
      description: 'Semantic vector search engine with instant fuzzy autocomplete and multi-entity product filtering.',
      productArea: 'Core Discovery',
      owner: 'Sayed YK',
      ownerAvatar: 'SY',
      targetRelease: 'Q4 2026',
      status: 'In Progress'
    },
    goals: ['Instant typeahead search results under 40ms'],
    targetUsers: ['Power Users', 'Product Managers'],
    successMetrics: [{ name: 'Search click-through', target: '42%', baseline: '28%' }],
    healthScore: { score: 91, rating: 'Good', checklist: [] },
    traceability: [],
    gaps: [],
    requirements: [],
    userStories: [],
    acceptanceCriteriaList: [],
    designLinks: [],
    codeLinks: []
  }
];

export const CHANGE_IMPACT_DATA = {
  changedRequirement: {
    id: 'REQ-001',
    title: 'Support multi-provider UPI payment gateway with instant deep-linking',
    versionDiff: 'Changed timeout from 5000ms → 2500ms; Added mandatory QR intent fallback.'
  },
  severity: 'High',
  affectedCount: 7,
  affectedArtifacts: [
    { type: 'User Story', id: 'US-001', name: 'UPI Intent Checkout Flow', action: 'Update AC timeout criteria' },
    { type: 'Design', id: 'FIGMA-P04', name: 'Payment Screen v4 QR Modal', action: 'Add 2.5s countdown timer badge' },
    { type: 'API Contract', id: 'API-003', name: '/v2/payments/upi endpoint', action: 'Update OpenAPI timeout schema' },
    { type: 'Jira Task', id: 'PAY-182', name: 'Implement UPI provider SDK', action: 'Assign sprint re-estimate' },
    { type: 'Test Case', id: 'TEST-092', name: 'Automated UPI Timeout Spec', action: 'Update Cypress test assertions' },
    { type: 'PR Release', id: 'PR #182', name: 'UPI SDK integration branch', action: 'Re-run integration test suite' }
  ]
};
