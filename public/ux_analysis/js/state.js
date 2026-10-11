/**
 * KEEL UX Analyst - Central Reactive State Store
 * Exactly matches the reference image datasets across all 9 screens.
 * Supports live uploading, search, filtering, and tab navigation.
 */

export const state = {
  activeTab: 'overview', // 'overview' | 'upload' | 'findings' | 'personas' | 'journeys' | 'visual' | 'accessibility' | 'segments' | 'recommendations'
  timeframe: '30d',      // '7d' | '30d' | '3m' | '6m' | '1y'
  severityFilter: 'All', // 'All' | 'High' | 'Medium' | 'Low'
  categoryFilter: 'All',
  searchQuery: '',
  dateRangeText: 'Sep 10, 2026 - Oct 10, 2026',

  // Active Ingested Source
  figmaSource: {
    active: true,
    fileName: 'Payment Flow & Checkout System v4',
    fileUrl: 'https://figma.com/design/checkout-v4/Payment-Flow',
    fileKey: 'checkout-v4',
    scrapedAt: 'Just now (Live verified)',
    frames: [
      { id: 'FR-01', name: '01 - Mobile Splash & Onboarding', type: 'FRAME', pageName: 'High-Fidelity Screens', width: 393, height: 852 },
      { id: 'FR-02', name: '02 - Product Catalog & Search Filter', type: 'FRAME', pageName: 'High-Fidelity Screens', width: 393, height: 852 },
      { id: 'FR-03', name: '03 - Cart Drawer & Checkout Sheet', type: 'FRAME', pageName: 'High-Fidelity Screens', width: 393, height: 852 },
      { id: 'FR-04', name: '04 - 3D-Secure Authorization Flow', type: 'FRAME', pageName: 'High-Fidelity Screens', width: 393, height: 852 },
      { id: 'FR-05', name: '05 - Order Confirmation & Receipt', type: 'FRAME', pageName: 'High-Fidelity Screens', width: 393, height: 852 },
      { id: 'FR-06', name: '06 - Settings & User Profile', type: 'FRAME', pageName: 'High-Fidelity Screens', width: 393, height: 852 }
    ],
    components: [
      { id: 'CP-01', name: 'Button / Primary / Brand', description: 'Main CTA action button (48px target)', frame: '04 - 3D-Secure Authorization Flow' },
      { id: 'CP-02', name: 'Button / Secondary / Ghost', description: 'Secondary dismiss button', frame: '03 - Cart Drawer & Checkout Sheet' },
      { id: 'CP-03', name: 'Input / Text / Default & Error', description: 'Form input field with inline validation', frame: '04 - 3D-Secure Authorization Flow' },
      { id: 'CP-04', name: 'Modal / Payment Sheet / Variant 2', description: 'Checkout payment sheet overlay', frame: '03 - Cart Drawer & Checkout Sheet' },
      { id: 'CP-05', name: 'Badge / Status / Success', description: 'Verified checkout status indicators', frame: '05 - Order Confirmation & Receipt' }
    ],
    tokens: [
      { name: 'Primary / Brand Accent (#F24E1E)', styleType: 'FILL', value: '#F24E1E' },
      { name: 'Surface / Background Dark (#0F172A)', styleType: 'FILL', value: '#0F172A' },
      { name: 'Typography / Heading H1 (Outfit Bold 32px)', styleType: 'TEXT', value: 'Outfit Bold 32px' },
      { name: 'Typography / Body Text (Inter 14px Regular)', styleType: 'TEXT', value: 'Inter 14px Regular' },
      { name: 'Elevation / Modal Shadow (0 12px 32px rgba(0,0,0,0.4))', styleType: 'EFFECT', value: '0 12px 32px rgba(0,0,0,0.4)' }
    ],
    comments: [
      { user: 'Elena Rostova', message: 'Verified padding on mobile Safari — adheres to 16px base grid.', created_at: 'Today, 11:20 AM' },
      { user: 'Liam Vance', message: 'Design sign-off on payment modal v2 approved. Ready for handoff.', created_at: 'Today, 10:45 AM' }
    ]
  },

  // 1. Overview Screen
  overview: {
    filesAnalysed: 12,
    filesTrend: '↑ 33%',
    userFeedback: 2480,
    feedbackTrend: '↑ 12%',
    healthScore: 78,
    healthTrend: '↑ 5%',
    usabilityIssuesCount: 16,
    issuesTrend: '↓ 2%',
    issueCategories: [
      { label: 'Onboarding', percentage: 31, count: 5, color: '#38bdf8' },
      { label: 'Navigation', percentage: 25, count: 4, color: '#818cf8' },
      { label: 'Visual Design', percentage: 19, count: 3, color: '#2563eb' },
      { label: 'Content', percentage: 13, count: 2, color: '#f59e0b' },
      { label: 'Performance', percentage: 6, count: 1, color: '#f43f5e' },
      { label: 'Accessibility', percentage: 6, count: 1, color: '#10b981' }
    ],
    topIssues: [
      { id: 'O-01', rank: 1, title: 'Confusing navigation structure', severity: 'High', users: 6, sessions: '1.8k', trend: 'high' },
      { id: 'O-02', rank: 2, title: 'Complex onboarding flow', severity: 'High', users: 5, sessions: '1.5k', isAi: true, trend: 'high' },
      { id: 'O-03', rank: 3, title: 'Low contrast text in dark mode', severity: 'Medium', users: 4, sessions: '1.2k', trend: 'medium' },
      { id: 'O-04', rank: 4, title: 'Missing error messages', severity: 'Medium', users: 3, sessions: '980', trend: 'medium' },
      { id: 'O-05', rank: 5, title: 'CTA button not prominent', severity: 'Low', users: 2, sessions: '612', trend: 'low' }
    ],
    keyOpportunities: [
      { id: 'K-01', rank: 1, analysis: 'Simplify onboarding flow', impact: 'High', effort: 'Low', priority: 'High', trend: 'up' },
      { id: 'K-02', rank: 2, analysis: 'Improve navigation experience', impact: 'High', effort: 'Medium', priority: 'High', trend: 'up' },
      { id: 'K-03', rank: 3, analysis: 'Enhance mobile experience', impact: 'Medium', effort: 'Medium', priority: 'Medium', trend: 'medium' },
      { id: 'K-04', rank: 4, analysis: 'Address accessibility issues', impact: 'High', effort: 'High', priority: 'Medium', trend: 'medium' },
      { id: 'K-05', rank: 5, analysis: 'Redesign key CTA buttons', impact: 'Low', effort: 'Low', priority: 'Low', trend: 'low' }
    ]
  },

  // 2. Upload & Sources Screen
  upload: {
    activeSubTab: 'upload', // 'upload' | 'connected' | 'recent' | 'processing'
    recentFiles: [
      { id: 'UF-1', name: 'user_research_interviews.pdf', type: 'PDF', size: '12.4 MB', uploadedBy: 'Sayed', status: 'Completed', processed: '2 min ago' },
      { id: 'UF-2', name: 'usability_test_results.xlsx', type: 'XLSX', size: '8.1 MB', uploadedBy: 'Sayed', status: 'Completed', processed: '5 min ago' },
      { id: 'UF-3', name: 'session_recordings.zip', type: 'ZIP', size: '560 MB', uploadedBy: 'Sayed', status: 'Processing', progress: 56, processed: '18 min ago' },
      { id: 'UF-4', name: 'survey_responses.csv', type: 'CSV', size: '2.3 MB', uploadedBy: 'Sayed', status: 'Completed', processed: '1 hour ago' },
      { id: 'UF-5', name: 'product_feedback.json', type: 'JSON', size: '1.1 MB', uploadedBy: 'Sayed', status: 'Completed', processed: '24 min ago' }
    ],
    integrations: [
      { name: 'Figma', icon: 'figma', status: 'Connect' },
      { name: 'Google Analytics', icon: 'ga', status: 'Connect' },
      { name: 'Mixpanel', icon: 'mixpanel', status: 'Connected' },
      { name: 'Amplitude', icon: 'amplitude', status: 'Connect' },
      { name: 'Hotjar', icon: 'hotjar', status: 'Connect' },
      { name: 'CSV / Excel', icon: 'csv', status: 'Upload' }
    ]
  },

  // 3. UX Findings Screen
  findings: {
    activeCategory: 'All',
    categories: [
      { id: 'All', name: 'All Findings', count: 42 },
      { id: 'Navigation', name: 'Navigation', count: 8 },
      { id: 'Onboarding', name: 'Onboarding', count: 7 },
      { id: 'Visual Design', name: 'Visual Design', count: 6 },
      { id: 'Content', name: 'Content', count: 5 },
      { id: 'Performance', name: 'Performance', count: 5 },
      { id: 'Accessibility', name: 'Accessibility', count: 4 },
      { id: 'Feature Request', name: 'Feature Requests', count: 4 },
      { id: 'Bugs & Errors', name: 'Bugs & Errors', count: 3 }
    ],
    items: [
      { id: 'F-01', title: 'Confusing navigation structure', category: 'Navigation', severity: 'High', users: 8, trend: 'high' },
      { id: 'F-02', title: 'Complex onboarding flow', category: 'Onboarding', severity: 'High', users: 7, trend: 'high' },
      { id: 'F-03', title: 'Low contrast text in dark mode', category: 'Visual Design', severity: 'Medium', users: 4, trend: 'medium' },
      { id: 'F-04', title: 'Missing error messages', category: 'Content', severity: 'Medium', users: 3, trend: 'medium' },
      { id: 'F-05', title: 'CTA button not prominent', category: 'Visual Design', severity: 'Low', users: 2, trend: 'low' },
      { id: 'F-06', title: 'Slow loading on mobile', category: 'Performance', severity: 'High', users: 5, trend: 'high' },
      { id: 'F-07', title: 'Unclear pricing information', category: 'Content', severity: 'Medium', users: 4, trend: 'medium' },
      { id: 'F-08', title: 'Search results not relevant', category: 'Navigation', severity: 'Medium', users: 3, trend: 'medium' },
      { id: 'F-09', title: 'Add dark mode option', category: 'Feature Request', severity: 'Low', users: 2, trend: 'low' },
      { id: 'F-10', title: 'Improve mobile layout', category: 'Visual Design', severity: 'Medium', users: 4, trend: 'medium' }
    ]
  },

  // 4. User Personas Screen
  personas: {
    activePersonaId: 'P-1',
    list: [
      { id: 'P-1', name: 'Student Explorer', share: '32% of users', pct: 32 },
      { id: 'P-2', name: 'Working Professional', share: '24% of users', pct: 24 },
      { id: 'P-3', name: 'Freelance Creator', share: '18% of users', pct: 18 },
      { id: 'P-4', name: 'Team Manager', share: '14% of users', pct: 14 },
      { id: 'P-5', name: 'First-time User', share: '12% of users', pct: 12 }
    ],
    details: {
      'P-1': {
        name: 'Student Explorer',
        shareText: '32% of total users',
        quote: '"I want to quickly find what I need without getting confused."',
        tags: ['Age: 18-24', 'Student', 'Tech Savvy', 'Mobile First'],
        goals: [
          'Quickly find information',
          'Use on mobile devices',
          'Learn key features fast'
        ],
        painPoints: [
          'Confusing navigation',
          'Too much information',
          'Hard to find specific content'
        ],
        behaviours: [
          'Active 3-5 days/week',
          'Sessions: 8.2 per month',
          'Avg. session: 4m 12s',
          'Prefers video content'
        ],
        activeSubTab: 'behaviour',
        featuresUsed: [
          { name: 'Core Content', pct: 84 },
          { name: 'Search', pct: 72 },
          { name: 'Save Items', pct: 56 },
          { name: 'Share', pct: 38 }
        ]
      }
    }
  },

  // 5. User Journeys Screen
  journeys: {
    activeJourneyId: 'J-1',
    activeViewMode: 'flow', // 'flow' | 'path'
    list: [
      { id: 'J-1', name: 'Sign Up Journey', share: '28% of users' },
      { id: 'J-2', name: 'Content Discovery', share: '24% of users' },
      { id: 'J-3', name: 'Project Creation', share: '18% of users' },
      { id: 'J-4', name: 'Feature Usage', share: '16% of users' },
      { id: 'J-5', name: 'Return User', share: '14% of users' }
    ],
    activeDetail: {
      name: 'Sign Up Journey',
      usersShare: '28% of users',
      avgTime: '2m 14s',
      dropOff: '38%',
      steps: [
        { name: 'Landing Page', users: '12,482', conv: '100%', drop: '-', time: '45s', issues: '-' },
        { name: 'Sign Up', users: '7,620', conv: '61%', drop: '-39%', time: '2m 18s', issues: 'Email confusion' },
        { name: 'Verify Email', users: '5,840', conv: '47%', drop: '-23%', time: '1m 24s', issues: 'Email not received' },
        { name: 'Complete Profile', users: '4,210', conv: '34%', drop: '-28%', time: '2m 16s', issues: 'Too many fields' },
        { name: 'First Feature', users: '3,520', conv: '28%', drop: '-16%', time: '2m 05s', issues: 'Unclear next step' }
      ]
    }
  },

  // 6. Visual Design Screen
  visual: {
    activeSubTab: 'analysis',
    kpis: {
      consistency: '78%', consistencyTrend: '↑ 6%',
      contrastIssues: 12, contrastTrend: '↓ 25%',
      componentUsage: '86%', usageTrend: '↑ 4%',
      suggestionsCount: 24, suggestionsTrend: '↑ 12%'
    },
    typography: [
      { name: 'Inter', pct: 42 },
      { name: 'Roboto', pct: 28 },
      { name: 'Poppins', pct: 16 },
      { name: 'Open Sans', pct: 10 },
      { name: 'Other', pct: 4 }
    ],
    issues: [
      { title: 'Low contrast text on buttons', severity: 'High', trend: 'high' },
      { title: 'Inconsistent spacing', severity: 'Medium', trend: 'medium' },
      { title: 'Non-standard color usage', severity: 'Medium', trend: 'medium' },
      { title: 'Small touch targets (mobile)', severity: 'High', trend: 'high' }
    ],
    suggestions: [
      'Increase button color contrast',
      'Standardize spacing system',
      'Use consistent color palette',
      'Increase touch target size',
      'Separate mobile styles'
    ]
  },

  // 7. Accessibility Screen
  accessibility: {
    activeSubTab: 'overview',
    score: 82,
    categories: [
      { name: 'Perceivable', count: 8, max: 10 },
      { name: 'Operable', count: 6, max: 10 },
      { name: 'Understandable', count: 4, max: 10 },
      { name: 'Robust', count: 2, max: 10 }
    ],
    issues: [
      { title: 'Low color contrast ratio', wcag: '1.4.3', severity: 'High', pages: 8, trend: 'high' },
      { title: 'Missing alt text for images', wcag: '1.1.1', severity: 'High', pages: 6, trend: 'high' },
      { title: 'Keyboard navigation issues', wcag: '2.1.1', severity: 'Medium', pages: 4, trend: 'medium' }
    ]
  },

  // 8. Behavioural Segments Screen
  segments: {
    activeSegmentId: 'new',
    activeSubTab: 'overview',
    list: [
      { id: 'all', name: 'All Users', count: '12,482' },
      { id: 'active', name: 'Active Users', count: '7,620' },
      { id: 'new', name: 'New Users', count: '4,210' },
      { id: 'returning', name: 'Returning Users', count: '3,172' },
      { id: 'power', name: 'Power Users', count: '2,840' },
      { id: 'churn', name: 'Churn Risk', count: '1,120' },
      { id: 'dormant', name: 'Dormant Users', count: '1,960' },
      { id: 'mobile', name: 'Mobile Users', count: '5,420' }
    ],
    detail: {
      name: 'New Users',
      desc: 'Users who signed up in the last 30 days.',
      count: '4,210',
      shareText: '34% of total users',
      trendText: '↑ 18% vs previous period',
      devices: [
        { name: 'Mobile', pct: 48, color: '#38bdf8' },
        { name: 'Desktop', pct: 34, color: '#2563eb' },
        { name: 'Tablet', pct: 18, color: '#818cf8' }
      ]
    }
  },

  // 9. Recommendations Screen
  recommendations: {
    activeFilter: 'All',
    categories: [
      { id: 'All', name: 'All Recommendations', count: 24 },
      { id: 'Quick Wins', name: 'Quick Wins', count: 6 },
      { id: 'Design Improvements', name: 'Design Improvements', count: 7 },
      { id: 'Feature Enhancements', name: 'Feature Enhancements', count: 5 },
      { id: 'Accessibility', name: 'Accessibility', count: 6 }
    ],
    items: [
      { id: 'R-1', num: 1, title: 'Simplify onboarding flow', category: 'Onboarding', impact: 'High', effort: 'Low', priority: 'High', selected: false },
      { id: 'R-2', num: 2, title: 'Improve navigation structure', category: 'Navigation', impact: 'High', effort: 'Medium', priority: 'High', selected: false },
      { id: 'R-3', num: 3, title: 'Increase button contrast', category: 'Accessibility', impact: 'Medium', effort: 'Low', priority: 'Medium', selected: false },
      { id: 'R-4', num: 4, title: 'Add progress indicator', category: 'Onboarding', impact: 'Medium', effort: 'Low', priority: 'Medium', selected: false },
      { id: 'R-5', num: 5, title: 'Optimize mobile layout', category: 'Visual Design', impact: 'High', effort: 'Medium', priority: 'High', selected: false },
      { id: 'R-6', num: 6, title: 'Implement search suggestions', category: 'Feature', impact: 'Medium', effort: 'Medium', priority: 'Medium', selected: false },
      { id: 'R-7', num: 7, title: 'Reduce form fields', category: 'Conversion', impact: 'High', effort: 'Low', priority: 'High', selected: false },
      { id: 'R-8', num: 8, title: 'Add dark mode option', category: 'Feature', impact: 'Low', effort: 'Low', priority: 'Low', selected: false }
    ]
  }
};

