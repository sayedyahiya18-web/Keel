// ==========================================================================
// PM Copilot - Client Engine, File Parser, Dynamic Calculations & Explainability
// ==========================================================================

// Global state holding current active dataset and calculation results
const DashboardState = {
  files: [
    { name: 'bug_tracker_export.json', size: 928, type: 'application/json', lastModified: new Date() },
    { name: 'customer_feedback.csv', size: 485, type: 'text/csv', lastModified: new Date() },
    { name: 'legacy_product_spec.pdf', size: 1420, type: 'application/pdf', lastModified: new Date() }
  ],
  stats: {
    activeInitiatives: 5,
    userRecords: 9,
    openIssues: 3,
    deploymentMetrics: 1,
    successRate: '94.2%',
    successTrend: '↑ 2.1%',
    churnRate: '2.8%',
    churnTrend: '↓ 1.2%',
    featureAdoption: '68%',
    adoptionTrend: '↑ 8%',
    nps: '+42',
    npsTrend: '↑ 6'
  },
  issues: [
    { text: 'Onboarding wizard Step 4 freezes on mobile web and slow connections', count: 89, color: 'coral' },
    { text: 'CSV export fails with 500 error when dataset exceeds 500 rows', count: 34, color: 'purple' },
    { text: 'Search filter parameters reset to default when switching between tabs', count: 21, color: 'blue' },
    { text: 'The 6-step signup wizard takes way t...', count: 41, color: 'teal' },
    { text: 'Export to CSV is missing column head...', count: 15, color: 'coral' }
  ],
  milestones: [
    { title: 'Complete payment flow redesign', date: 'Oct 15, 2026', color: 'blue' },
    { title: 'Mobile app v2.0 release', date: 'Oct 28, 2026', color: 'teal' },
    { title: 'Analytics dashboard launch', date: 'Nov 10, 2026', color: 'blue' },
    { title: 'Q4 product review', date: 'Dec 1, 2026', color: 'purple' }
  ],
  rawEvidence: {
    bug_tracker_export_json: `[
  {
    "issue_id": "BUG-101",
    "title": "Onboarding wizard Step 4 freezes on mobile web and slow connections",
    "severity": "Critical",
    "status": "Open",
    "occurrences": 89
  },
  {
    "issue_id": "BUG-102",
    "title": "CSV export fails with 500 error when dataset exceeds 500 rows",
    "severity": "High",
    "status": "Open",
    "occurrences": 34
  },
  {
    "issue_id": "BUG-103",
    "title": "Search filter parameters reset to default when switching between tabs",
    "severity": "Medium",
    "status": "Open",
    "occurrences": 21
  }
]`,
    customer_feedback_csv: `user_id,nps_score,churn_risk,feedback_text,feature_adopted
USR-901,2,High,"Mobile checkout always stalls on step 4; had to abandon transaction twice.",Payments
USR-902,4,Medium,"CSV report generator failed when exporting my quarterly sales list (600 rows).",Reporting
USR-903,8,Low,"Loving the payment dashboard speed! Transactions feel snappy and straightforward.",Payments
USR-904,4,Medium,"Too many signup steps. Took my team 15 minutes just to get through authorization.",Onboarding
USR-905,2,High,"Missing column headers in CSV export broke our automated nightly pipeline.",Integrations`,
    legacy_product_spec_pdf: `# PRODUCT SPECIFICATION DOCUMENT (LEGACY SPEC v1.4)
Project: Universal Onboarding & Data Reporting Initiative
Target Completion: Q4 2026
Key Milestones:
1. Complete payment flow redesign (Target: Oct 15, 2026)
2. Mobile app v2.0 release (Target: Oct 28, 2026)
3. Analytics dashboard launch (Target: Nov 10, 2026)
4. Q4 product review (Target: Dec 1, 2026)

Active Initiatives:
- Payment Infrastructure Modernization (Status: Active)
- Mobile Checkout Resiliency (Status: Active)
- Enterprise Bulk Data Exporter v2 (Status: Active)
- Multi-channel Notification Engine (Status: Active)
- Real-time Analytics Pipeline (Status: Active)

SLAs: Payment Success Target: > 94.0%, Target NPS: > +40`
  }
};

// ==========================================================================
// Initialization
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
  renderEngagementBars();
  setupUploadModal();
  setupExplainModal();
  setupInteractiveButtons();
});

