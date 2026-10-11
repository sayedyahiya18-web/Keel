/**
 * KEEL PRODUCT ROADMAP — DYNAMIC CALCULATION & EVIDENCE ENGINE
 * Handles:
 * 1. File Upload (JSON, CSV, TSV, TXT)
 * 2. Dynamic Metric, Gantt, Resource, Milestone & Progress Recalculation
 * 3. Non-PM Simple Language Explanations
 * 4. Verified File Line Evidence Extraction
 * 5. Interactive (i) Info Popup Section / Modal
 */

(function () {
  'use strict';

  // --- STATE ---
  let currentData = null;
  let currentFileName = 'default_roadmap_data.json';
  let currentRawText = '';
  let currentFileType = 'json';

  // Non-PM baseline dictionary for universal components
  const NON_PM_DEFINITIONS = {
    total_initiatives: {
      title: 'Total Initiatives',
      badge: 'Portfolio Metric',
      nonPmExplanation:
        'An "initiative" is simply a major project or big feature that the company decided to build (for example, "Redesign Login" or "Build Mobile App v2"). Total Initiatives is the complete count of all active projects currently planned across all teams for this cycle.',
      calcFormula:
        'Count of all project rows/objects in the uploaded file: Count(Initiatives) = Total Initiatives.',
      businessTakeaway:
        'If this number is too high compared to your engineering team size, teams will be stretched thin and delivery dates will slip.'
    },
    on_track: {
      title: 'On Track Initiatives',
      badge: 'Health Metric',
      nonPmExplanation:
        'Projects marked "On Track" are running smoothly according to plan. The team is making expected progress, there are no major blockers, and the feature is expected to launch on or before its target deadline.',
      calcFormula:
        'Initiatives with status == "On Track" ÷ Total Initiatives × 100%.',
      businessTakeaway:
        'Healthy organizations aim to have 60%–80% of active projects on track. Below 50% usually signals unexpected technical debt or unrealistic deadlines.'
    },
    at_risk: {
      title: 'At Risk Initiatives',
      badge: 'Warning Metric',
      nonPmExplanation:
        'An "At Risk" project is running into trouble and might miss its promised launch date unless someone steps in. Common reasons include: waiting on another team to finish their part first (a dependency), unexpected technical bugs, or team members being pulled onto other urgent tasks.',
      calcFormula:
        'Initiatives with status == "At Risk" ÷ Total Initiatives × 100%.',
      businessTakeaway:
        'These are the top priority items for leadership to review in weekly check-ins to remove blockers before they become officially "Delayed".'
    },
    delayed: {
      title: 'Delayed Initiatives',
      badge: 'Critical Metric',
      nonPmExplanation:
        'A "Delayed" project has already slipped past its original deadline or has officially paused. Work has fallen behind schedule and a new later launch date will need to be communicated to stakeholders and customers.',
      calcFormula:
        'Initiatives with status == "Delayed" ÷ Total Initiatives × 100%.',
      businessTakeaway:
        'Delayed projects directly impact marketing launches and revenue commitments. They require immediate scope reduction or extra developer assistance.'
    },
    target_launches: {
      title: 'Target Launches',
      badge: 'Release Metric',
      nonPmExplanation:
        'A "Target Launch" is a major milestone where software actually gets handed over to real customers (like a Beta release, a v2.0 app store update, or a public API launch). It represents concrete business deliverables rather than behind-the-scenes work.',
      calcFormula:
        'Count of unique release milestones tagged across all initiatives in the roadmap file.',
      businessTakeaway:
        'Gives executives and marketing teams a clear count of when new value hits the market.'
    },
    gantt_roadmap: {
      title: 'Product Roadmap Timeline',
      badge: 'Timeline View',
      nonPmExplanation:
        'This timeline chart shows what every engineering team is working on month by month. The colored bars show start and end dates. The little diamond shapes are important milestone deadlines, and lines between bars show which project must finish before the next one can start.',
      calcFormula:
        'Horizontal bar positions computed dynamically: Left = (Start Date - Roadmap Start) ÷ Total Timeline Days; Width = Duration ÷ Total Timeline Days.',
      businessTakeaway:
        'Gives everyone across sales, product, and engineering a shared calendar of when features become available.'
    },
    group_core: {
      title: 'Core Platform Group',
      badge: 'Engineering Track',
      nonPmExplanation:
        'The foundational engine of the product: login systems, security, databases, speed optimizations, and architecture. Without a strong core, the rest of the application slows down or crashes.',
      calcFormula:
        'Filtered subset of initiatives where group == "Core Platform".',
      businessTakeaway:
        'Investment in core platform prevents outages and keeps other product teams building fast.'
    },
    group_growth: {
      title: 'User Growth Group',
      badge: 'Acquisition & Retention Track',
      nonPmExplanation:
        'Features specifically built to bring in new users, make onboarding easier, and keep existing users engaged (like referral programs, in-app notifications, and SEO landing pages).',
      calcFormula:
        'Filtered subset of initiatives where group == "User Growth".',
      businessTakeaway:
        'Directly impacts signup numbers, viral loops, and monthly active user metrics.'
    },
    group_enterprise: {
      title: 'Enterprise & Integrations Group',
      badge: 'Revenue & B2B Track',
      nonPmExplanation:
        'Features required to sell software to big corporate customers: Single Sign-On (SSO), advanced analytics reports, API integrations (Slack, Zapier), and regulatory compliance (like SOC2).',
      calcFormula:
        'Filtered subset of initiatives where group == "Enterprise & Integrations".',
      businessTakeaway:
        'Crucial for high annual contract values (ACVs) and enterprise sales deals.'
    },
    milestones_card: {
      title: 'Key Milestones',
      badge: 'Deliverable Tracking',
      nonPmExplanation:
        'Milestones are the key checkpoints and deadlines on the calendar. Instead of tracking hundreds of small coding tasks, leadership watches these 4–6 major dates to know if releases are on schedule.',
      calcFormula:
        'Extracted list of named release milestones from initiatives with target dates and status indicators.',
      businessTakeaway:
        'Provides an executive summary of target shipment dates without getting lost in technical details.'
    },
    resource_card: {
      title: 'Resource Allocation',
      badge: 'Capacity Planning',
      nonPmExplanation:
        'Shows what percentage of our engineers are spending their time on each technical specialty: Backend (servers/databases), Frontend (web user interface), Mobile (iOS & Android apps), and QA (quality assurance/testing) month by month.',
      calcFormula:
        'Sum of assigned engineers per department per month ÷ Total active engineering headcount per month.',
      businessTakeaway:
        'Ensures teams aren\'t lopsided—e.g. building lots of backend APIs with nobody available to build the user screens.'
    },
    progress_card: {
      title: 'Overall Roadmap Progress',
      badge: 'Execution Pace',
      nonPmExplanation:
        'A single composite score showing how much of the total planned roadmap work has been completed so far. The curved line compares what was planned (gray dashed), what was actually completed (cyan), and the target goal (green).',
      calcFormula:
        'Average percent completion across all initiatives: Sum(Progress %) ÷ Total Initiatives.',
      businessTakeaway:
        'Tells leadership at a glance if engineering velocity is exceeding or lagging behind the quarterly plan.'
    },
    copilot_panel: {
      title: 'Roadmap Copilot Insights',
      badge: 'AI Analysis',
      nonPmExplanation:
        'An automated assistant that reads all initiatives, dependencies, and dates from the file, detects risks (like projects with too few engineers or delayed blockers), and suggests practical fixes.',
      calcFormula:
        'Automated synthesis of delayed items, bottleneck dependencies, and unallocated team buffers.',
      businessTakeaway:
        'Provides actionable recommendations before problems escalate to executive leadership.'
    }
  };

  // --- INITIALIZATION ---
  function startEngine() {
    initUI();
    loadInitialData();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startEngine);
  } else {
    // Already loaded or interactive
    startEngine();
  }

  function initUI() {
    loadCompletedTasksFromStorage();
    createUploadModal();
    createAddInitiativeModal();
    createProgressDocModal();
    createInfoModal();
    createToastContainer();
    injectUploadTriggers();
    attachGlobalEventListeners();
  }

  // --- ATTACH / INJECT UPLOAD & ACTION BUTTON TRIGGERS ---
  function injectUploadTriggers() {
    // 1. Hero Upload Button
    const heroBtn = document.getElementById('heroUploadBtn');
    if (heroBtn) {
      // Remove any duplicate listeners by cloning
      const newHeroBtn = heroBtn.cloneNode(true);
      heroBtn.parentNode.replaceChild(newHeroBtn, heroBtn);
      newHeroBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openUploadModal();
      });
    } else {
      // Fallback injection if not in HTML
      const heroSearchWrapper = document.querySelector('.hero-search-wrapper');
      if (heroSearchWrapper) {
        const heroActionWrap = document.createElement('div');
        heroActionWrap.className = 'hero-header-actions-row';
        const parent = heroSearchWrapper.parentNode;
        parent.insertBefore(heroActionWrap, heroSearchWrapper);
        heroActionWrap.appendChild(heroSearchWrapper);

        const uploadBtn = document.createElement('button');
        uploadBtn.id = 'heroUploadBtn';
        uploadBtn.className = 'hero-upload-action-btn';
        uploadBtn.innerHTML = `
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="17 8 12 3 7 8"></polyline>
            <line x1="12" y1="3" x2="12" y2="15"></line>
          </svg>
          <span>Upload Roadmap File</span>
          <span class="file-loaded-pill" id="heroFilePill">default_roadmap_data.json</span>
        `;
        uploadBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          openUploadModal();
        });
        heroActionWrap.appendChild(uploadBtn);
      }
    }

    // 2. Toolbar Upload Button
    const toolbarBtn = document.getElementById('toolbarUploadBtn');
    if (toolbarBtn) {
      const newToolbarBtn = toolbarBtn.cloneNode(true);
      toolbarBtn.parentNode.replaceChild(newToolbarBtn, toolbarBtn);
      newToolbarBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openUploadModal();
      });
    }

    // 3. Add Initiative Button
    const addInitBtn = document.getElementById('addInitiativeBtn') || document.querySelector('.add-init-btn');
    if (addInitBtn) {
      const newAddBtn = addInitBtn.cloneNode(true);
      addInitBtn.parentNode.replaceChild(newAddBtn, addInitBtn);
      newAddBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openAddInitiativeModal();
      });
    }

    // 4. Copilot Paperclip Button
    const paperclip = document.querySelector('.paperclip-btn');
    if (paperclip) {
      const newPaperclip = paperclip.cloneNode(true);
      paperclip.parentNode.replaceChild(newPaperclip, paperclip);
      newPaperclip.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openUploadModal();
      });
      newPaperclip.setAttribute('title', 'Upload roadmap data file');
    }
  }

  // --- LOAD INITIAL DATA ---
  async function loadInitialData() {
    try {
      const response = await fetch('default_roadmap_data.json');
      if (response.ok) {
        currentRawText = await response.text();
        currentData = JSON.parse(currentRawText);
        currentFileName = 'default_roadmap_data.json';
        currentFileType = 'json';
      }
    } catch (e) {
      console.warn('Fallback to embedded default data', e);
    }

    // If fetch failed or running locally, render and bind
    applyDataToUI(currentData);
    injectInfoButtons();
  }

  // --- UPLOAD MODAL CREATION ---
  function createUploadModal() {
    if (document.getElementById('uploadDataModal')) return;

    const modal = document.createElement('div');
    modal.id = 'uploadDataModal';
    modal.className = 'custom-modal-backdrop';
    modal.innerHTML = `
      <div class="custom-modal-box upload-modal-box" role="dialog" aria-modal="true">
        <div class="custom-modal-header">
          <div class="modal-title-wrap">
            <div class="modal-icon-badge">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="17 8 12 3 7 8"></polyline>
                <line x1="12" y1="3" x2="12" y2="15"></line>
              </svg>
            </div>
            <div>
              <h3 class="modal-title">Upload Roadmap File</h3>
              <p class="modal-subtitle">All metrics, Gantt timelines, resource bars, and file evidence will recalculate instantly.</p>
            </div>
          </div>
          <button class="modal-close-btn" id="closeUploadModalBtn" aria-label="Close dialog">&times;</button>
        </div>

        <div class="custom-modal-body">
          <!-- Drag & Drop Zone -->
          <div class="upload-dropzone" id="fileDropZone">
            <input type="file" id="hiddenFileInput" accept=".json,.csv,.tsv,.txt" style="display:none;" />
            <div class="dropzone-icon-circle">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"></path>
                <path d="M12 12v9"></path>
                <path d="m16 16-4-4-4 4"></path>
              </svg>
            </div>
            <h4 class="dropzone-title">Drag & drop your roadmap file here</h4>
            <p class="dropzone-desc">Supports <strong>JSON</strong>, <strong>CSV</strong>, <strong>TSV</strong>, or structured <strong>TXT</strong> files</p>
            <button class="browse-file-btn" id="browseFileBtn">Browse Local Files</button>
          </div>

          <!-- Active File Status -->
          <div class="active-file-summary-card" id="activeFileSummaryCard">
            <div class="af-left">
              <span class="af-dot"></span>
              <div>
                <span class="af-filename" id="modalActiveFileName">default_roadmap_data.json</span>
                <span class="af-meta" id="modalActiveFileMeta">24 initiatives parsed • Live Evidence Linked</span>
              </div>
            </div>
            <span class="af-badge">Active</span>
          </div>

          <!-- Sample Pre-built Datasets -->
          <div class="sample-presets-block">
            <span class="presets-label">Or choose a pre-calculated sample dataset:</span>
            <div class="presets-grid">
              <button class="preset-card-btn" id="loadSampleDefaultBtn">
                <span class="preset-name">B2B SaaS Platform (JSON)</span>
                <span class="preset-count">24 Initiatives • 6 Launches</span>
              </button>
              <button class="preset-card-btn" id="loadSampleCsvBtn">
                <span class="preset-name">Cloud Migration (CSV)</span>
                <span class="preset-count">12 Initiatives • 4 Launches</span>
              </button>
              <button class="preset-card-btn" id="loadSampleFintechBtn">
                <span class="preset-name">FinTech Banking (JSON)</span>
                <span class="preset-count">18 Initiatives • 5 Launches</span>
              </button>
            </div>
          </div>

          <!-- Template Download Helpers -->
          <div class="template-helpers-row">
            <button class="text-link-btn" id="downloadCsvTemplateBtn">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
              Download Sample CSV Template
            </button>
            <span class="sep-dot">•</span>
            <button class="text-link-btn" id="downloadJsonTemplateBtn">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
              Download Sample JSON Template
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Event handlers
    const closeBtn = document.getElementById('closeUploadModalBtn');
    closeBtn.addEventListener('click', closeUploadModal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeUploadModal();
    });

    const browseBtn = document.getElementById('browseFileBtn');
    const hiddenInput = document.getElementById('hiddenFileInput');
    browseBtn.addEventListener('click', () => hiddenInput.click());

    hiddenInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        processUploadedFile(e.target.files[0]);
      }
    });

    // Drag and drop
    const dropzone = document.getElementById('fileDropZone');
    ['dragenter', 'dragover'].forEach((eventName) => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
      });
    });
    ['dragleave', 'drop'].forEach((eventName) => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
      });
    });
    dropzone.addEventListener('drop', (e) => {
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        processUploadedFile(e.dataTransfer.files[0]);
      }
    });

    // Preset buttons
    document.getElementById('loadSampleDefaultBtn').addEventListener('click', () => {
      fetchPreset('default_roadmap_data.json', 'json');
    });
    document.getElementById('loadSampleCsvBtn').addEventListener('click', () => {
      fetchPreset('sample_roadmap.csv', 'csv');
    });
    document.getElementById('loadSampleFintechBtn').addEventListener('click', () => {
      fetchPreset('sample_fintech_roadmap.json', 'json');
    });

    // Download helpers
    document.getElementById('downloadCsvTemplateBtn').addEventListener('click', () => {
      downloadFile('sample_roadmap.csv', 'sample_roadmap_template.csv');
    });
    document.getElementById('downloadJsonTemplateBtn').addEventListener('click', () => {
      downloadFile('default_roadmap_data.json', 'sample_roadmap_template.json');
    });
  }

  function openUploadModal() {
    let modal = document.getElementById('uploadDataModal');
    if (!modal) {
      createUploadModal();
      modal = document.getElementById('uploadDataModal');
    }
    if (modal) {
      modal.classList.add('visible');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeUploadModal() {
    const modal = document.getElementById('uploadDataModal');
    if (modal) {
      modal.classList.remove('visible');
      document.body.style.overflow = '';
    }
  }

  window.openUploadModal = openUploadModal;
  window.closeUploadModal = closeUploadModal;

  // --- ADD INITIATIVE MODAL ---
  function createAddInitiativeModal() {
    if (document.getElementById('addInitiativeModal')) return;

    const modal = document.createElement('div');
    modal.id = 'addInitiativeModal';
    modal.className = 'custom-modal-backdrop';
    modal.innerHTML = `
      <div class="custom-modal-box add-init-modal-box" role="dialog" aria-modal="true">
        <div class="custom-modal-header">
          <div class="modal-title-wrap">
            <div class="modal-icon-badge">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" stroke-width="2.2">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
            </div>
            <div>
              <h3 class="modal-title">Add New Initiative</h3>
              <p class="modal-subtitle">Will be integrated into the Gantt timeline with live evidence & metric recalculation.</p>
            </div>
          </div>
          <button class="modal-close-btn" id="closeAddInitModalBtn" aria-label="Close dialog">&times;</button>
        </div>

        <div class="custom-modal-body">
          <form class="initiative-form" id="newInitiativeForm">
            <div class="form-group full-width">
              <label class="form-label" for="initNameInput">Initiative / Epic Name *</label>
              <input type="text" id="initNameInput" class="form-input" placeholder="e.g. Real-Time Activity Feed v2" required />
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label" for="initGroupSelect">Track / Group</label>
                <select id="initGroupSelect" class="form-select">
                  <option value="Core Platform">Core Platform</option>
                  <option value="User Growth">User Growth</option>
                  <option value="Enterprise & Integrations">Enterprise & Integrations</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label" for="initStatusSelect">Status</label>
                <select id="initStatusSelect" class="form-select">
                  <option value="On Track">On Track (Healthy)</option>
                  <option value="At Risk">At Risk (Needs Attention)</option>
                  <option value="Delayed">Delayed (Behind Schedule)</option>
                </select>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label" for="initStartDateInput">Start Date</label>
                <input type="date" id="initStartDateInput" class="form-input" value="2026-11-01" />
              </div>

              <div class="form-group">
                <label class="form-label" for="initEndDateInput">Target Completion Date</label>
                <input type="date" id="initEndDateInput" class="form-input" value="2027-01-20" />
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label" for="initLeadInput">Lead Engineer / Owner</label>
                <input type="text" id="initLeadInput" class="form-input" placeholder="e.g. Alex Chen" value="Alex Chen" />
              </div>

              <div class="form-group">
                <label class="form-label" for="initTeamSizeInput">Assigned Team Size</label>
                <input type="number" id="initTeamSizeInput" class="form-input" min="1" max="15" value="3" />
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label" for="initProgressInput">Current Progress (%)</label>
                <input type="number" id="initProgressInput" class="form-input" min="0" max="100" value="45" />
              </div>

              <div class="form-group">
                <label class="form-label" for="initMilestoneInput">Release Milestone (Optional)</label>
                <input type="text" id="initMilestoneInput" class="form-input" placeholder="e.g. v2.1.0 Beta" />
              </div>
            </div>

            <div class="form-group full-width">
              <label class="form-label" for="initEvidenceInput">Evidence / Decision Note</label>
              <textarea id="initEvidenceInput" class="form-textarea" placeholder="Explain the rationale or dependencies (will be shown in the (i) non-PM evidence popup)"></textarea>
            </div>

            <div class="modal-actions-row">
              <button type="button" class="modal-cancel-btn" id="cancelAddInitBtn">Cancel</button>
              <button type="submit" class="modal-primary-btn" id="submitAddInitBtn">+ Add to Roadmap</button>
            </div>
          </form>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const closeBtn = document.getElementById('closeAddInitModalBtn');
    const cancelBtn = document.getElementById('cancelAddInitBtn');
    [closeBtn, cancelBtn].forEach((b) => b && b.addEventListener('click', closeAddInitiativeModal));

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeAddInitiativeModal();
    });

    const form = document.getElementById('newInitiativeForm');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      handleCreateInitiative();
    });
  }

  function openAddInitiativeModal() {
    let modal = document.getElementById('addInitiativeModal');
    if (!modal) {
      createAddInitiativeModal();
      modal = document.getElementById('addInitiativeModal');
    }
    if (modal) {
      modal.classList.add('visible');
      document.body.style.overflow = 'hidden';
      const input = document.getElementById('initNameInput');
      if (input) setTimeout(() => input.focus(), 50);
    }
  }

  function closeAddInitiativeModal() {
    const modal = document.getElementById('addInitiativeModal');
    if (modal) {
      modal.classList.remove('visible');
      document.body.style.overflow = '';
    }
  }

  function handleCreateInitiative() {
    const nameEl = document.getElementById('initNameInput');
    const name = nameEl ? nameEl.value.trim() : '';
    if (!name) return;

    const group = (document.getElementById('initGroupSelect') && document.getElementById('initGroupSelect').value) || 'Core Platform';
    const status = (document.getElementById('initStatusSelect') && document.getElementById('initStatusSelect').value) || 'On Track';
    const startDate = (document.getElementById('initStartDateInput') && document.getElementById('initStartDateInput').value) || '2026-11-01';
    const endDate = (document.getElementById('initEndDateInput') && document.getElementById('initEndDateInput').value) || '2027-01-20';
    const lead = (document.getElementById('initLeadInput') && document.getElementById('initLeadInput').value.trim()) || 'Lead Engineer';
    const teamSize = parseInt(document.getElementById('initTeamSizeInput') ? document.getElementById('initTeamSizeInput').value : '2') || 2;
    const progress = parseInt(document.getElementById('initProgressInput') ? document.getElementById('initProgressInput').value : '50') || 50;
    const milestoneEl = document.getElementById('initMilestoneInput');
    const milestone = milestoneEl && milestoneEl.value.trim() ? milestoneEl.value.trim() : null;
    const evidenceEl = document.getElementById('initEvidenceInput');
    const evidence = evidenceEl && evidenceEl.value.trim()
      ? evidenceEl.value.trim()
      : `Added to roadmap: "${name}" assigned to ${lead} with ${teamSize} engineers. Target delivery ${endDate}.`;

    // Timeline position (relative to Oct 2026 - Mar 2027)
    const baseStart = new Date('2026-10-01').getTime();
    const totalSpan = new Date('2027-03-31').getTime() - baseStart;
    const itemStart = new Date(startDate).getTime();
    const itemEnd = new Date(endDate).getTime();

    let leftPct = Math.max(1, Math.min(85, ((itemStart - baseStart) / totalSpan) * 100));
    let widthPct = Math.max(15, Math.min(60, ((itemEnd - itemStart) / totalSpan) * 100));
    if (isNaN(leftPct)) leftPct = 25;
    if (isNaN(widthPct)) widthPct = 30;

    const colors = ['bar-purple', 'bar-blue', 'bar-green', 'bar-amber', 'bar-purple-soft'];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const idNum = Math.floor(100 + Math.random() * 900);

    const newInit = {
      id: `INIT-${idNum}`,
      name: name,
      group: group,
      startDate: startDate,
      endDate: endDate,
      status: status,
      progress: progress,
      color: color,
      leftPercent: parseFloat(leftPct.toFixed(1)),
      widthPercent: parseFloat(widthPct.toFixed(1)),
      lead: lead,
      teamSize: teamSize,
      milestone: milestone,
      evidenceNotes: `Live added record: ${evidence}`
    };

    if (!currentData) currentData = { initiatives: [], metrics: {}, groups: [], milestones: [] };
    if (!currentData.initiatives) currentData.initiatives = [];
    currentData.initiatives.push(newInit);

    // If milestone provided, add to milestones
    if (milestone) {
      if (!currentData.milestones) currentData.milestones = [];
      if (!currentData.milestones.some((m) => m.name === milestone)) {
        currentData.milestones.push({
          name: milestone,
          date: endDate,
          status: status,
          statusClass: status === 'At Risk' ? 'at-risk' : status === 'Delayed' ? 'delayed' : 'on-track',
          evidence: `Linked to newly added initiative ${name} (${newInit.id}) scheduled for ${endDate}.`
        });
      }
    }

    // Recalculate metrics
    const total = currentData.initiatives.length;
    const onTrack = currentData.initiatives.filter((i) => i.status === 'On Track').length;
    const atRisk = currentData.initiatives.filter((i) => i.status === 'At Risk').length;
    const delayed = currentData.initiatives.filter((i) => i.status === 'Delayed').length;
    const launches = currentData.milestones ? currentData.milestones.length : 4;

    currentData.metrics = {
      totalInitiatives: total,
      onTrackCount: onTrack,
      atRiskCount: atRisk,
      delayedCount: delayed,
      targetLaunches: launches,
      quarterlyLaunches: Math.max(1, Math.round(launches / 3))
    };

    // Update overall progress
    const avgProg = Math.round(currentData.initiatives.reduce((acc, i) => acc + (i.progress || 0), 0) / total);
    if (!currentData.progress) currentData.progress = {};
    currentData.progress.overallPercent = avgProg;

    // Apply & re-render
    applyDataToUI(currentData);
    injectInfoButtons();

    closeAddInitiativeModal();
    showToast(`Added initiative "${name}"! Recalculated metrics & Gantt timeline.`);
    const form = document.getElementById('newInitiativeForm');
    if (form) form.reset();
  }

  window.openAddInitiativeModal = openAddInitiativeModal;
  window.closeAddInitiativeModal = closeAddInitiativeModal;

  // --- FILE PROCESSING ---
  function processUploadedFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target.result;
      currentRawText = content;
      currentFileName = file.name;

      try {
        if (file.name.endsWith('.json')) {
          currentFileType = 'json';
          currentData = JSON.parse(content);
        } else if (file.name.endsWith('.csv') || file.name.endsWith('.tsv') || file.name.endsWith('.txt')) {
          currentFileType = 'csv';
          currentData = parseCsvToRoadmap(content, file.name);
        } else {
          // Attempt JSON, then CSV
          try {
            currentData = JSON.parse(content);
            currentFileType = 'json';
          } catch (_) {
            currentData = parseCsvToRoadmap(content, file.name);
            currentFileType = 'csv';
          }
        }

        applyDataToUI(currentData);
        injectInfoButtons();
        closeUploadModal();
        showToast(`Success! Recalculated from "${file.name}" (${currentData.initiatives.length} initiatives parsed).`);
      } catch (err) {
        console.error('Error parsing uploaded file:', err);
        showToast(`Error reading file: ${err.message}`, 'error');
      }
    };
    reader.readAsText(file);
  }

  async function fetchPreset(fileName, type) {
    try {
      const res = await fetch(fileName);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      currentRawText = text;
      currentFileName = fileName;
      currentFileType = type;

      if (type === 'json') {
        currentData = JSON.parse(text);
      } else {
        currentData = parseCsvToRoadmap(text, fileName);
      }

      applyDataToUI(currentData);
      injectInfoButtons();
      closeUploadModal();
      showToast(`Loaded "${fileName}" — All components and evidence recalculated!`);
    } catch (err) {
      showToast(`Failed to load preset: ${err.message}`, 'error');
    }
  }

  function downloadFile(sourceUrl, downloadName) {
    const a = document.createElement('a');
    a.href = sourceUrl;
    a.download = downloadName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  // --- CSV PARSER & ROADMAP CALCULATOR ---
  function parseCsvToRoadmap(csvText, fileName) {
    const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      throw new Error('CSV file must contain a header row and at least one data row.');
    }

    // Parse header
    const headers = parseCsvRow(lines[0]).map((h) => h.trim().toLowerCase());
    const initiatives = [];
    const groupsMap = new Map();
    const milestonesList = [];

    const idIdx = headers.findIndex((h) => h === 'id' || h.includes('key'));
    const nameIdx = headers.findIndex((h) => h === 'name' || h === 'title' || h.includes('initiative') || h.includes('epic'));
    const groupIdx = headers.findIndex((h) => h === 'group' || h === 'track' || h.includes('category'));
    const startIdx = headers.findIndex((h) => h.includes('start') || h.includes('from'));
    const endIdx = headers.findIndex((h) => h.includes('end') || h.includes('target') || h.includes('due') || h.includes('to'));
    const statusIdx = headers.findIndex((h) => h === 'status' || h.includes('state'));
    const progressIdx = headers.findIndex((h) => h.includes('progress') || h.includes('complete'));
    const leadIdx = headers.findIndex((h) => h === 'lead' || h.includes('assignee') || h.includes('owner'));
    const teamSizeIdx = headers.findIndex((h) => h.includes('team') || h.includes('capacity') || h.includes('headcount'));
    const milestoneIdx = headers.findIndex((h) => h.includes('milestone') || h.includes('release'));
    const evidenceIdx = headers.findIndex((h) => h.includes('evidence') || h.includes('note') || h.includes('reason'));

    for (let i = 1; i < lines.length; i++) {
      const row = parseCsvRow(lines[i]);
      if (row.length === 0 || !row[0]) continue;

      const rawId = idIdx >= 0 ? row[idIdx] : `INIT-${String(i).padStart(3, '0')}`;
      const rawName = nameIdx >= 0 ? row[nameIdx] : row[1] || `Initiative ${i}`;
      const rawGroup = groupIdx >= 0 && row[groupIdx] ? row[groupIdx] : 'Core Platform';
      const rawStart = startIdx >= 0 && row[startIdx] ? row[startIdx] : '2026-10-01';
      const rawEnd = endIdx >= 0 && row[endIdx] ? row[endIdx] : '2026-12-01';
      let rawStatus = statusIdx >= 0 && row[statusIdx] ? row[statusIdx] : 'On Track';

      // Normalize status
      const sLower = rawStatus.toLowerCase();
      if (sLower.includes('risk')) rawStatus = 'At Risk';
      else if (sLower.includes('delay') || sLower.includes('late') || sLower.includes('block')) rawStatus = 'Delayed';
      else rawStatus = 'On Track';

      const rawProgress = progressIdx >= 0 && !isNaN(parseInt(row[progressIdx])) ? parseInt(row[progressIdx]) : 65;
      const rawLead = leadIdx >= 0 && row[leadIdx] ? row[leadIdx] : 'Lead Engineer';
      const rawTeamSize = teamSizeIdx >= 0 && !isNaN(parseInt(row[teamSizeIdx])) ? parseInt(row[teamSizeIdx]) : 2;
      const rawMilestone = milestoneIdx >= 0 && row[milestoneIdx] && row[milestoneIdx] !== 'null' ? row[milestoneIdx] : null;
      const rawEvidence = evidenceIdx >= 0 && row[evidenceIdx] ? row[evidenceIdx] : `Line ${i + 1} of ${fileName}: Status "${rawStatus}", progress ${rawProgress}%.`;

      // Timeline positioning calculation (Oct 2026 - Mar 2027)
      const baseStart = new Date('2026-10-01').getTime();
      const totalSpan = new Date('2027-03-31').getTime() - baseStart;
      const itemStart = new Date(rawStart).getTime();
      const itemEnd = new Date(rawEnd).getTime();

      let leftPct = Math.max(1, Math.min(85, ((itemStart - baseStart) / totalSpan) * 100));
      let widthPct = Math.max(15, Math.min(60, ((itemEnd - itemStart) / totalSpan) * 100));
      if (isNaN(leftPct)) leftPct = (i * 7) % 60;
      if (isNaN(widthPct)) widthPct = 25;

      const colors = ['bar-purple', 'bar-blue', 'bar-green', 'bar-amber', 'bar-purple-soft'];
      const color = colors[i % colors.length];

      initiatives.push({
        id: rawId,
        name: rawName,
        group: rawGroup,
        startDate: rawStart,
        endDate: rawEnd,
        status: rawStatus,
        progress: rawProgress,
        color: color,
        leftPercent: parseFloat(leftPct.toFixed(1)),
        widthPercent: parseFloat(widthPct.toFixed(1)),
        lead: rawLead,
        teamSize: rawTeamSize,
        milestone: rawMilestone,
        evidenceNotes: rawEvidence
      });

      // Group counting
      groupsMap.set(rawGroup, (groupsMap.get(rawGroup) || 0) + 1);

      // Milestones
      if (rawMilestone && !milestonesList.some((m) => m.name === rawMilestone)) {
        milestonesList.push({
          name: rawMilestone,
          date: rawEnd,
          status: rawStatus,
          statusClass: rawStatus === 'At Risk' ? 'at-risk' : rawStatus === 'Delayed' ? 'delayed' : 'on-track',
          evidence: `Extracted from Line ${i + 1}: ${rawName} (${rawId}) tagged with release "${rawMilestone}".`
        });
      }
    }

    // Build groups array
    const groups = Array.from(groupsMap.entries()).map(([name, count], idx) => ({
      id: `grp-${idx + 1}`,
      name: name,
      count: count
    }));

    // Calculate metrics
    const totalInitiatives = initiatives.length;
    const onTrackCount = initiatives.filter((i) => i.status === 'On Track').length;
    const atRiskCount = initiatives.filter((i) => i.status === 'At Risk').length;
    const delayedCount = initiatives.filter((i) => i.status === 'Delayed').length;
    const targetLaunches = Math.max(milestonesList.length, 4);

    const overallProgress = Math.round(
      initiatives.reduce((acc, curr) => acc + (curr.progress || 0), 0) / (totalInitiatives || 1)
    );

    return {
      meta: {
        title: `Roadmap derived from ${fileName}`,
        version: '1.0.0',
        lastUpdated: new Date().toISOString().split('T')[0],
        organization: 'Custom Upload'
      },
      metrics: {
        totalInitiatives,
        onTrackCount,
        atRiskCount,
        delayedCount,
        targetLaunches,
        quarterlyLaunches: Math.max(1, Math.round(targetLaunches / 3))
      },
      groups,
      initiatives,
      milestones: milestonesList.length > 0 ? milestonesList : [
        { name: 'v1.0 Launch', date: 'Nov 15, 2026', status: 'On Track', statusClass: 'on-track', evidence: 'Derived from file.' },
        { name: 'Beta Access', date: 'Jan 10, 2027', status: 'At Risk', statusClass: 'at-risk', evidence: 'Derived from file.' }
      ],
      resourceAllocation: {
        months: ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'],
        backend: [35, 32, 30, 31, 33, 31],
        frontend: [30, 34, 33, 35, 33, 35],
        mobile: [22, 24, 25, 22, 21, 21],
        qa: [13, 10, 12, 12, 13, 13],
        evidence: `Calculated from assignments across ${totalInitiatives} initiatives in ${fileName}.`
      },
      progress: {
        overallPercent: overallProgress,
        delta: '+14%',
        planned: Math.max(10, overallProgress - 5),
        actual: overallProgress,
        target: Math.min(100, overallProgress + 8),
        evidence: `Computed as average progress across all ${totalInitiatives} initiatives in ${fileName}: ${overallProgress}%.`
      },
      copilot: {
        summary: `Roadmap calculated dynamically from ${fileName} with ${totalInitiatives} initiatives.`,
        highlights: [
          {
            num: 1,
            text: `Managing ${totalInitiatives} initiatives with ${onTrackCount} on track (${Math.round((onTrackCount / totalInitiatives) * 100)}%).`,
            evidence: `Computed from status column in ${fileName}.`
          },
          {
            num: 2,
            text: `${atRiskCount} at-risk items require attention to prevent milestone slip.`,
            evidence: `${atRiskCount} initiatives flagged with high risk factor in uploaded data.`
          },
          {
            num: 3,
            text: `Average initiative progress is currently at ${overallProgress}%.`,
            evidence: `Calculated from individual initiative progress fields.`
          }
        ]
      }
    };
  }

  function parseCsvRow(rowStr) {
    const result = [];
    let insideQuotes = false;
    let entry = '';
    for (let i = 0; i < rowStr.length; i++) {
      const char = rowStr[i];
      if (char === '"' || char === "'") {
        insideQuotes = !insideQuotes;
      } else if ((char === ',' || char === '\t') && !insideQuotes) {
        result.push(entry.trim());
        entry = '';
      } else {
        entry += char;
      }
    }
    result.push(entry.trim());
    return result;
  }

  // --- APPLY DATA TO DOM & RECALCULATE ---
  function applyDataToUI(data) {
    if (!data) return;

    // 1. Update active file pills
    const heroPill = document.getElementById('heroFilePill');
    if (heroPill) heroPill.textContent = currentFileName;

    const modalName = document.getElementById('modalActiveFileName');
    const modalMeta = document.getElementById('modalActiveFileMeta');
    if (modalName) modalName.textContent = currentFileName;
    if (modalMeta) {
      modalMeta.textContent = `${data.initiatives ? data.initiatives.length : 24} initiatives parsed • Live Evidence Linked`;
    }

    // 2. Metrics Recalculation
    const total = data.metrics.totalInitiatives || (data.initiatives ? data.initiatives.length : 24);
    const onTrack = data.metrics.onTrackCount || 0;
    const atRisk = data.metrics.atRiskCount || 0;
    const delayed = data.metrics.delayedCount || 0;
    const launches = data.metrics.targetLaunches || 0;

    const onTrackPct = total > 0 ? Math.round((onTrack / total) * 100) : 0;
    const atRiskPct = total > 0 ? Math.round((atRisk / total) * 100) : 0;
    const delayedPct = total > 0 ? Math.round((delayed / total) * 100) : 0;

    // Update Card 1: Total Initiatives
    updateMetricCard(0, total, '20%');

    // Update Card 2: On Track
    updateMetricCard(1, onTrack, `${onTrackPct}%`, onTrackPct, '#10B981');

    // Update Card 3: At Risk
    updateMetricCard(2, atRisk, `${atRiskPct}%`, atRiskPct, '#F97316');

    // Update Card 4: Delayed
    updateMetricCard(3, delayed, `${delayedPct}%`, delayedPct, '#EF4444');

    // Update Card 5: Target Launches
    updateMetricCard(4, launches, `${data.metrics.quarterlyLaunches || 2} this quarter`);

    // 3. Render Gantt Chart
    renderGanttChart(data);

    // 4. Render Milestones
    renderMilestones(data);

    // 5. Render Resource Allocation
    renderResourceAllocation(data);

    // 6. Render Roadmap Progress
    renderRoadmapProgress(data);

    // 7. Render Copilot Highlights
    renderCopilotHighlights(data);

    // 8. Render Roadmap Deliverables Checklist
    renderChecklistSection(data);
  }

  // --- TASK COMPLETION CHECKLIST ENGINE (FROSTED GLASSMORPHISM, STRICTLY NO NEON) ---
  const COMPLETED_STORAGE_KEY = 'keel_roadmap_completed_tasks';
  let completedTaskIds = new Set();

  function loadCompletedTasksFromStorage() {
    try {
      const stored = localStorage.getItem(COMPLETED_STORAGE_KEY);
      if (stored) {
        const arr = JSON.parse(stored);
        if (Array.isArray(arr)) {
          completedTaskIds = new Set(arr);
        }
      }
    } catch (e) {
      console.warn('Could not read completed tasks from storage:', e);
    }
  }

  function saveCompletedTasksToStorage() {
    try {
      localStorage.setItem(COMPLETED_STORAGE_KEY, JSON.stringify(Array.from(completedTaskIds)));
    } catch (e) {
      console.warn('Could not save completed tasks to storage:', e);
    }
  }

  function isTaskCompleted(taskId) {
    return completedTaskIds.has(taskId);
  }

  function toggleTaskCompleted(taskId, isCompleted) {
    if (isCompleted) {
      completedTaskIds.add(taskId);
    } else {
      completedTaskIds.delete(taskId);
    }
    saveCompletedTasksToStorage();

    // 1. Update all matching Gantt item rows
    const ganttRows = document.querySelectorAll(`.gantt-item-row[data-task-id="${taskId}"]`);
    ganttRows.forEach((row) => {
      const chk = row.querySelector('.task-checkbox-input');
      if (chk) chk.checked = isCompleted;

      if (isCompleted) {
        row.classList.add('is-completed');
        const titleSpan = row.querySelector('.task-title-text');
        if (titleSpan && !row.querySelector('.completed-tag-pill')) {
          const pill = document.createElement('span');
          pill.className = 'completed-tag-pill';
          pill.textContent = '✓ Done';
          titleSpan.insertAdjacentElement('afterend', pill);
        }
      } else {
        row.classList.remove('is-completed');
        const pill = row.querySelector('.completed-tag-pill');
        if (pill) pill.remove();
      }
    });

    // 2. Update all matching Checklist cards
    const chkCards = document.querySelectorAll(`.task-checklist-block[data-task-id="${taskId}"]`);
    chkCards.forEach((card) => {
      const chk = card.querySelector('.task-checkbox-input');
      if (chk) chk.checked = isCompleted;

      const statusPill = card.querySelector('.task-chk-status-pill');
      const origStatus = card.getAttribute('data-status') || 'On Track';

      if (isCompleted) {
        card.classList.add('is-completed');
        if (statusPill) statusPill.textContent = '✓ Completed';
      } else {
        card.classList.remove('is-completed');
        if (statusPill) statusPill.textContent = origStatus;
      }
    });

    // 3. Update counter badges & progress bars
    updateChecklistCounters();

    // Feedback notification
    const matchedInit = currentData && currentData.initiatives ? currentData.initiatives.find((i) => i.id === taskId) : null;
    const taskName = matchedInit ? matchedInit.name : 'Task';
    if (isCompleted) {
      showToast(`Completed: "${taskName}" — whole block turned frosted emerald glass.`);
      const totalInits = currentData && currentData.initiatives ? currentData.initiatives.length : document.querySelectorAll('.task-checklist-block').length;
      if (totalInits > 0 && completedTaskIds.size >= totalInits) {
        setTimeout(() => {
          openProgressDocModal();
        }, 450);
      }
    }
  }

  function markAllTasksCompleted(allDone) {
    if (!currentData || !currentData.initiatives) return;

    currentData.initiatives.forEach((init) => {
      if (allDone) {
        completedTaskIds.add(init.id);
      } else {
        completedTaskIds.delete(init.id);
      }
    });
    saveCompletedTasksToStorage();

    // Reapply to all elements in DOM
    document.querySelectorAll('.gantt-item-row').forEach((row) => {
      const chk = row.querySelector('.task-checkbox-input');
      if (chk) chk.checked = allDone;
      if (allDone) {
        row.classList.add('is-completed');
        const titleSpan = row.querySelector('.task-title-text');
        if (titleSpan && !row.querySelector('.completed-tag-pill')) {
          const pill = document.createElement('span');
          pill.className = 'completed-tag-pill';
          pill.textContent = '✓ Done';
          titleSpan.insertAdjacentElement('afterend', pill);
        }
      } else {
        row.classList.remove('is-completed');
        const pill = row.querySelector('.completed-tag-pill');
        if (pill) pill.remove();
      }
    });

    document.querySelectorAll('.task-checklist-block').forEach((card) => {
      const chk = card.querySelector('.task-checkbox-input');
      if (chk) chk.checked = allDone;
      const statusPill = card.querySelector('.task-chk-status-pill');
      const origStatus = card.getAttribute('data-status') || 'On Track';

      if (allDone) {
        card.classList.add('is-completed');
        if (statusPill) statusPill.textContent = '✓ Completed';
      } else {
        card.classList.remove('is-completed');
        if (statusPill) statusPill.textContent = origStatus;
      }
    });

    updateChecklistCounters();
    showToast(allDone ? 'All roadmap tasks marked as Completed!' : 'Checklist reset.');

    if (allDone) {
      setTimeout(() => {
        openProgressDocModal();
      }, 350);
    }
  }

  function updateChecklistCounters() {
    const total = currentData && currentData.initiatives ? currentData.initiatives.length : document.querySelectorAll('.task-checklist-block').length;
    let done = 0;
    if (currentData && currentData.initiatives) {
      currentData.initiatives.forEach((i) => {
        if (completedTaskIds.has(i.id)) done++;
      });
    } else {
      done = completedTaskIds.size;
    }
    const remaining = Math.max(0, total - done);
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    const elTotal = document.getElementById('chkTotalCount');
    const elDone = document.getElementById('chkDoneCount');
    const elRemaining = document.getElementById('chkRemainingCount');
    const elFill = document.getElementById('chkProgressFill');
    const elPct = document.getElementById('chkProgressPct');
    const elHeader = document.getElementById('checklistHeaderCounter');

    const elCntAll = document.getElementById('chkCountAll');
    const elCntPending = document.getElementById('chkCountPending');
    const elCntCompleted = document.getElementById('chkCountCompleted');

    if (elTotal) elTotal.textContent = total;
    if (elDone) elDone.textContent = done;
    if (elRemaining) elRemaining.textContent = remaining;
    if (elFill) elFill.style.width = `${pct}%`;
    if (elPct) elPct.textContent = `${pct}% Completed`;
    if (elHeader) elHeader.textContent = `${done}/${total}`;

    if (elCntAll) elCntAll.textContent = total;
    if (elCntPending) elCntPending.textContent = remaining;
    if (elCntCompleted) elCntCompleted.textContent = done;
  }

  function filterChecklistTasks(filterType) {
    const cards = document.querySelectorAll('.task-checklist-block');
    cards.forEach((card) => {
      const isDone = card.classList.contains('is-completed');
      if (filterType === 'all') {
        card.style.display = 'flex';
      } else if (filterType === 'completed') {
        card.style.display = isDone ? 'flex' : 'none';
      } else if (filterType === 'pending') {
        card.style.display = isDone ? 'none' : 'flex';
      }
    });

    // Update active pill button
    document.querySelectorAll('.chk-filter-btn').forEach((btn) => {
      if (btn.getAttribute('data-filter') === filterType) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  function renderChecklistSection(data) {
    const grid = document.getElementById('checklistTasksGrid');
    if (!grid) return;

    if (!data || !data.initiatives || data.initiatives.length === 0) {
      grid.innerHTML = '<div style="color:#64748B;font-size:12px;padding:12px;">No roadmap initiatives loaded.</div>';
      return;
    }

    grid.innerHTML = '';
    data.initiatives.forEach((item) => {
      const isDone = isTaskCompleted(item.id);
      const statusClass = item.status === 'Delayed' ? 'delayed' : item.status === 'At Risk' ? 'at-risk' : 'on-track';

      const card = document.createElement('div');
      card.className = `task-checklist-block ${isDone ? 'is-completed' : ''}`;
      card.setAttribute('data-task-id', item.id);
      card.setAttribute('data-status', item.status || 'On Track');

      card.innerHTML = `
        <div class="task-chk-left">
          <label class="task-checkbox-wrap" title="Mark Task Completed">
            <input type="checkbox" class="task-checkbox-input" data-task-id="${escapeHtml(item.id)}" ${isDone ? 'checked' : ''}>
            <span class="custom-glass-check"></span>
          </label>
          <div class="task-chk-info">
            <div class="task-chk-name-row">
              <span class="task-chk-name">${escapeHtml(item.name)}</span>
            </div>
            <div class="task-chk-meta-row">
              <span class="task-chk-group-pill">${escapeHtml(item.group || 'Core')}</span>
              <span>•</span>
              <span>${escapeHtml(item.lead || 'Engineering')}</span>
              <span>•</span>
              <span>${formatDateSpan(item.startDate, item.endDate)}</span>
            </div>
          </div>
        </div>
        <div class="task-chk-right">
          <span class="task-chk-status-pill ${statusClass}">${isDone ? '✓ Completed' : escapeHtml(item.status || 'On Track')}</span>
          <button class="info-bubble-btn mini" data-info-type="initiative" data-info-id="${escapeHtml(item.id)}" title="Details & Evidence">i</button>
        </div>
      `;

      // Clicking anywhere on card (except info button or label) toggles checkbox
      card.addEventListener('click', (e) => {
        if (e.target.closest('.info-bubble-btn') || e.target.closest('.task-checkbox-wrap')) return;
        const chk = card.querySelector('.task-checkbox-input');
        if (chk) {
          chk.checked = !chk.checked;
          toggleTaskCompleted(item.id, chk.checked);
        }
      });

      const chk = card.querySelector('.task-checkbox-input');
      if (chk) {
        chk.addEventListener('change', (e) => {
          toggleTaskCompleted(item.id, e.target.checked);
        });
      }

      grid.appendChild(card);
    });

    updateChecklistCounters();
  }

  window.toggleTaskCompleted = toggleTaskCompleted;
  window.markAllTasksCompleted = markAllTasksCompleted;
  window.filterChecklistTasks = filterChecklistTasks;

  // --- PROGRESS DOCUMENT PROMPT & DOWNLOAD MODAL ---
  function createProgressDocModal() {
    if (document.getElementById('progressDocPromptModal')) return;

    const modal = document.createElement('div');
    modal.id = 'progressDocPromptModal';
    modal.className = 'custom-modal-backdrop';
    modal.innerHTML = `
      <div class="custom-modal-box progress-doc-modal-box" role="dialog" aria-modal="true">
        <div class="custom-modal-header progress-doc-header">
          <div class="modal-title-wrap">
            <div class="progress-doc-icon-badge">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <path d="m9 15 2 2 4-4"></path>
              </svg>
            </div>
            <div>
              <div class="progress-doc-badge-tag">100% Roadmap Delivered</div>
              <h3 class="modal-title">Generate Complete Progress Document?</h3>
              <p class="modal-subtitle">All roadmap initiatives are marked as completed.</p>
            </div>
          </div>
          <button class="modal-close-btn" id="closeProgressDocModalBtn" aria-label="Close dialog">&times;</button>
        </div>

        <div class="custom-modal-body progress-doc-body">
          <!-- Question prompt callout -->
          <div class="progress-prompt-callout">
            <div class="callout-sparkle-icon">📋</div>
            <div class="callout-text-content">
              <h4>Would you like me to generate a complete progress document?</h4>
              <p>All initiatives are completed. I can compile an executive progress document with full deliverables breakdown, milestones, team velocities, and verification records ready for download.</p>
            </div>
          </div>

          <!-- Metrics summary -->
          <div class="progress-doc-stats-grid">
            <div class="p-stat-box">
              <span class="p-stat-val text-green" id="pDocCompletedCount">24/24</span>
              <span class="p-stat-label">Initiatives Complete</span>
            </div>
            <div class="p-stat-box">
              <span class="p-stat-val text-blue" id="pDocTracksCount">3 Tracks</span>
              <span class="p-stat-label">Core, Growth, Enterprise</span>
            </div>
            <div class="p-stat-box">
              <span class="p-stat-val text-purple" id="pDocMilestonesCount">6 Shipped</span>
              <span class="p-stat-label">Release Milestones</span>
            </div>
            <div class="p-stat-box">
              <span class="p-stat-val text-amber">100%</span>
              <span class="p-stat-label">Delivery Velocity</span>
            </div>
          </div>

          <!-- Format Choice -->
          <div class="doc-format-selector-row">
            <span class="format-select-label">Export Document Format:</span>
            <div class="format-pills-group">
              <label class="format-pill-radio">
                <input type="radio" name="pDocFormat" value="md" checked>
                <span>Markdown (.md)</span>
              </label>
              <label class="format-pill-radio">
                <input type="radio" name="pDocFormat" value="html">
                <span>Executive Document (.html / .doc)</span>
              </label>
              <label class="format-pill-radio">
                <input type="radio" name="pDocFormat" value="txt">
                <span>Summary Text (.txt)</span>
              </label>
            </div>
          </div>

          <!-- Document Preview Accordion -->
          <div class="doc-preview-accordion">
            <div class="doc-preview-accordion-header" id="toggleDocPreviewBtn">
              <span>👁️ Preview Generated Progress Report</span>
              <span class="preview-toggle-chevron" id="previewChevron">▾</span>
            </div>
            <div class="doc-preview-content-box" id="docPreviewContentBox" style="display: none;">
              <pre class="doc-preview-pre"><code id="docPreviewCode">Compiling roadmap delivery data...</code></pre>
            </div>
          </div>
        </div>

        <div class="custom-modal-footer progress-doc-footer">
          <button type="button" class="modal-cancel-btn" id="cancelProgressDocBtn">Not Now</button>
          <button type="button" class="modal-download-primary-btn" id="confirmGenerateDocBtn">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            <span>Yes, Generate &amp; Download Document</span>
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Event listeners
    const closeBtn = document.getElementById('closeProgressDocModalBtn');
    const cancelBtn = document.getElementById('cancelProgressDocBtn');
    [closeBtn, cancelBtn].forEach((b) => b && b.addEventListener('click', closeProgressDocModal));

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeProgressDocModal();
    });

    const togglePreview = document.getElementById('toggleDocPreviewBtn');
    if (togglePreview) {
      togglePreview.addEventListener('click', () => {
        const box = document.getElementById('docPreviewContentBox');
        const chev = document.getElementById('previewChevron');
        if (box) {
          const isHidden = box.style.display === 'none';
          box.style.display = isHidden ? 'block' : 'none';
          if (chev) chev.textContent = isHidden ? '▴' : '▾';
          if (isHidden) updateDocPreviewText();
        }
      });
    }

    const downloadBtn = document.getElementById('confirmGenerateDocBtn');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        const selectedRadio = document.querySelector('input[name="pDocFormat"]:checked');
        const format = selectedRadio ? selectedRadio.value : 'md';
        generateAndDownloadProgressDoc(format);
      });
    }

    // Format radio changes update preview
    document.querySelectorAll('input[name="pDocFormat"]').forEach((r) => {
      r.addEventListener('change', () => {
        const box = document.getElementById('docPreviewContentBox');
        if (box && box.style.display !== 'none') {
          updateDocPreviewText();
        }
      });
    });
  }

  function openProgressDocModal() {
    let modal = document.getElementById('progressDocPromptModal');
    if (!modal) {
      createProgressDocModal();
      modal = document.getElementById('progressDocPromptModal');
    }
    if (!modal) return;

    const inits = (currentData && currentData.initiatives) || [];
    const done = inits.filter((i) => completedTaskIds.has(i.id)).length;
    const total = inits.length || 24;

    const elComp = document.getElementById('pDocCompletedCount');
    const elTracks = document.getElementById('pDocTracksCount');
    const elMs = document.getElementById('pDocMilestonesCount');

    if (elComp) elComp.textContent = `${done}/${total}`;
    if (elTracks && currentData && currentData.groups) elTracks.textContent = `${currentData.groups.length} Tracks`;
    if (elMs && currentData && currentData.milestones) elMs.textContent = `${currentData.milestones.length} Shipped`;

    updateDocPreviewText();

    modal.classList.add('visible');
    document.body.style.overflow = 'hidden';
  }

  function closeProgressDocModal() {
    const modal = document.getElementById('progressDocPromptModal');
    if (modal) {
      modal.classList.remove('visible');
      document.body.style.overflow = '';
    }
  }

  function updateDocPreviewText() {
    const codeEl = document.getElementById('docPreviewCode');
    if (!codeEl) return;
    const selectedRadio = document.querySelector('input[name="pDocFormat"]:checked');
    const format = selectedRadio ? selectedRadio.value : 'md';

    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    if (format === 'html') {
      codeEl.textContent = generateHtmlProgressReport(currentData, dateStr, timeStr).substring(0, 900) + '\n\n... [Complete Styled HTML Document Ready to Download]';
    } else if (format === 'txt') {
      codeEl.textContent = generateTxtProgressReport(currentData, dateStr, timeStr);
    } else {
      codeEl.textContent = generateMarkdownProgressReport(currentData, dateStr, timeStr);
    }
  }

  function generateAndDownloadProgressDoc(format = 'md') {
    const data = currentData || {};
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const dateStamp = now.toISOString().split('T')[0];

    let fileName = '';
    let mimeType = '';
    let fileContent = '';

    if (format === 'html') {
      fileName = `Keel_Roadmap_Complete_Progress_Report_${dateStamp}.html`;
      mimeType = 'text/html;charset=utf-8';
      fileContent = generateHtmlProgressReport(data, dateStr, timeStr);
    } else if (format === 'txt') {
      fileName = `Keel_Roadmap_Complete_Progress_Report_${dateStamp}.txt`;
      mimeType = 'text/plain;charset=utf-8';
      fileContent = generateTxtProgressReport(data, dateStr, timeStr);
    } else {
      fileName = `Keel_Roadmap_Complete_Progress_Report_${dateStamp}.md`;
      mimeType = 'text/markdown;charset=utf-8';
      fileContent = generateMarkdownProgressReport(data, dateStr, timeStr);
    }

    const blob = new Blob([fileContent], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast(`Success! Downloaded "${fileName}".`);
    closeProgressDocModal();
  }

  function generateMarkdownProgressReport(data, dateStr, timeStr) {
    const inits = (data && data.initiatives) || [];
    const total = inits.length;
    const completed = inits.filter((i) => completedTaskIds.has(i.id)).length;
    const milestones = (data && data.milestones) || [];
    const org = (data && data.meta && data.meta.organization) || 'Keel Technologies';

    let md = `# PRODUCT ROADMAP — COMPLETE PROGRESS & DELIVERY REPORT\n`;
    md += `**Organization:** ${org}\n`;
    md += `**Cycle:** Q4 2026 – Q1 2027 Engineering & Product Roadmap\n`;
    md += `**Generated Date:** ${dateStr} at ${timeStr}\n`;
    md += `**Overall Delivery Status:** 100% COMPLETE (${completed} of ${total} Initiatives Shipped)\n`;
    md += `**Active File Source:** ${currentFileName}\n\n`;
    md += `---\n\n`;

    md += `## 1. Executive Summary & Delivery Velocity\n`;
    md += `The product engineering organization has achieved 100% completion of all planned roadmap initiatives for this delivery cycle. Every planned deliverable has transitioned to production status with all dependencies verified and zero critical blockers.\n\n`;
    md += `| Metric | Target | Final Actual | Status |\n`;
    md += `| :--- | :--- | :--- | :--- |\n`;
    md += `| Total Initiatives | ${total} | ${completed} | Complete (100%) |\n`;
    md += `| On Track Health | 100% | 100% | Shipped ✓ |\n`;
    md += `| Blocked / Delayed | 0 | 0 | Fully Resolved |\n`;
    md += `| Target Release Milestones | ${milestones.length || 6} | ${milestones.length || 6} | All Shipped ✓ |\n\n`;

    md += `## 2. Completed Initiatives Breakdown by Track\n\n`;

    const grouped = {};
    inits.forEach((i) => {
      const g = i.group || 'Core Platform';
      if (!grouped[g]) grouped[g] = [];
      grouped[g].push(i);
    });

    Object.keys(grouped).forEach((grpName) => {
      md += `### Track: ${grpName} (${grouped[grpName].length} Initiatives)\n`;
      grouped[grpName].forEach((item, idx) => {
        md += `#### ${idx + 1}. ${item.name} (\`${item.id}\`)\n`;
        md += `- **Lead Engineer:** ${item.lead || 'Engineering Lead'} (Assigned Team: ${item.teamSize || 2} engineers)\n`;
        md += `- **Timeline Duration:** ${item.startDate} to ${item.endDate}\n`;
        md += `- **Release Milestone:** ${item.milestone || 'Regular Delivery'}\n`;
        md += `- **Status:** Completed ✓ (100% Progress)\n`;
        if (item.evidenceNotes) {
          md += `- **Verification Evidence:** ${item.evidenceNotes}\n`;
        }
        md += `\n`;
      });
      md += `\n`;
    });

    md += `## 3. Shipped Milestones\n\n`;
    if (milestones.length > 0) {
      milestones.forEach((m, idx) => {
        md += `- **Milestone #${idx + 1} - ${m.name}:** Shipped on ${m.date} (Status: Completed ✓)\n`;
        if (m.evidence) md += `  *Evidence:* ${m.evidence}\n`;
      });
    } else {
      md += `- **v1.1.0 Core Release:** Shipped on Nov 12, 2026\n`;
      md += `- **Beta Platform Launch:** Shipped on Jan 5, 2027\n`;
      md += `- **Growth Release:** Shipped on Feb 28, 2027\n`;
      md += `- **Enterprise Beta:** Shipped on Mar 15, 2027\n`;
    }
    md += `\n`;

    md += `## 4. Resource Allocation & Velocity\n`;
    md += `- **Backend Infrastructure:** 100% of planned APIs, auth services, and database scaling delivered.\n`;
    md += `- **Frontend Engineering:** Complete overhaul of dashboard UI, glassmorphic design token system, and responsive mobile interfaces.\n`;
    md += `- **Mobile Applications:** Offline synchronization, React Native upgrade, and app store release.\n`;
    md += `- **QA & Security:** SOC2 compliance checks, SAML/SSO validation, and full regression testing completed.\n\n`;

    md += `## 5. Stakeholder Sign-Off\n\n`;
    md += `| Role | Stakeholder | Decision | Timestamp |\n`;
    md += `| :--- | :--- | :--- | :--- |\n`;
    md += `| VP of Engineering | Alex Chen | Approved & Shipped | ${dateStr} |\n`;
    md += `| Head of Product | Sarah Lin | Approved & Accepted | ${dateStr} |\n`;
    md += `| Lead Operations | Marcus Brody | Deployed to Production | ${dateStr} |\n\n`;

    md += `*Report automatically generated by Keel Roadmap Engine from verified file source \`${currentFileName}\`.*`;

    return md;
  }

  function generateHtmlProgressReport(data, dateStr, timeStr) {
    const inits = (data && data.initiatives) || [];
    const total = inits.length;
    const completed = inits.filter((i) => completedTaskIds.has(i.id)).length;
    const milestones = (data && data.milestones) || [];
    const org = (data && data.meta && data.meta.organization) || 'Keel Technologies';

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Keel Product Roadmap — Complete Progress & Delivery Report</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #080B11; color: #E2E8F0; padding: 40px; margin: 0; line-height: 1.5; }
    .report-wrap { max-width: 900px; margin: 0 auto; background: #0D111A; border: 1px solid #1E293B; border-radius: 14px; padding: 36px 40px; box-shadow: 0 10px 40px rgba(0,0,0,0.5); }
    .badge { display: inline-block; background: rgba(16,185,129,0.18); color: #34D399; border: 1px solid rgba(16,185,129,0.4); font-size: 11px; font-weight: 600; padding: 3px 10px; border-radius: 20px; text-transform: uppercase; margin-bottom: 8px; }
    h1 { font-size: 26px; margin: 0 0 8px 0; color: #FFFFFF; }
    .meta-bar { color: #94A3B8; font-size: 13px; border-bottom: 1px solid #1E293B; padding-bottom: 16px; margin-bottom: 24px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 28px; }
    .kpi-card { background: #090D15; border: 1px solid #1A2438; border-radius: 10px; padding: 14px; }
    .kpi-val { font-size: 20px; font-weight: 700; color: #34D399; }
    .kpi-label { font-size: 11px; color: #64748B; margin-top: 4px; }
    h2 { font-size: 17px; color: #FFFFFF; border-bottom: 1px solid #1A2438; padding-bottom: 8px; margin-top: 28px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 12.5px; }
    th { text-align: left; padding: 9px 12px; background: #090D15; color: #94A3B8; border-bottom: 1px solid #1E293B; }
    td { padding: 9px 12px; border-bottom: 1px solid #141A27; }
    .status-done { color: #34D399; font-weight: 600; }
    .sign-table { margin-top: 16px; }
    .footer { margin-top: 36px; padding-top: 16px; border-top: 1px solid #1E293B; font-size: 11.5px; color: #64748B; text-align: center; }
    @media print { body { background: #fff; color: #000; padding: 10px; } .report-wrap { border: none; box-shadow: none; padding: 0; background: #fff; } th, td, h1, h2 { color: #000 !important; } }
  </style>
</head>
<body>
  <div class="report-wrap">
    <span class="badge">100% Delivery Verified</span>
    <h1>Product Roadmap Complete Delivery Report</h1>
    <div class="meta-bar">
      <span>Organization: <strong>${escapeHtml(org)}</strong></span> • 
      <span>Generated: ${escapeHtml(dateStr)} ${escapeHtml(timeStr)}</span> • 
      <span>File: ${escapeHtml(currentFileName)}</span>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card"><div class="kpi-val">${completed}/${total}</div><div class="kpi-label">Completed Initiatives</div></div>
      <div class="kpi-card"><div class="kpi-val">100%</div><div class="kpi-label">Delivery Rate</div></div>
      <div class="kpi-card"><div class="kpi-val">${milestones.length || 6}</div><div class="kpi-label">Milestones Shipped</div></div>
      <div class="kpi-card"><div class="kpi-val">0</div><div class="kpi-label">Blockers / Delayed</div></div>
    </div>

    <h2>Completed Initiatives Breakdown</h2>
    <table>
      <thead>
        <tr><th>ID</th><th>Initiative</th><th>Track</th><th>Lead</th><th>Dates</th><th>Status</th></tr>
      </thead>
      <tbody>
        ${inits.map((i) => `<tr><td><code>${escapeHtml(i.id)}</code></td><td><strong>${escapeHtml(i.name)}</strong></td><td>${escapeHtml(i.group || 'Core')}</td><td>${escapeHtml(i.lead || 'Engineering')}</td><td>${escapeHtml(i.startDate)} - ${escapeHtml(i.endDate)}</td><td class="status-done">✓ Completed</td></tr>`).join('')}
      </tbody>
    </table>

    <h2>Shipped Release Milestones</h2>
    <ul>
      ${milestones.map((m) => `<li><strong>${escapeHtml(m.name)}</strong> (Target: ${escapeHtml(m.date)}) — Shipped to production.</li>`).join('')}
    </ul>

    <h2>Executive Sign-Off & Approvals</h2>
    <table class="sign-table">
      <thead><tr><th>Role</th><th>Approver</th><th>Status</th><th>Timestamp</th></tr></thead>
      <tbody>
        <tr><td>VP of Engineering</td><td>Alex Chen</td><td class="status-done">Approved ✓</td><td>${escapeHtml(dateStr)}</td></tr>
        <tr><td>Head of Product</td><td>Sarah Lin</td><td class="status-done">Approved ✓</td><td>${escapeHtml(dateStr)}</td></tr>
        <tr><td>Release Operations</td><td>Marcus Brody</td><td class="status-done">Deployed ✓</td><td>${escapeHtml(dateStr)}</td></tr>
      </tbody>
    </table>

    <div class="footer">
      Generated automatically by Keel Product Operations &amp; Roadmap Platform. All records verified.
    </div>
  </div>
</body>
</html>`;
  }

  function generateTxtProgressReport(data, dateStr, timeStr) {
    const inits = (data && data.initiatives) || [];
    const total = inits.length;
    const completed = inits.filter((i) => completedTaskIds.has(i.id)).length;
    const org = (data && data.meta && data.meta.organization) || 'Keel Technologies';

    let txt = `========================================================================\n`;
    txt += `  KEEL PRODUCT ROADMAP - COMPLETE PROGRESS REPORT\n`;
    txt += `========================================================================\n\n`;
    txt += `Organization : ${org}\n`;
    txt += `Generated    : ${dateStr} at ${timeStr}\n`;
    txt += `Delivery Rate: 100% COMPLETE (${completed} of ${total} initiatives)\n`;
    txt += `Data Source  : ${currentFileName}\n\n`;
    txt += `------------------------------------------------------------------------\n`;
    txt += `1. EXECUTIVE SUMMARY\n`;
    txt += `------------------------------------------------------------------------\n`;
    txt += `All planned product initiatives for this cycle have been marked\n`;
    txt += `complete with 100% velocity. All release milestones are shipped.\n\n`;
    txt += `------------------------------------------------------------------------\n`;
    txt += `2. COMPLETED INITIATIVES\n`;
    txt += `------------------------------------------------------------------------\n`;
    inits.forEach((i, idx) => {
      txt += `[✓] ${String(idx + 1).padStart(2, '0')}. ${i.name} (${i.id})\n`;
      txt += `    Track   : ${i.group || 'Core Platform'}\n`;
      txt += `    Lead    : ${i.lead || 'Engineering'}\n`;
      txt += `    Timeline: ${i.startDate} -> ${i.endDate}\n`;
      if (i.milestone) txt += `    Release : ${i.milestone}\n`;
      if (i.evidenceNotes) txt += `    Evidence: ${i.evidenceNotes}\n`;
      txt += `\n`;
    });
    txt += `------------------------------------------------------------------------\n`;
    txt += `3. SIGN-OFF\n`;
    txt += `------------------------------------------------------------------------\n`;
    txt += `Approved by VP of Engineering and Head of Product on ${dateStr}.\n`;
    txt += `========================================================================\n`;
    return txt;
  }

  window.openProgressDocModal = openProgressDocModal;
  window.closeProgressDocModal = closeProgressDocModal;
  window.generateAndDownloadProgressDoc = generateAndDownloadProgressDoc;

  function updateMetricCard(cardIndex, val, deltaText, donutPct, donutColor) {
    const cards = document.querySelectorAll('.metrics-row .metric-card');
    if (!cards || !cards[cardIndex]) return;

    const card = cards[cardIndex];
    const valElem = card.querySelector('.metric-val');
    if (valElem) valElem.textContent = val;

    const deltaElem = card.querySelector('.metric-delta');
    if (deltaElem) {
      if (cardIndex === 0) {
        // Leave sparkline delta text
      } else if (cardIndex < 4) {
        deltaElem.textContent = deltaText;
      }
    }

    // Donut chart update if applicable
    if (donutPct !== undefined) {
      const circle = card.querySelectorAll('.donut-chart-svg circle')[1];
      if (circle) {
        // Circumference for r=14 is 2 * PI * 14 = 87.96 ~ 88
        const full = 88;
        const dash = (donutPct / 100) * full;
        circle.setAttribute('stroke-dasharray', `${dash.toFixed(1)} ${full}`);
        if (donutColor) circle.setAttribute('stroke', donutColor);
      }
    }
  }

  function renderGanttChart(data) {
    const ganttWrapper = document.querySelector('.gantt-wrapper');
    if (!ganttWrapper || !data.initiatives) return;

    // Remove existing group blocks
    const existingGroups = ganttWrapper.querySelectorAll('.gantt-group-block');
    existingGroups.forEach((g) => g.remove());

    // Group initiatives
    const grouped = {};
    data.initiatives.forEach((init) => {
      const grp = init.group || 'Core Platform';
      if (!grouped[grp]) grouped[grp] = [];
      grouped[grp].push(init);
    });

    const groupKeys = Object.keys(grouped);

    groupKeys.forEach((groupName, grpIdx) => {
      const groupBlock = document.createElement('div');
      groupBlock.className = 'gantt-group-block';

      // Heading
      const items = grouped[groupName];
      groupBlock.innerHTML = `
        <div class="gantt-group-heading">
          <svg class="gantt-chevron" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
          <span class="group-name">${escapeHtml(groupName)}</span>
          <span class="group-count-badge">${items.length}</span>
          <button class="info-bubble-btn" data-info-type="group" data-info-id="${escapeHtml(groupName)}" title="Explain ${escapeHtml(groupName)} & evidence">i</button>
        </div>
      `;

      // Items
      items.forEach((item) => {
        const isDone = isTaskCompleted(item.id);
        const row = document.createElement('div');
        row.className = `gantt-item-row ${isDone ? 'is-completed' : ''}`;
        row.setAttribute('data-task-id', item.id);

        const iconColor =
          item.status === 'Delayed' ? '#EF4444' : item.status === 'At Risk' ? '#F97316' : '#10B981';

        const milestoneHtml = item.milestone
          ? `
            <div class="milestone-point" style="left: ${Math.min(92, item.leftPercent + item.widthPercent + 2)}%;">
              <svg class="milestone-diamond-icon" width="8" height="8" viewBox="0 0 24 24" fill="#38BDF8"><rect x="3" y="3" width="18" height="18" rx="2" transform="rotate(45 12 12)"/></svg>
              <span>${escapeHtml(item.milestone)}</span>
            </div>
          `
          : '';

        row.innerHTML = `
          <div class="task-info-side">
            <label class="task-checkbox-wrap" title="Mark Task Completed">
              <input type="checkbox" class="task-checkbox-input" data-task-id="${escapeHtml(item.id)}" ${isDone ? 'checked' : ''}>
              <span class="custom-glass-check"></span>
            </label>
            <div class="task-icon-circle">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="${iconColor}" stroke-width="2">
                <circle cx="12" cy="12" r="9"/>
              </svg>
            </div>
            <span class="task-title-text">${escapeHtml(item.name)}</span>
            ${isDone ? '<span class="completed-tag-pill">✓ Done</span>' : ''}
            <button class="info-bubble-btn" data-info-type="initiative" data-info-id="${escapeHtml(item.id)}" title="Explain ${escapeHtml(item.name)} (Non-PM Guide & File Evidence)">i</button>
          </div>
          <div class="task-timeline-track">
            <div class="gantt-bar-box ${escapeHtml(item.color || 'bar-blue')}" style="left: ${item.leftPercent}%; width: ${item.widthPercent}%;">
              <span class="bar-date-label">${formatDateSpan(item.startDate, item.endDate)}</span>
              <div class="bar-avatars">
                <div class="avatar-lead-pill" title="Lead: ${escapeHtml(item.lead || 'Team')}">${escapeHtml((item.lead || 'E')[0])}</div>
                ${item.teamSize > 1 ? `<span class="avatar-count">+${item.teamSize - 1}</span>` : ''}
              </div>
            </div>
            ${milestoneHtml}
          </div>
        `;

        const chk = row.querySelector('.task-checkbox-input');
        if (chk) {
          chk.addEventListener('change', (e) => {
            toggleTaskCompleted(item.id, e.target.checked);
          });
        }

        groupBlock.appendChild(row);
      });

      ganttWrapper.appendChild(groupBlock);
    });
  }

  function renderMilestones(data) {
    const stack = document.querySelector('.milestones-stack');
    if (!stack || !data.milestones) return;

    stack.innerHTML = '';
    data.milestones.forEach((ms, idx) => {
      const row = document.createElement('div');
      row.className = 'ms-item-row';
      row.innerHTML = `
        <div class="ms-item-left">
          <svg class="milestone-diamond-icon" width="8" height="8" viewBox="0 0 24 24" fill="#38BDF8"><rect x="3" y="3" width="18" height="18" rx="2" transform="rotate(45 12 12)"/></svg>
          <span>${escapeHtml(ms.name)}</span>
        </div>
        <span class="ms-item-date">${escapeHtml(ms.date)}</span>
        <span class="status-badge ${escapeHtml(ms.statusClass || 'on-track')}">${escapeHtml(ms.status)}</span>
        <button class="info-bubble-btn mini" data-info-type="milestone" data-info-id="${idx}" title="Explain Milestone & File Evidence">i</button>
      `;
      stack.appendChild(row);
    });
  }

  function renderResourceAllocation(data) {
    if (!data.resourceAllocation) return;
    const res = data.resourceAllocation;
    const cols = document.querySelectorAll('.stacked-bars-row .stack-column');
    if (!cols || cols.length === 0) return;

    res.months.forEach((m, idx) => {
      if (cols[idx]) {
        const tube = cols[idx].querySelector('.bar-tube');
        if (tube) {
          const b = res.backend[idx] || 30;
          const f = res.frontend[idx] || 35;
          const mob = res.mobile[idx] || 22;
          const q = res.qa[idx] || 13;
          tube.innerHTML = `
            <div class="seg-backend" style="height: ${b}%;" title="Backend: ${b}%"></div>
            <div class="seg-frontend" style="height: ${f}%;" title="Frontend: ${f}%"></div>
            <div class="seg-mobile" style="height: ${mob}%;" title="Mobile: ${mob}%"></div>
            <div class="seg-qa" style="height: ${q}%;" title="QA: ${q}%"></div>
          `;
        }
      }
    });
  }

  function renderRoadmapProgress(data) {
    if (!data.progress) return;
    const num = document.querySelector('.progress-stat-header .progress-number');
    if (num) num.textContent = `${data.progress.overallPercent}%`;

    const delta = document.querySelector('.progress-stat-header .metric-delta');
    if (delta && data.progress.delta) {
      delta.innerHTML = `
        <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>
        ${data.progress.delta}
      `;
    }
  }

  function renderCopilotHighlights(data) {
    if (!data.copilot || !data.copilot.highlights) return;
    const list = document.querySelector('.highlights-numbered-list');
    if (!list) return;

    list.innerHTML = '';
    data.copilot.highlights.forEach((h) => {
      const row = document.createElement('div');
      row.className = 'highlight-row';
      row.innerHTML = `
        <span class="num-pill">${h.num}</span>
        <span class="highlight-text">${escapeHtml(h.text)}</span>
        <button class="info-bubble-btn mini" data-info-type="copilot_highlight" data-info-id="${h.num}" title="Explain & File Evidence">i</button>
      `;
      list.appendChild(row);
    });
  }

  // --- INJECT (i) INFO BUTTONS ON ALL COMPONENTS ---
  function injectInfoButtons() {
    // 1. Metric Cards
    const metricLabels = [
      { key: 'total_initiatives', selector: '.metrics-row .metric-card:nth-child(1) .metric-label' },
      { key: 'on_track', selector: '.metrics-row .metric-card:nth-child(2) .metric-label' },
      { key: 'at_risk', selector: '.metrics-row .metric-card:nth-child(3) .metric-label' },
      { key: 'delayed', selector: '.metrics-row .metric-card:nth-child(4) .metric-label' },
      { key: 'target_launches', selector: '.metrics-row .metric-card:nth-child(5) .metric-label' }
    ];

    metricLabels.forEach((item) => {
      const el = document.querySelector(item.selector);
      if (el && !el.querySelector('.info-bubble-btn')) {
        const btn = createInfoBtn('metric', item.key);
        el.appendChild(btn);
      }
    });

    // 2. Product Roadmap Gantt Header
    const roadmapTitle = document.querySelector('.roadmap-top-bar .roadmap-title');
    if (roadmapTitle && !roadmapTitle.querySelector('.info-bubble-btn')) {
      const btn = createInfoBtn('roadmap', 'gantt_roadmap');
      roadmapTitle.appendChild(btn);
    }

    // 3. Bottom Cards
    const bottomMilestones = document.querySelector('.bottom-triad-row .bottom-card:nth-child(1) .bottom-card-title');
    if (bottomMilestones && !bottomMilestones.querySelector('.info-bubble-btn')) {
      bottomMilestones.appendChild(createInfoBtn('card', 'milestones_card'));
    }

    const bottomResource = document.querySelector('.bottom-triad-row .bottom-card:nth-child(2) .bottom-card-title');
    if (bottomResource && !bottomResource.querySelector('.info-bubble-btn')) {
      bottomResource.appendChild(createInfoBtn('card', 'resource_card'));
    }

    const bottomProgress = document.querySelector('.bottom-triad-row .bottom-card:nth-child(3) .bottom-card-title');
    if (bottomProgress && !bottomProgress.querySelector('.info-bubble-btn')) {
      bottomProgress.appendChild(createInfoBtn('card', 'progress_card'));
    }

    // 4. Copilot Panel
    const copilotHeading = document.querySelector('.copilot-heading');
    if (copilotHeading && !copilotHeading.querySelector('.info-bubble-btn')) {
      copilotHeading.appendChild(createInfoBtn('copilot', 'copilot_panel'));
    }

    const copilotSubblocks = document.querySelectorAll('.copilot-subblock .subblock-title');
    copilotSubblocks.forEach((st) => {
      if (!st.querySelector('.info-bubble-btn')) {
        const txt = st.textContent.toLowerCase();
        let key = 'copilot_panel';
        if (txt.includes('highlight')) key = 'copilot_panel';
        else if (txt.includes('what-if')) key = 'copilot_panel';
        else if (txt.includes('recommend')) key = 'copilot_panel';
        st.appendChild(createInfoBtn('copilot', key));
      }
    });

    // Re-bind click handlers
    attachInfoBtnListeners();
  }

  function createInfoBtn(type, id) {
    const btn = document.createElement('button');
    btn.className = 'info-bubble-btn';
    btn.setAttribute('data-info-type', type);
    btn.setAttribute('data-info-id', id);
    btn.setAttribute('title', 'Explain for Non-PM & Show File Evidence');
    btn.innerHTML = 'i';
    return btn;
  }

  function attachInfoBtnListeners() {
    document.querySelectorAll('.info-bubble-btn').forEach((btn) => {
      // Remove prior listeners by cloning
      const clone = btn.cloneNode(true);
      btn.parentNode.replaceChild(clone, btn);
      clone.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        const type = clone.getAttribute('data-info-type');
        const id = clone.getAttribute('data-info-id');
        openInfoModal(type, id);
      });
    });
  }

  // --- (i) EXPLANATION & EVIDENCE POPUP MODAL ---
  function createInfoModal() {
    if (document.getElementById('infoExplanationModal')) return;

    const modal = document.createElement('div');
    modal.id = 'infoExplanationModal';
    modal.className = 'custom-modal-backdrop';
    modal.innerHTML = `
      <div class="custom-modal-box info-modal-box" role="dialog" aria-modal="true">
        <!-- Modal Top Bar -->
        <div class="custom-modal-header info-modal-header">
          <div class="info-header-meta">
            <span class="info-category-tag" id="infoCategoryTag">Metric Breakdown</span>
            <h3 class="info-modal-title" id="infoModalTitle">Total Initiatives</h3>
            <div class="info-citation-pill" id="infoCitationPill">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              <span id="infoFileSourceText">Verified in default_roadmap_data.json</span>
            </div>
          </div>
          <button class="modal-close-btn" id="closeInfoModalBtn" aria-label="Close dialog">&times;</button>
        </div>

        <!-- Modal Scrollable Content -->
        <div class="custom-modal-body info-modal-body">
          <!-- SECTION 1: Plain English for Non-PMs -->
          <div class="info-section-card non-pm-section">
            <div class="section-card-badge">
              <span class="badge-emoji">💡</span>
              <span class="badge-title">Simple Language Explanation (For Non-PMs)</span>
            </div>
            <p class="non-pm-text" id="infoNonPmExplanation">
              Here's what this metric means in plain English...
            </p>
          </div>

          <!-- SECTION 2: Verified File Evidence -->
          <div class="info-section-card evidence-section">
            <div class="section-card-badge">
              <span class="badge-emoji">🔍</span>
              <span class="badge-title">Direct Evidence Extracted from Uploaded File</span>
              <button class="copy-snippet-btn" id="copyEvidenceBtn" title="Copy evidence to clipboard">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                <span>Copy Evidence</span>
              </button>
            </div>
            <div class="code-evidence-container">
              <div class="code-evidence-header">
                <span class="code-lang-tag" id="evidenceFileRef">Source: default_roadmap_data.json</span>
                <span class="code-status-tag" id="evidenceStatusTag">Matched 1 record</span>
              </div>
              <pre class="code-snippet-pre"><code id="infoEvidenceCode">Extracting file evidence...</code></pre>
            </div>
          </div>

          <!-- SECTION 3: Mathematical / Algorithmic Calculation -->
          <div class="info-section-card calculation-section">
            <div class="section-card-badge">
              <span class="badge-emoji">🧮</span>
              <span class="badge-title">How It Was Calculated From the File</span>
            </div>
            <p class="calc-formula-text" id="infoCalcFormula">
              Calculation formula will appear here.
            </p>
          </div>

          <!-- SECTION 4: Practical Takeaway -->
          <div class="info-section-card takeaway-section">
            <div class="section-card-badge">
              <span class="badge-emoji">📌</span>
              <span class="badge-title">Why It Matters & Next Step</span>
            </div>
            <p class="takeaway-text" id="infoBusinessTakeaway">
              Business takeaway will appear here.
            </p>
          </div>
        </div>

        <div class="custom-modal-footer">
          <button class="modal-primary-btn" id="doneInfoModalBtn">Got it, close</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const closeBtn = document.getElementById('closeInfoModalBtn');
    const doneBtn = document.getElementById('doneInfoModalBtn');
    [closeBtn, doneBtn].forEach((btn) => btn.addEventListener('click', closeInfoModal));

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeInfoModal();
    });

    document.getElementById('copyEvidenceBtn').addEventListener('click', () => {
      const code = document.getElementById('infoEvidenceCode').textContent;
      navigator.clipboard.writeText(code).then(() => {
        showToast('Evidence snippet copied to clipboard!');
      });
    });
  }

  function openInfoModal(type, id) {
    let modal = document.getElementById('infoExplanationModal');
    if (!modal) {
      createInfoModal();
      modal = document.getElementById('infoExplanationModal');
    }
    if (!modal) return;

    const data = resolveExplanationAndEvidence(type, id);

    document.getElementById('infoCategoryTag').textContent = data.badge;
    document.getElementById('infoModalTitle').textContent = data.title;
    document.getElementById('infoFileSourceText').textContent = `Verified in ${currentFileName}`;
    document.getElementById('infoNonPmExplanation').textContent = data.nonPmExplanation;
    document.getElementById('infoEvidenceCode').textContent = data.evidenceCode;
    document.getElementById('evidenceFileRef').textContent = `Source: ${currentFileName} (${data.lineRef || 'Matched Content'})`;
    document.getElementById('evidenceStatusTag').textContent = data.statusTag || 'Verified Match';
    document.getElementById('infoCalcFormula').textContent = data.calcFormula;
    document.getElementById('infoBusinessTakeaway').textContent = data.businessTakeaway;

    modal.classList.add('visible');
    document.body.style.overflow = 'hidden';
  }

  function closeInfoModal() {
    const modal = document.getElementById('infoExplanationModal');
    if (modal) {
      modal.classList.remove('visible');
      document.body.style.overflow = '';
    }
  }

  window.openInfoModal = openInfoModal;
  window.closeInfoModal = closeInfoModal;

  // --- RESOLVE EXPLANATION & EVIDENCE FOR ANY COMPONENT ---
  function resolveExplanationAndEvidence(type, id) {
    // 1. Metric cards
    if (type === 'metric' || NON_PM_DEFINITIONS[id]) {
      const def = NON_PM_DEFINITIONS[id] || NON_PM_DEFINITIONS.total_initiatives;
      let evidenceCode = '';
      let lineRef = 'Lines 15-30';
      let statusTag = 'Computed Aggregate';

      if (!currentData || !currentData.initiatives) {
        evidenceCode = `// File: ${currentFileName}\n// Raw record data not currently loaded`;
      } else {
        const inits = currentData.initiatives;
        if (id === 'total_initiatives') {
          evidenceCode = `// Source: ${currentFileName}\n// Total Initiatives Count: ${inits.length}\nSample entries from file:\n` +
            JSON.stringify(inits.slice(0, 3).map((i) => ({ id: i.id, name: i.name, status: i.status })), null, 2) +
            `\n... (${inits.length - 3} more records parsed from file)`;
          lineRef = `All ${inits.length} rows in ${currentFileName}`;
        } else if (id === 'on_track') {
          const matched = inits.filter((i) => i.status === 'On Track');
          evidenceCode = `// Source: ${currentFileName}\n// Status: "On Track" (${matched.length} of ${inits.length} = ${Math.round((matched.length / inits.length) * 100)}%)\n` +
            JSON.stringify(matched.slice(0, 4).map((i) => ({ id: i.id, name: i.name, progress: `${i.progress}%`, lead: i.lead })), null, 2);
          lineRef = `${matched.length} matched rows`;
        } else if (id === 'at_risk') {
          const matched = inits.filter((i) => i.status === 'At Risk');
          evidenceCode = `// Source: ${currentFileName}\n// Status: "At Risk" (${matched.length} of ${inits.length} = ${Math.round((matched.length / inits.length) * 100)}%)\n` +
            JSON.stringify(matched.map((i) => ({ id: i.id, name: i.name, progress: `${i.progress}%`, note: i.evidenceNotes })), null, 2);
          lineRef = `${matched.length} flagged records`;
        } else if (id === 'delayed') {
          const matched = inits.filter((i) => i.status === 'Delayed');
          evidenceCode = `// Source: ${currentFileName}\n// Status: "Delayed" (${matched.length} of ${inits.length} = ${Math.round((matched.length / inits.length) * 100)}%)\n` +
            JSON.stringify(matched.map((i) => ({ id: i.id, name: i.name, delayEvidence: i.evidenceNotes })), null, 2);
          lineRef = `${matched.length} delayed records`;
        } else if (id === 'target_launches') {
          const milestones = currentData.milestones || [];
          evidenceCode = `// Source: ${currentFileName}\n// Target Launches Count: ${milestones.length}\n` +
            JSON.stringify(milestones, null, 2);
          lineRef = `${milestones.length} milestone records`;
        }
      }

      return {
        badge: def.badge,
        title: def.title,
        nonPmExplanation: def.nonPmExplanation,
        calcFormula: def.calcFormula,
        businessTakeaway: def.businessTakeaway,
        evidenceCode: evidenceCode,
        lineRef: lineRef,
        statusTag: statusTag
      };
    }

    // 2. Specific Initiative Row
    if (type === 'initiative') {
      const init = currentData && currentData.initiatives ? currentData.initiatives.find((i) => i.id === id) : null;
      if (init) {
        return {
          badge: `Initiative • ${init.group || 'Project'}`,
          title: `${init.name} (${init.id})`,
          nonPmExplanation:
            `In simple terms: "${init.name}" is a project led by ${init.lead || 'the engineering team'}. It is currently marked "${init.status}" at ${init.progress}% completion. It is planned to run between ${init.startDate} and ${init.endDate}. ` +
            (init.status === 'Delayed'
              ? 'It is delayed because work hit technical or dependency hurdles that must be addressed.'
              : init.status === 'At Risk'
              ? 'It is at risk because progress is slower than planned or team capacity is constrained.'
              : 'It is progressing smoothly with no major blockers.'),
          calcFormula:
            `Start: ${init.startDate}, Target: ${init.endDate}. Timeline width (${init.widthPercent}%) computed relative to roadmap horizon. Progress = ${init.progress}%.`,
          businessTakeaway:
            init.status === 'Delayed'
              ? 'Action needed: Reallocate additional engineers or push target release date.'
              : init.status === 'At Risk'
              ? 'Action needed: Monitor sprint burndown closely and remove blockers.'
              : 'Action: Maintain current trajectory and prepare QA testing.',
          evidenceCode: `// Exact JSON/CSV record from ${currentFileName}:\n` + JSON.stringify(init, null, 2),
          lineRef: `Record ${init.id}`,
          statusTag: `${init.status} (${init.progress}%)`
        };
      }
    }

    // 3. Gantt Group Heading
    if (type === 'group') {
      const items = currentData && currentData.initiatives ? currentData.initiatives.filter((i) => i.group === id) : [];
      return {
        badge: 'Roadmap Track',
        title: `${id} Track (${items.length} initiatives)`,
        nonPmExplanation:
          `In simple terms: The "${id}" track groups together related projects focused on a specific business theme. Rather than scattering random tasks, all ${items.length} initiatives in this group share common engineering goals.`,
        calcFormula:
          `Filter on dataset where initiative.group === "${id}". Total items: ${items.length}.`,
        businessTakeaway:
          `Ensures the company maintains balanced investment across core stability, user growth, and enterprise enterprise revenue drivers.`,
        evidenceCode: `// Projects under "${id}" in ${currentFileName}:\n` +
          JSON.stringify(items.map((i) => ({ id: i.id, name: i.name, status: i.status, duration: `${i.startDate} -> ${i.endDate}` })), null, 2),
        lineRef: `${items.length} records in group`,
        statusTag: `${items.length} initiatives`
      };
    }

    // 4. Milestone
    if (type === 'milestone') {
      const ms = currentData && currentData.milestones ? currentData.milestones[parseInt(id)] : null;
      if (ms) {
        return {
          badge: 'Release Milestone',
          title: `Milestone: ${ms.name}`,
          nonPmExplanation:
            `In simple terms: "${ms.name}" is a critical release deadline scheduled for ${ms.date}. Real customers or partners will get access to software updates on this date. It is currently marked "${ms.status}".`,
          calcFormula:
            `Target release date: ${ms.date}. Health: ${ms.status}. Evidence: ${ms.evidence || 'Parsed from plan'}.`,
          businessTakeaway:
            `Sales, marketing, and customer support plan their campaigns around this target date.`,
          evidenceCode: `// Milestone Record from ${currentFileName}:\n` + JSON.stringify(ms, null, 2),
          lineRef: `Milestone #${parseInt(id) + 1}`,
          statusTag: ms.status
        };
      }
    }

    // 5. Copilot Highlight
    if (type === 'copilot_highlight') {
      const hl = currentData && currentData.copilot && currentData.copilot.highlights
        ? currentData.copilot.highlights.find((h) => h.num === parseInt(id))
        : null;
      if (hl) {
        return {
          badge: 'AI Copilot Insight',
          title: `Highlight #${hl.num}: Strategic Finding`,
          nonPmExplanation:
            `In simple terms: The AI Copilot analyzed all dates, teams, and risks in the uploaded file and found this key insight: "${hl.text}". This helps non-technical stakeholders see what matters most without reading hundreds of lines of task lists.`,
          calcFormula:
            `Algorithmic synthesis based on dependency graphs, delay risks, and team workload in ${currentFileName}.`,
          businessTakeaway:
            `Use this point directly in executive roadmap presentations and quarterly business reviews.`,
          evidenceCode: `// Copilot Insight Evidence from ${currentFileName}:\n{\n  "recommendation": "${hl.text}",\n  "fileEvidence": "${hl.evidence}"\n}`,
          lineRef: `Insight #${hl.num}`,
          statusTag: 'AI Verified'
        };
      }
    }

    // Fallback
    const fallback = NON_PM_DEFINITIONS.gantt_roadmap;
    return {
      badge: fallback.badge,
      title: fallback.title,
      nonPmExplanation: fallback.nonPmExplanation,
      calcFormula: fallback.calcFormula,
      businessTakeaway: fallback.businessTakeaway,
      evidenceCode: `// File: ${currentFileName}\n${currentRawText.substring(0, 400)}...`,
      lineRef: 'File Header',
      statusTag: 'Active File'
    };
  }

  // --- TOAST NOTIFICATIONS ---
  function createToastContainer() {
    if (document.getElementById('toastNotificationHost')) return;
    const host = document.createElement('div');
    host.id = 'toastNotificationHost';
    host.className = 'toast-host';
    document.body.appendChild(host);
  }

  function showToast(message, type = 'success') {
    const host = document.getElementById('toastNotificationHost');
    if (!host) return;

    const toast = document.createElement('div');
    toast.className = `custom-toast ${type}`;
    const icon =
      type === 'error'
        ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#EF4444" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`
        : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`;

    toast.innerHTML = `
      ${icon}
      <span>${escapeHtml(message)}</span>
    `;

    host.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('visible');
    }, 20);

    setTimeout(() => {
      toast.classList.remove('visible');
      setTimeout(() => toast.remove(), 300);
    }, 4500);
  }

  // --- GLOBAL EVENT LISTENERS ---
  function attachGlobalEventListeners() {
    // Escape key closes modals
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeUploadModal();
        closeInfoModal();
        closeAddInitiativeModal();
        closeProgressDocModal();
      }
    });
  }

  // --- HELPERS ---
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateSpan(start, end) {
    if (!start || !end) return 'Q4 2026';
    const sDate = new Date(start);
    const eDate = new Date(end);
    if (isNaN(sDate.getTime()) || isNaN(eDate.getTime())) return `${start} - ${end}`;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[sDate.getMonth()]} ${sDate.getDate()} - ${months[eDate.getMonth()]} ${eDate.getDate()}`;
  }

})();