// Reactivity Subscribers
const subscribers = new Set();

export function subscribe(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

export function notify() {
  for (const fn of subscribers) {
    try {
      fn(state);
    } catch (e) {
      console.error('State subscriber error:', e);
    }
  }
}

export function setTab(tabId) {
  if (state.activeTab !== tabId) {
    state.activeTab = tabId;
    notify();
  }
}

export function setTimeframe(tf) {
  state.timeframe = tf;
  notify();
}

export function setSearchQuery(q) {
  state.searchQuery = q;
  notify();
}

// Aliases for compatibility
state.files = state.upload.recentFiles;
state.findings.issuesList = state.findings.items;

export function recalculateAll() {
  if (!state.files) state.files = state.upload.recentFiles;
  if (!state.findings.issuesList) state.findings.issuesList = state.findings.items;

  // Overview metrics
  state.overview.filesAnalysed = state.upload.recentFiles.length;
  const items = state.findings.items || [];
  state.overview.usabilityIssuesCount = items.length;

  // Category counts in findings
  if (state.findings.categories) {
    state.findings.categories.forEach(cat => {
      if (cat.id === 'All') {
        cat.count = items.length;
      } else {
        cat.count = items.filter(it => it.category === cat.id || it.category === cat.name).length;
      }
    });
  }

  // Overview category distribution
  const catCounts = {};
  items.forEach(it => {
    const c = it.category || 'Other';
    catCounts[c] = (catCounts[c] || 0) + 1;
  });

  const colorMap = {
    'Onboarding': '#38bdf8',
    'Navigation': '#818cf8',
    'Visual Design': '#2563eb',
    'Content': '#f59e0b',
    'Performance': '#f43f5e',
    'Accessibility': '#10b981',
    'Feature Request': '#a855f7',
    'Bugs & Errors': '#ef4444'
  };

  const totalCategorized = items.length || 1;
  state.overview.issueCategories = Object.keys(catCounts).map(catName => ({
    label: catName,
    count: catCounts[catName],
    percentage: Math.round((catCounts[catName] / totalCategorized) * 100),
    color: colorMap[catName] || '#38bdf8'
  })).sort((a, b) => b.count - a.count);

  // Dynamic health score
  const highCount = items.filter(i => (i.severity || '').toLowerCase() === 'high').length;
  const medCount = items.filter(i => (i.severity || '').toLowerCase() === 'medium').length;
  const lowCount = items.filter(i => (i.severity || '').toLowerCase() === 'low').length;
  const penalty = (highCount * 3.5) + (medCount * 1.5) + (lowCount * 0.5);
  state.overview.healthScore = Math.max(35, Math.min(96, Math.round(98 - penalty)));

  notify();
}

if (typeof window !== 'undefined') {
  window.recalculateAll = recalculateAll;
}

export function setSeverityFilter(sev) {
  state.severityFilter = sev;
  notify();
}

export function setCategoryFilter(cat) {
  state.categoryFilter = cat;
  notify();
}

export function addNewUploadedFile(fileObj) {
  state.upload.recentFiles.unshift(fileObj);
  state.overview.filesAnalysed += 1;
  state.overview.userFeedback += 140;
  recalculateAll();
}