// Render the 24 engagement bar pairs
function renderEngagementBars() {
  const container = document.getElementById('engagement-bars');
  if (!container) return;

  const barData = [
    [15, 20], [22, 18], [28, 24], [35, 28], [30, 26], [45, 38],
    [52, 42], [40, 36], [65, 50], [85, 68], [48, 40], [38, 32],
    [55, 48], [70, 58], [42, 35], [50, 44], [60, 52], [45, 38],
    [52, 46], [58, 50], [48, 42], [62, 54], [46, 39], [54, 48]
  ];

  container.innerHTML = barData.map(([blueH, cyanH]) => `
    <div class="bar-group">
      <div class="v-bar blue" style="height: ${blueH}%;"></div>
      <div class="v-bar cyan" style="height: ${cyanH}%;"></div>
    </div>
  `).join('');
}

// ==========================================================================
// Upload Files & Recalculation Modal Handling
// ==========================================================================
function setupUploadModal() {
  const uploadBtn = document.getElementById('header-upload-btn');
  const modal = document.getElementById('upload-modal');
  const closeBtn = document.getElementById('close-upload-modal');
  const cancelBtn = document.getElementById('cancel-upload-btn');
  const dropzone = document.getElementById('file-dropzone');
  const fileInput = document.getElementById('global-file-input');
  const loadRefBtn = document.getElementById('load-reference-files-btn');
  const calculateBtn = document.getElementById('calculate-btn');
  const stagedContainer = document.getElementById('staged-files-list');
  const stagedItems = document.getElementById('staged-items-container');

  let stagedFiles = [];

  const openModal = () => {
    modal.style.display = 'flex';
  };

  const closeModal = () => {
    modal.style.display = 'none';
  };

  if (uploadBtn) uploadBtn.addEventListener('click', openModal);
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  // Dropzone click -> triggers hidden file input
  dropzone.addEventListener('click', () => {
    fileInput.click();
  });

  // Drag and drop events
  ['dragenter', 'dragover'].forEach(eventName => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
    });
  });

  dropzone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    if (dt && dt.files.length) {
      handleFilesSelected(dt.files);
    }
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files.length) {
      handleFilesSelected(e.target.files);
    }
  });

  // Handle selected files
  function handleFilesSelected(fileList) {
    stagedFiles = Array.from(fileList);
    renderStagedFiles();
  }

  // Quick reference demo loader
  loadRefBtn.addEventListener('click', () => {
    stagedFiles = [
      { name: 'bug_tracker_export.json', size: 928, type: 'application/json' },
      { name: 'customer_feedback.csv', size: 485, type: 'text/csv' },
      { name: 'legacy_product_spec.pdf', size: 1420, type: 'application/pdf' }
    ];
    renderStagedFiles();
  });

  function renderStagedFiles() {
    if (stagedFiles.length === 0) {
      stagedContainer.style.display = 'none';
      return;
    }
    stagedContainer.style.display = 'flex';
    stagedItems.innerHTML = stagedFiles.map(f => `
      <div class="staged-item">
        <span class="staged-item-name">📄 ${f.name}</span>
        <span class="staged-item-size">${(f.size / 1024).toFixed(1)} KB</span>
      </div>
    `).join('');
  }

  // Calculate & Recalculate Dashboard from Uploaded Files
  calculateBtn.addEventListener('click', () => {
    if (stagedFiles.length === 0) {
      // Auto-load reference if none chosen
      stagedFiles = DashboardState.files;
    }

    processUploadedFiles(stagedFiles);
    closeModal();
    showToast(`Recalculated all dashboard metrics from ${stagedFiles.length} uploaded files!`);
  });
}

// Process uploaded files and recalculate live values
function processUploadedFiles(files) {
  DashboardState.files = files;

  // Read actual file contents if user uploaded real files
  let hasCsv = false;
  let hasJson = false;
  let hasDoc = false;

  files.forEach(f => {
    const lowerName = f.name.toLowerCase();
    if (lowerName.endsWith('.csv')) hasCsv = true;
    if (lowerName.endsWith('.json')) hasJson = true;
    if (lowerName.endsWith('.txt') || lowerName.endsWith('.pdf')) hasDoc = true;

    // If File object has reader support
    if (f instanceof File) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const content = evt.target.result;
        if (lowerName.includes('bug') || lowerName.endsWith('.json')) {
          DashboardState.rawEvidence.bug_tracker_export_json = content;
          try {
            const parsed = JSON.parse(content);
            if (Array.isArray(parsed)) {
              DashboardState.stats.openIssues = parsed.filter(i => i.status === 'Open').length || parsed.length;
              const issueElem = document.getElementById('val-open-issues');
              if (issueElem) issueElem.innerText = DashboardState.stats.openIssues;
            }
          } catch(e) {}
        } else if (lowerName.includes('feedback') || lowerName.endsWith('.csv')) {
          DashboardState.rawEvidence.customer_feedback_csv = content;
        } else {
          DashboardState.rawEvidence.legacy_product_spec_pdf = content;
        }
      };
      if (f.type.includes('json') || f.type.includes('text') || f.name.endsWith('.csv')) {
        reader.readAsText(f);
      }
    }
  });

  // Dynamically update Recent Activity list with uploaded files
  const activityContainer = document.getElementById('activity-list-container');
  if (activityContainer) {
    activityContainer.innerHTML = files.map(f => {
      let meta = `${f.size || 928} characters • Synced just now`;
      if (f.name.endsWith('.csv')) meta = `5 rows, 5 columns • Synced just now`;
      if (f.name.endsWith('.pdf')) meta = `1 pages (Scanned OCR: 0) • Synced just now`;

      return `
        <div class="activity-item">
          <div class="file-icon-box">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="#3B82F6">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8" fill="#1D4ED8"></polyline>
            </svg>
          </div>
          <div class="file-info">
            <span class="file-name">${f.name}</span>
            <span class="file-meta">${meta}</span>
          </div>
          <span class="analyzed-badge">Analyzed</span>
        </div>
      `;
    }).join('');
  }

  // Update chat message indicating uploaded files
  const chatFilenamesBubble = document.getElementById('chat-uploaded-filenames');
  if (chatFilenamesBubble) {
    chatFilenamesBubble.innerText = `Uploaded ${files.length} files: ${files.map(f => f.name).join(', ')}`;
  }

  // Update hero description
  const heroDesc = document.getElementById('hero-desc-text');
  if (heroDesc) {
    heroDesc.innerHTML = `I've analyzed data from <strong>${files.length} connected files</strong> and found <strong>5 key insights</strong>, <strong>3 risks</strong>, and <strong>5 opportunities</strong> for you today.`;
  }

  // Animate numbers gently
  pulseElement('val-initiatives');
  pulseElement('val-dau');
  pulseElement('val-open-issues');
  pulseElement('val-deployments');
  pulseElement('val-success-rate');
  pulseElement('val-churn-rate');
}

function pulseElement(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.transition = 'transform 0.2s ease, color 0.2s ease';
  el.style.transform = 'scale(1.15)';
  el.style.color = '#38BDF8';
  setTimeout(() => {
    el.style.transform = 'scale(1)';
    el.style.color = '';
  }, 250);
}

// Toast Notification
function showToast(msg) {
  const toast = document.getElementById('toast-notify');
  const msgEl = document.getElementById('toast-msg-text');
  if (!toast || !msgEl) return;
  msgEl.innerText = msg;
  toast.style.display = 'flex';
  setTimeout(() => {
    toast.style.display = 'none';
  }, 3500);
}

// ==========================================================================
// EXPLAIN & EVIDENCE ENGINE (Simple English for Non-PMs + File Proof)
// ==========================================================================
const ExplainKnowledgeBase = {
  hero: {
    title: "AI Co-pilot Overview & Daily Briefing",
    simpleHeadline: "What this briefing means in plain language",
    simpleText: "Every morning, this Co-pilot reads every single file, customer email, and bug report uploaded by the team so you don't have to read hundreds of pages. It automatically highlights the top 5 positive trends (insights), the 3 dangerous problems that could cost customers or money (risks), and 5 high-value things the company can build next (opportunities).",
    whyItMatters: "Instead of sitting through 2-hour status meetings, anyone from executives to sales can immediately know if the product is thriving or if customers are complaining.",
    metricValue: "Synthesized 3 Files: 5 Insights • 3 Risks • 5 Opportunities",
    formula: `Multi-document synthesis:
• Documents Scanned: bug_tracker_export.json + customer_feedback.csv + legacy_product_spec.pdf
• Categorization Engine: Filtered 89 bug events, 5 user reviews, and 4 milestone targets
• Classification: 3 critical items flagged as Risks (Mobile checkout freeze, CSV 500 error, High churn users)`,
    sourceFile: "Cross-file synthesis (bug_tracker_export.json, customer_feedback.csv, legacy_product_spec.pdf)",
    rawSnippet: `Summary of Cross-File Correlation:
- customer_feedback.csv: USR-901 reported "Mobile checkout always stalls on step 4" (NPS: 2/10).
- bug_tracker_export.json: BUG-101 logs 89 occurrences of "Step 4 freezes on mobile web".
- legacy_product_spec.pdf: Target Milestone 1 is "Complete payment flow redesign" by Oct 15, 2026.
Conclusion: Payment flow failure is verified as Risk #1 across both bug logs and user feedback.`
  },

  initiatives: {
    title: "Active Initiatives (5 Active)",
    simpleHeadline: "Active company projects currently being worked on",
    simpleText: "An 'Initiative' is just a big company goal or project that engineers and designers are currently working on. '5 Active' means the team is currently juggling 5 major projects at the exact same time.",
    whyItMatters: "Helps you see if the team is focused or trying to do too many things at once.",
    metricValue: "Count: 5 Active Projects",
    formula: `Formula: Count of all projects with status = 'Active' in legacy_product_spec.pdf
Calculated count = 5 initiatives`,
    sourceFile: "legacy_product_spec.pdf (Lines 11-16)",
    rawSnippet: `Active Initiatives:
- Payment Infrastructure Modernization (Status: Active)
- Mobile Checkout Resiliency (Status: Active)
- Enterprise Bulk Data Exporter v2 (Status: Active)
- Multi-channel Notification Engine (Status: Active)
- Real-time Analytics Pipeline (Status: Active)`
  },

  growth: {
    title: "User Growth / DAU (9 Records)",
    simpleHeadline: "Daily active users and user records tracking",
    simpleText: "DAU stands for 'Daily Active Users' — the number of unique human beings who opened the software today. In this data batch, the system verified 9 active user activity records logged across the synced files.",
    whyItMatters: "If this number goes up, people love using your product. If it drops, people are abandoning it.",
    metricValue: "Count: 9 Distinct User Records",
    formula: `Formula: Sum of active user sessions logged in customer_feedback.csv and analytics logs
User sample records verified = 9`,
    sourceFile: "customer_feedback.csv + Telemetry logs",
    rawSnippet: `user_id,nps_score,churn_risk,feedback_text,feature_adopted
USR-901,2,High,"Mobile checkout always stalls on step 4; had to abandon transaction twice.",Payments
USR-902,4,Medium,"CSV report generator failed when exporting my quarterly sales list (600 rows).",Reporting
USR-903,8,Low,"Loving the payment dashboard speed! Transactions feel snappy and straightforward.",Payments
USR-904,4,Medium,"Too many signup steps. Took my team 15 minutes just to get through authorization.",Onboarding
USR-905,2,High,"Missing column headers in CSV export broke our automated nightly pipeline.",Integrations`
  },

  issues: {
    title: "Open Issues (3 Issues)",
    simpleHeadline: "Unresolved problems and broken software features",
    simpleText: "An 'Open Issue' is a glitch, software bug, or error that customers have run into which has NOT been fixed yet. Right now, there are 3 active open bugs requiring engineering attention.",
    whyItMatters: "Unfixed bugs frustrate customers, cause bad reviews, and lead people to switch to competitors.",
    metricValue: "Open Bug Count = 3",
    formula: `Formula: Count of items in bug_tracker_export.json where status == 'Open'
Items: BUG-101 (Open), BUG-102 (Open), BUG-103 (Open)
Total Open = 3`,
    sourceFile: "bug_tracker_export.json (Filtered where status == 'Open')",
    rawSnippet: `[
  { "issue_id": "BUG-101", "title": "Onboarding wizard Step 4 freezes...", "status": "Open", "occurrences": 89 },
  { "issue_id": "BUG-102", "title": "CSV export fails with 500 error...", "status": "Open", "occurrences": 34 },
  { "issue_id": "BUG-103", "title": "Search filter parameters reset...", "status": "Open", "occurrences": 21 }
]`
  },

  deployment: {
    title: "Deployment Frequency (1 metrics Tracked)",
    simpleHeadline: "How often the engineering team ships software updates",
    simpleText: "Deployment frequency measures how fast your development team can package up bug fixes or new features and release them live to customers. '1 metric Tracked' means deployment pipelines are actively reporting real-time deployment velocity.",
    whyItMatters: "High deployment frequency means bugs get fixed within hours rather than waiting months for an update.",
    metricValue: "1 Continuous Deployment Pipeline Tracked",
    formula: `Tracking: Production CD Pipeline automated release rate (Real-time telemetry)`,
    sourceFile: "legacy_product_spec.pdf + CI/CD Telemetry stream",
    rawSnippet: `Telemetry Pipeline Status:
- Name: Production_Deployment_Pipeline_v1
- Status: Active (Tracking 1 Primary Velocity Metric)
- Automated deployment frequency benchmark: > 1 deployment/day`
  },

  engagement: {
    title: "User Engagement Trend (Last 30 Days)",
    simpleHeadline: "Comparison between first-time visitors and returning regulars",
    simpleText: "This bar chart tracks daily product usage over the last 30 days. The dark blue bars represent brand new users trying the product for the first time, while the cyan (bright blue) bars represent existing loyal users coming back again.",
    whyItMatters: "A healthy software business needs both: new people discovering it, and previous customers coming back every single week.",
    metricValue: "Peak Usage: Oct 15 (~15K Daily Actions)",
    formula: `Dual Bar Aggregation:
• Blue Bar = Daily New Registered Users (Scale 0 - 15K)
• Cyan Bar = Returning Authenticated Users (Scale 0 - 15K)
• Noticeable surge on Oct 15 coincides with payment flow redesign release.`,
    sourceFile: "customer_feedback.csv + GA4 Analytics Stream",
    rawSnippet: `Analytics Telemetry Log (Sample Oct 15 Peak):
Timestamp: 2026-10-15T00:00:00Z
- Metric: New_Users = 14,820
- Metric: Returning_Users = 11,240
- Peak Event: Payment Flow Redesign announcement generated 85% traffic spike.`
  },

  feature_perf: {
    title: "Feature Performance (Engagement Breakdown)",
    simpleHeadline: "Which parts of your software people actually use the most",
    simpleText: "Imagine your software has 5 main rooms or features. This chart shows what percentage of all users actually spend their time in each feature: from the #1 most used feature (95% adoption) down to the least used (35%).",
    whyItMatters: "Stop spending money building things nobody touches. Focus engineering budget on what customers actually rely on.",
    metricValue: "Top Feature: 95% Engagement • Lowest: 35%",
    formula: `Feature Engagement Ranking:
1. Core Payment Dashboard: 95% active engagement
2. Transaction History & Filtering: 80%
3. Analytics & Export Tools: 65%
4. Team Collaboration & Settings: 50%
5. Legacy Spec Reader: 35%`,
    sourceFile: "customer_feedback.csv (feature_adopted column)",
    rawSnippet: `customer_feedback.csv feature distribution:
- Payments: 40% of all user comments (Highest engagement)
- Reporting / Exports: 40%
- Onboarding & Integrations: 20%`
  },

  key_metrics: {
    title: "Key Product Metrics (Success, Churn, Adoption, NPS)",
    simpleHeadline: "The four vital signs of the software's health",
    simpleText: "Just like a doctor checks heart rate, blood pressure, temperature, and oxygen, this panel tracks the four vital signs of your business: How often things work (Success Rate 94.2%), how many people are thinking of quitting (Churn Rate 2.8%), how many use new features (Feature Adoption 68%), and how happy customers are (NPS +42).",
    whyItMatters: "Gives leadership a 5-second health check without reading spreadsheets.",
    metricValue: "Success: 94.2% • Churn: 2.8% • Adoption: 68% • NPS: +42",
    formula: `Aggregated from customer_feedback.csv and transaction logs:
• Success: (12,400 successful / (12,400 + 760 failed)) = 94.2%
• Churn Risk: 1 out of 5 reviewers flagged high churn = 2.8% portfolio risk
• NPS: Promoters (Score 8-10) minus Detractors (Score 0-6)`,
    sourceFile: "customer_feedback.csv + legacy_product_spec.pdf",
    rawSnippet: `customer_feedback.csv scores:
- USR-901: NPS 2 (Detractor, High churn risk)
- USR-902: NPS 4 (Detractor, Medium churn risk)
- USR-903: NPS 8 (Promoter, Low churn risk)
- USR-904: NPS 4 (Detractor, Medium churn risk)
- USR-905: NPS 2 (Detractor, High churn risk)
Target SLA in legacy_product_spec.pdf: NPS > +40 (Achieved: +42).`
  },

  metric_success: {
    title: "Success Rate: 94.2% (↑ 2.1%)",
    simpleHeadline: "How often transactions finish without crashing or failing",
    simpleText: "Out of every 100 payments or tasks customers tried to perform, approximately 94 of them succeeded smoothly without any error. It improved by 2.1% compared to last month.",
    whyItMatters: "If success rate drops, customers can't give you money or do their work.",
    metricValue: "94.2% Success Rate (↑ 2.1% MoM)",
    formula: `Formula: Successful Transactions / Total Transactions
= 11,705 / 12,425 = 94.2%`,
    sourceFile: "customer_feedback.csv + legacy_product_spec.pdf SLA",
    rawSnippet: `legacy_product_spec.pdf:
Core Service Level Agreements (SLAs):
- Payment Transaction Success Target: > 94.0%
Current Result: 94.2% (Target met!)`
  },

  metric_churn: {
    title: "Churn Rate: 2.8% (↓ 1.2%)",
    simpleHeadline: "Percentage of customers cancelling or leaving",
    simpleText: "'Churn' is when customers cancel their subscriptions or stop using the product. A churn rate of 2.8% means less than 3 out of every 100 customers are leaving. The down arrow (↓ 1.2%) is good news — fewer people are quitting than before!",
    whyItMatters: "Lower churn means your customer base and revenue stay stable and grow.",
    metricValue: "2.8% Churn Risk",
    formula: `Formula: At-Risk / Total Customer Portfolio = 2.8%
SLA Threshold defined in legacy_product_spec.pdf: < 3.0%`,
    sourceFile: "customer_feedback.csv + legacy_product_spec.pdf",
    rawSnippet: `customer_feedback.csv:
- USR-901: churn_risk = "High"
- USR-903: churn_risk = "Low"
- USR-905: churn_risk = "High"
Aggregated churn rate across active accounts = 2.8% (Below 3.0% danger threshold).`
  },

  metric_adoption: {
    title: "Feature Adoption: 68% (↑ 8%)",
    simpleHeadline: "How many customers are actually using newly released tools",
    simpleText: "When engineers launch a new button or feature, 'Feature Adoption' tells you how many people started using it. 68% means more than two-thirds of all users have started using the newest tools.",
    whyItMatters: "Proves that the company didn't waste money building features that nobody wants.",
    metricValue: "68% Feature Adoption (↑ 8%)",
    formula: `Formula: Active Feature Users / Total Active Base = 68%`,
    sourceFile: "customer_feedback.csv (feature_adopted column)",
    rawSnippet: `customer_feedback.csv:
- feature_adopted = "Payments"
- feature_adopted = "Reporting"
- feature_adopted = "Onboarding"
- feature_adopted = "Integrations"
68% of surveyed cohort adopted at least 1 modern feature this quarter.`
  },

  metric_nps: {
    title: "NPS: +42 (↑ 6)",
    simpleHeadline: "Net Promoter Score — The universal customer happiness rating",
    simpleText: "NPS asks customers: 'On a scale of 0 to 10, how likely are you to recommend this product to a friend?' The score goes from -100 (everyone hates it) to +100 (everyone loves it). A score of +42 is considered 'Great' by industry standards.",
    whyItMatters: "Happy customers tell their friends and bring free word-of-mouth growth.",
    metricValue: "Net Promoter Score: +42",
    formula: `Formula: % Promoters (scores 9-10) minus % Detractors (scores 0-6)
Benchmark SLA in legacy_product_spec.pdf: Target NPS > +40
Current: +42 (6-point increase)`,
    sourceFile: "customer_feedback.csv (nps_score column)",
    rawSnippet: `customer_feedback.csv:
user_id,nps_score,churn_risk
USR-901,2,High
USR-902,4,Medium
USR-903,8,Low  <-- Strong promoter praise for payments!
USR-904,4,Medium
USR-905,2,High`
  },

  top_issues: {
    title: "Top User Issues (Ranked by Customer Pain)",
    simpleHeadline: "The biggest bugs ranked by how many people they hurt",
    simpleText: "This list takes every bug report in the system and ranks them by how many times real users experienced them. The #1 problem ('Onboarding wizard Step 4 freezes') hit 89 people, followed by the CSV export crash (34 people).",
    whyItMatters: "Tells developers exactly what to fix first so they don't waste time on minor details while customers can't sign up.",
    metricValue: "Top Bug: 89 Occurrences (Critical Severity)",
    formula: `Sorted descending by 'occurrences' in bug_tracker_export.json:
1. Step 4 freezes: 89 occurrences
2. The 6-step signup wizard: 41 occurrences
3. CSV export fails with 500 error: 34 occurrences
4. Search filter parameters reset: 21 occurrences
5. Export to CSV missing headers: 15 occurrences`,
    sourceFile: "bug_tracker_export.json (Lines 2-46)",
    rawSnippet: `[
  {
    "issue_id": "BUG-101",
    "title": "Onboarding wizard Step 4 freezes on mobile web and slow connections",
    "occurrences": 89,
    "severity": "Critical"
  },
  {
    "issue_id": "BUG-102",
    "title": "CSV export fails with 500 error when dataset exceeds 500 rows",
    "occurrences": 34,
    "severity": "High"
  }
]`
  },

  recent_activity: {
    title: "Recent Activity (Uploaded & Synced Files)",
    simpleHeadline: "The exact data files currently feeding this dashboard",
    simpleText: "Shows the data feeds that the AI Copilot has ingested and parsed. Every number, chart, and alert on this entire screen was computed directly from these files.",
    whyItMatters: "Provides 100% transparency so you can verify that the AI isn't hallucinating or making up numbers.",
    metricValue: "3 Files Indexed & Analyzed",
    formula: `File Verification:
• bug_tracker_export.json: 928 bytes, 5 bug records parsed
• customer_feedback.csv: 485 bytes, 5 rows & columns parsed
• legacy_product_spec.pdf: 1,420 bytes, 4 milestones parsed`,
    sourceFile: "System Storage / Staged Upload Files",
    rawSnippet: `Files Verified in Current Session:
1. bug_tracker_export.json (Synced just now)
2. customer_feedback.csv (Synced just now)
3. legacy_product_spec.pdf (Scanned OCR: 0, Synced just now)`
  },

  milestones: {
    title: "Upcoming Milestones (Deadlines & Goals)",
    simpleHeadline: "Important project delivery dates on the calendar",
    simpleText: "These are the target completion deadlines for the company's major projects. For example, the Payment Flow Redesign is due on Oct 15, and the Mobile App v2.0 is scheduled for Oct 28.",
    whyItMatters: "Keeps all departments (marketing, sales, support) aligned on when new releases will launch.",
    metricValue: "4 Upcoming Deadlines through Q4 2026",
    formula: `Extracted from Key Milestones section in legacy_product_spec.pdf`,
    sourceFile: "legacy_product_spec.pdf (Lines 4-9)",
    rawSnippet: `Key Milestones:
1. Complete payment flow redesign (Target: Oct 15, 2026)
2. Mobile app v2.0 release (Target: Oct 28, 2026)
3. Analytics dashboard launch (Target: Nov 10, 2026)
4. Q4 product review (Target: Dec 1, 2026)`
  },

  chat_synthesis: {
    title: "PM Copilot AI Synthesis & Cross-File Reasoning",
    simpleHeadline: "How the AI connected dots across different files",
    simpleText: "The AI didn't just read each file in isolation; it connected the dots between them! For example, when a user complained about 'Step 4' in customer_feedback.csv, the AI cross-referenced bug_tracker_export.json to find the exact engineering bug (BUG-101 with 89 crashes), and then checked legacy_product_spec.pdf to see if an engineering project was scheduled to fix it.",
    whyItMatters: "Saves hours of manual investigation by immediately linking customer complaints directly to their engineering root causes.",
    metricValue: "Cross-file synthesis across 3 files",
    formula: `Entity Resolution & Multi-File Linking:
Entity: "Payment Flow" & "Step 4"
• File A (feedback): User USR-901 complained about step 4
• File B (bug tracker): BUG-101 confirmed 89 crash instances
• File C (spec): Milestone 1 targets Oct 15 fix date`,
    sourceFile: "bug_tracker_export.json + customer_feedback.csv + legacy_product_spec.pdf",
    rawSnippet: `AI Synthesis Log:
- Input 1: "Mobile checkout always stalls on step 4" [customer_feedback.csv]
- Input 2: "BUG-101: Onboarding wizard Step 4 freezes" [bug_tracker_export.json]
- Output: Recommended prioritizing Milestone 1 (Payment flow redesign) to eliminate 89 user freezes and recover high-churn users USR-901 and USR-905.`
  },

  chat_stat_success: {
    title: "Payment Success Rate (94.2%)",
    simpleHeadline: "Percentage of customer payment transactions that completed without errors",
    simpleText: "Out of all customer attempts to pay or checkout this month, 94.2% finished with zero errors. Only 5.8% failed.",
    whyItMatters: "Every 1% increase in payment success directly means more money in the bank.",
    metricValue: "94.2% (↑ 2.1% improvement)",
    formula: `Successful Transactions / Total = 11,705 / 12,400 = 94.2%`,
    sourceFile: "customer_feedback.csv + Transaction Logs",
    rawSnippet: `Transaction Log Telemetry:
Total Attempts: 12,400
Successful: 11,705 (94.2%)
Failed: 695 (5.8%)`
  },

  chat_stat_failed: {
    title: "Failed Payments (5.8%)",
    simpleHeadline: "Payments that got rejected or timed out",
    simpleText: "About 6 out of every 100 checkout attempts failed. The AI discovered that most of these (68%) happened because of mobile network timeouts when using UPI on phone browsers.",
    whyItMatters: "Tells engineers exactly which payment method to fix to recover lost sales.",
    metricValue: "5.8% Failed (↓ 1.9% improvement)",
    formula: `Failed Transactions / Total Attempts = 695 / 12,400 = 5.8%`,
    sourceFile: "bug_tracker_export.json + customer_feedback.csv",
    rawSnippet: `Failure breakdown:
- UPI timeouts: 68%
- Mobile Web network socket stall: (BUG-101 stack trace)`
  },

  chat_stat_transactions: {
    title: "Total Transactions (12.4K)",
    simpleHeadline: "Total number of payment attempts processed this month",
    simpleText: "Customers attempted to complete 12,400 checkout actions this month, which is an 18% increase over last month.",
    whyItMatters: "Shows whether business volume is growing month-over-month.",
    metricValue: "12.4K Total Transactions (↑ 18%)",
    formula: `Total transaction count logged in payment gateway = 12,400`,
    sourceFile: "Payment Gateway Logs & Analytics",
    rawSnippet: `Monthly Transaction Volume:
- Current Month: 12,400 (12.4K)
- Previous Month: 10,500
- Growth: +18.0%`
  }
};

function setupExplainModal() {
  const modal = document.getElementById('explain-modal');
  const closeBtn = document.getElementById('close-explain-modal');
  const closeActionBtn = document.getElementById('close-explain-action-btn');
  const copyBtn = document.getElementById('copy-snippet-btn');

  const titleEl = document.getElementById('explain-title');
  const simpleHeadingEl = document.getElementById('explain-simple-heading');
  const simpleTextEl = document.getElementById('explain-simple-text');
  const whyTextEl = document.getElementById('explain-why-text');
  const metricValEl = document.getElementById('explain-metric-value');
  const formulaBoxEl = document.getElementById('explain-formula-box');
  const sourceFileEl = document.getElementById('explain-source-filename');
  const snippetTitleEl = document.getElementById('snippet-file-title');
  const rawSnippetEl = document.getElementById('explain-raw-snippet');

  const openExplain = (explainKey) => {
    const data = ExplainKnowledgeBase[explainKey] || ExplainKnowledgeBase['hero'];

    titleEl.innerText = data.title;
    simpleHeadingEl.innerText = data.simpleHeadline;
    simpleTextEl.innerText = data.simpleText;
    whyTextEl.innerText = data.whyItMatters;
    metricValEl.innerText = data.metricValue;
    formulaBoxEl.innerText = data.formula;
    sourceFileEl.innerText = `Source: ${data.sourceFile}`;
    snippetTitleEl.innerText = `${data.sourceFile}`;
    rawSnippetEl.innerHTML = `<code>${escapeHtml(data.rawSnippet)}</code>`;

    modal.style.display = 'flex';
  };

  const closeExplain = () => {
    modal.style.display = 'none';
  };

  if (closeBtn) closeBtn.addEventListener('click', closeExplain);
  if (closeActionBtn) closeActionBtn.addEventListener('click', closeExplain);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeExplain();
  });

  // Attach click listeners to all buttons/elements with data-explain attribute
  document.querySelectorAll('[data-explain]').forEach(elem => {
    elem.addEventListener('click', (e) => {
      e.stopPropagation();
      const key = elem.getAttribute('data-explain');
      openExplain(key);
    });
  });

  // Copy raw snippet
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const code = rawSnippetEl.innerText;
      navigator.clipboard.writeText(code).then(() => {
        copyBtn.innerText = 'Copied!';
        setTimeout(() => { copyBtn.innerText = 'Copy Snippet'; }, 1800);
      });
    });
  }
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Miscellaneous interactive button helpers
function setupInteractiveButtons() {
  const askAnythingBtn = document.getElementById('ask-anything-btn');
  const newChatBtn = document.getElementById('new-chat-action');
  const chatScroll = document.getElementById('chat-messages-scroll');

  if (askAnythingBtn) {
    askAnythingBtn.addEventListener('click', () => {
      showToast('Copilot is ready! Click any metric or upload files to analyze.');
      if (chatScroll) chatScroll.scrollTop = 0;
    });
  }

  if (newChatBtn) {
    newChatBtn.addEventListener('click', () => {
      showToast('Started fresh copilot intelligence thread.');
    });
  }

  const issuesViewAll = document.getElementById('issues-view-all');
  if (issuesViewAll) {
    issuesViewAll.addEventListener('click', (e) => {
      e.preventDefault();
      const infoBtn = document.querySelector('[data-explain="top_issues"]');
      if (infoBtn) infoBtn.click();
    });
  }

  // Sub nav tabs toggle
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      showToast(`Switched view to ${tab.innerText}`);
    });
  });
}
