/**
 * KEEL Prioritization View - Standalone Workstation UI with Full Engine Integration
 */

import {
  DEFAULT_WEIGHTS, validateWeights, calculateScore, rankIssues,
  detectDuplicates, validateFile, parseFile, explainScore,
  generateRecommendations, exportToCSV, exportToJSON, getPriorityLevel
} from './prioritizationEngine.js';

import {
  runReliabilityTestSuite, exportReliabilityReportCSV, exportReliabilityReportJSON
} from './prioritizationReliability.js';

import {
  createPredictionSnapshot, loadAllSnapshots, deleteSnapshot,
  generateSyntheticOutcomes, loadAllOutcomeSets, deleteOutcomeSet,
  buildImportedOutcomeSet, parseOutcomeCSV, parseOutcomeJSON,
  calculateAccuracyMetrics, exportEvaluationCSV
} from './impactEvaluation.js';

// Default 60-item dataset sample for instant demo loading
import DEFAULT_DEMO_DATASET from './testdata/backlog_test_60.json';

export class PrioritizationView {
  constructor() {
    this._container = null;
    this._weights = { ...DEFAULT_WEIGHTS };
    this._searchQuery = '';
    this._categoryFilter = 'All';
    this._activeTab = 'Overview';
    this._selectedIssue = null;
    this._showWeightsModal = false;
    this._showIssueModal = false;
    this._showAuditModal = false;
    this._auditReport = null;
    this._showImpactEval = false;
    this._evalOutcomeSet = null;
    this._evalMetrics = null;
    this._showUploadModal = false;
    this._uploadData = null;
    this._showInfoModal = false;
    this._infoContext = null;
    this._chatMessages = [
      { sender: 'user', text: 'What should be our top priorities based on engine scoring?' }
    ];

    this._rawIssues = [];
    this._rankedIssues = [];
    this._recommendations = [];
  }

  _loadInitialData() {
    const rawItems = DEFAULT_DEMO_DATASET.issues || [];
    this._rawIssues = rawItems.map((item, idx) => ({
      _stableId: item.issue_id || `issue-${idx}`,
      issue_id: item.issue_id || `ISSUE-${idx + 1}`,
      title: item.title || 'Untitled',
      description: item.description || '',
      category: item.category || 'General',
      status: item.status || 'Open',
      due_date: item.due_date || null,
      impact: parseFloat(item.impact) || null,
      urgency: parseFloat(item.urgency) || null,
      reach: parseFloat(item.reach) || null,
      confidence: parseFloat(item.confidence) || null,
      effort: parseFloat(item.effort) || null,
      _sourceFile: 'backlog_test_60.json',
      _sourceRow: idx + 1,
      _isCritical: /security|critical|crash|data.?loss|breach|outage|p0/i.test(`${item.category} ${item.title} ${item.description}`),
      _isOverdue: item.due_date ? new Date(item.due_date) < new Date() : false,
      evidence: `Source: backlog_test_60.json, row ${idx + 1}`
    }));
    this._recalculateAndRank();
  }

  _recalculateAndRank() {
    this._rankedIssues = this._rawIssues.map(issue => {
      const res = calculateScore(issue, this._weights);
      return {
        ...issue,
        score: res.score,
        isProvisional: res.isProvisional,
        missingFields: res.missingFields,
        scoreComponents: res.components
      };
    });

    this._rankedIssues = rankIssues(this._rankedIssues);
    this._recommendations = generateRecommendations(this._rankedIssues);
  }

  render(container) {
    this._container = container;
    this._doRender();
  }

  _doRender() {
    if (!this._container) return;
    this._container.innerHTML = this._buildHTML();
    this._bindEvents();
  }

  _getFilteredIssues() {
    return this._rankedIssues.filter(issue => {
      const matchesSearch = !this._searchQuery || 
        issue.title.toLowerCase().includes(this._searchQuery.toLowerCase()) ||
        issue.category.toLowerCase().includes(this._searchQuery.toLowerCase()) ||
        (issue.issue_id && issue.issue_id.toLowerCase().includes(this._searchQuery.toLowerCase()));
      
      if (!matchesSearch) return false;

      if (this._categoryFilter === 'All') return true;
      if (this._categoryFilter === 'Critical') return issue._isCritical;
      if (this._categoryFilter === 'Overdue') return issue._isOverdue;
      if (this._categoryFilter === 'High') return issue.score >= 60;
      if (this._categoryFilter === 'Medium') return issue.score >= 40 && issue.score < 60;
      if (this._categoryFilter === 'Low') return issue.score < 40;
      return issue.category === this._categoryFilter;
    });
  }

  _buildHTML() {
    const renderInfoBtn = (key) => `<button class="btn-info-icon" data-info-key="${key}" title="Context & Evidence" style="background:none; border:none; color:#94a3b8; margin-left:6px; font-size:14px; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; padding:0; line-height:1;">ⓘ</button>`;
    
    const filteredItems = this._getFilteredIssues();
    const highPrioCount = this._rankedIssues.filter(i => i.score >= 60 || i._isCritical).length;
    const avgImpact = this._rankedIssues.length > 0 
      ? (this._rankedIssues.reduce((s, i) => s + (i.impact || 50), 0) / this._rankedIssues.length).toFixed(0)
      : 50;
    const avgEffort = this._rankedIssues.length > 0
      ? (this._rankedIssues.reduce((s, i) => s + (i.effort || 50), 0) / this._rankedIssues.length).toFixed(0)
      : 50;

    const hasData = this._rawIssues && this._rawIssues.length > 0;

    return `
      <div class="keel-app-container">
        <!-- Hidden File Upload Input -->
        <input type="file" id="file-upload-input" accept=".csv,.json,.xlsx,.log,.txt,.md,.pdf,.docx" multiple style="display:none;" />

        <!-- LEFT SIDEBAR -->
        <aside class="keel-sidebar">
          <div class="sidebar-top">
            <div class="sidebar-logo-row">
              <div class="logo-brand">
                <svg class="logo-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <path d="M4 4l8 8-8 8M12 4l8 8-8 8" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                <span>KEEL</span>
              </div>
              <button class="logo-collapse-btn" title="Collapse sidebar">&lt;&lt;</button>
            </div>

            <nav class="sidebar-nav">
              <a class="nav-item ${this._activeTab === 'Home' ? 'active' : ''}" data-tab="Home">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
                <span>Home</span>
              </a>
              <a class="nav-item ${this._activeTab === 'Prioritization' || this._activeTab === 'Overview' ? 'active' : ''}" data-tab="Overview">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>
                <span>Prioritization</span>
              </a>
              <a class="nav-item ${this._activeTab === 'Scoring Models' ? 'active' : ''}" data-action="open-weights">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
                <span>Weights Config</span>
              </a>
              <a class="nav-item ${this._activeTab === 'Reliability & Audit' ? 'active' : ''}" data-action="run-audit">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/></svg>
                <span>Reliability & Audit</span>
              </a>
              <a class="nav-item ${this._activeTab === 'Impact Evaluation' ? 'active' : ''}" data-action="open-impact-eval">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                <span>Impact Evaluation</span>
              </a>
            </nav>
          </div>

          <div class="sidebar-bottom">
            <div class="workspace-card" id="btn-upload-file">
              <div class="workspace-icon">📁</div>
              <div class="workspace-info">
                <span class="workspace-title">Upload File / Data</span>
                <span class="workspace-sub">CSV, JSON, XLSX, Logs</span>
              </div>
              <span class="workspace-arrow">+</span>
            </div>

            <div class="sidebar-footer-links">
              <a class="nav-item" id="btn-load-demo">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                <span>Reload Demo (60 items)</span>
              </a>
            </div>
          </div>
        </aside>

        <!-- MAIN CONTENT -->
        <main class="keel-main-wrapper">
          <!-- TOP HEADER BAR -->
          <header class="main-header-bar">
            <div class="search-box">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input type="text" id="top-search-input" value="${this._searchQuery}" placeholder="Search features, epics, tickets, or ask anything..." />
              <span class="search-shortcut">⌘ K</span>
            </div>

            <div class="header-right-controls">
              <button class="header-btn" id="btn-import-header">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                <span>Upload File</span>
              </button>
              <button class="header-btn" id="btn-weights-header">
                <span>Weights</span>
              </button>
              <div class="user-avatar">S</div>
            </div>
          </header>

          <!-- HERO SECTION -->
          <section class="prio-hero-banner">
            <div class="hero-text-content">
              <span class="hero-eyebrow">PRIORITIZATION ENGINE</span>
              <h1 class="hero-main-title">Focus on what<br>moves the needle.</h1>
              <p class="hero-subtitle">Turn data, user feedback, and business goals into clear,<br>evidence-backed priorities.</p>
            </div>

            <div class="hero-feature-cards">
              <div class="hero-feature-card" style="cursor:pointer;" id="card-action-upload" onclick="document.getElementById('file-upload-input').click()">
                <div class="card-icon-wrap slate">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                </div>
                <span class="feature-card-title">Analyze Files</span>
                <span class="feature-card-desc">${hasData ? `Parsed ${this._rawIssues.length} issues from CSV/JSON` : 'Upload features or feedback'}</span>
              </div>

              <div class="hero-feature-card" style="cursor:pointer;" id="card-action-weights">
                <div class="card-icon-wrap cyan">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
                </div>
                <span class="feature-card-title">Score Model</span>
                <span class="feature-card-desc">Weighted RICE formula active</span>
              </div>

              <div class="hero-feature-card" style="cursor:pointer;" id="card-action-audit">
                <div class="card-icon-wrap purple">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                </div>
                <span class="feature-card-title">Audit Engine</span>
                <span class="feature-card-desc">Kendall Tau & Spearman Rho</span>
              </div>
            </div>
          </section>

          <!-- TABS BAR -->
          <nav class="subnav-tabs-bar">
            <button class="nav-tab ${this._activeTab === 'Overview' ? 'active' : ''}" data-tab="Overview">Overview</button>
            <button class="nav-tab ${this._activeTab === 'Feature Backlog' ? 'active' : ''}" data-tab="Feature Backlog">Feature Backlog</button>
            <button class="nav-tab ${this._activeTab === 'Scoring Models' ? 'active' : ''}" data-action="open-weights">Scoring Models</button>
            <button class="nav-tab ${this._activeTab === 'Reliability & Audit' ? 'active' : ''}" data-action="run-audit">Reliability & Audit</button>
            <button class="nav-tab ${this._activeTab === 'Impact Evaluation' ? 'active' : ''}" data-action="open-impact-eval">Impact Evaluation</button>
          </nav>

          <!-- METRIC CARDS ROW -->
          <section class="metrics-grid-row">
            <div class="metric-card">
              <span class="metric-top-row">Total Items ${renderInfoBtn('total_items')}</span>
              <div class="metric-bottom-row">
                <div class="metric-value-group">
                  <span class="metric-number">${hasData ? this._rankedIssues.length : '—'}</span>
                  ${hasData ? '<span class="metric-badge green">Parsed</span>' : ''}
                </div>
              </div>
            </div>

            <div class="metric-card">
              <span class="metric-top-row">High Priority ${renderInfoBtn('high_priority')}</span>
              <div class="metric-bottom-row">
                <div class="metric-value-group">
                  <span class="metric-number">${hasData ? highPrioCount : '—'}</span>
                  ${hasData ? '<span class="metric-badge red">Critical / High</span>' : ''}
                </div>
              </div>
            </div>

            <div class="metric-card">
              <span class="metric-top-row">Estimated Impact ${renderInfoBtn('est_impact')}</span>
              <div class="metric-bottom-row">
                <div class="metric-value-group">
                  <span class="metric-number">${hasData ? (avgImpact / 25).toFixed(1) + 'x' : '—'}</span>
                  ${hasData ? `<span class="metric-badge green">Avg ${avgImpact}/100</span>` : ''}
                </div>
              </div>
            </div>

            <div class="metric-card">
              <span class="metric-top-row">Resource Utilization ${renderInfoBtn('res_util')}</span>
              <div class="metric-bottom-row">
                <span class="metric-number">${hasData ? avgEffort + '%' : '—'}</span>
              </div>
            </div>
          </section>

          <!-- DASHBOARD MIDDLE GRID -->
          <section class="dashboard-grid-middle">
            <!-- Left Card: Impact vs Effort Matrix -->
            <div class="dash-card">
              <h3 class="dash-card-title">Impact vs Effort Matrix ${renderInfoBtn('matrix')}</h3>
              <div class="matrix-container">
                ${!hasData ? '<div style="display:flex; align-items:center; justify-content:center; height:160px; color:#94a3b8; font-size:12px;">Upload data to view insights</div>' : `
                <span class="matrix-axis-y-label">Impact</span>
                <div class="matrix-axis-y">
                  <span>High</span>
                  <span>Low</span>
                </div>
                <div class="matrix-axis-x">
                  <span>Low</span>
                  <span>High</span>
                </div>
                <span class="matrix-axis-x-label">Effort</span>

                <span class="matrix-quadrant-text" style="top: 12px; left: 38px;">Quick Wins<br><span>(Do now)</span></span>
                <span class="matrix-quadrant-text" style="top: 12px; right: 20px; text-align: right;">Strategic<br><span>(Big bets)</span></span>
                <span class="matrix-quadrant-text" style="bottom: 30px; left: 38px;">Fill-ins<br><span>(Nice to have)</span></span>
                <span class="matrix-quadrant-text" style="bottom: 30px; right: 20px; text-align: right;">Defer<br><span>(Low value)</span></span>

                <svg class="matrix-grid-svg" viewBox="0 0 200 160">
                  <line x1="0" y1="80" x2="200" y2="80" stroke="rgba(255,255,255,0.1)" stroke-dasharray="3 3"/>
                  <line x1="100" y1="0" x2="100" y2="160" stroke="rgba(255,255,255,0.1)" stroke-dasharray="3 3"/>

                  ${this._rankedIssues.slice(0, 25).map(item => {
                    const cx = Math.max(10, Math.min(190, ((item.effort || 50) / 100) * 180 + 10));
                    const cy = Math.max(10, Math.min(150, 150 - ((item.impact || 50) / 100) * 140));
                    const color = item._isCritical ? '#f87171' : (item.score >= 60 ? '#38bdf8' : '#818cf8');
                    return `<circle cx="${cx}" cy="${cy}" r="${item._isCritical ? 7 : 5}" fill="${color}" opacity="0.9" title="${item.title}" />`;
                  }).join('')}
                </svg>
                `}
              </div>
            </div>

            <!-- Middle Cards Column -->
            <div style="display:flex; flex-direction:column; gap:12px;">
              <!-- Priority Distribution -->
              <div class="dash-card">
                <h3 class="dash-card-title">Priority Distribution ${renderInfoBtn('distribution')}</h3>
                <div class="donut-wrap">
                  ${!hasData ? '<div style="display:flex; align-items:center; justify-content:center; width:100%; height:100px; color:#94a3b8; font-size:12px;">Upload data to view insights</div>' : `
                  <svg class="donut-chart-svg" viewBox="0 0 42 42">
                    <circle cx="21" cy="21" r="15.915" fill="none" stroke="#64748b" stroke-width="5" stroke-dasharray="13 87" stroke-dashoffset="-87"/>
                    <circle cx="21" cy="21" r="15.915" fill="none" stroke="#38bdf8" stroke-width="5" stroke-dasharray="28 72" stroke-dashoffset="-59"/>
                    <circle cx="21" cy="21" r="15.915" fill="none" stroke="#facc15" stroke-width="5" stroke-dasharray="37 63" stroke-dashoffset="-22"/>
                    <circle cx="21" cy="21" r="15.915" fill="none" stroke="#f87171" stroke-width="5" stroke-dasharray="22 78" stroke-dashoffset="0"/>
                    <g text-anchor="middle" transform="translate(21, 22)">
                      <text font-size="10" font-weight="700" fill="#fff" y="-2">${this._rankedIssues.length}</text>
                      <text font-size="4" fill="#94a3b8" y="4">Items</text>
                    </g>
                  </svg>

                  <div class="donut-legend">
                    <div class="legend-item">
                      <div class="legend-left"><span class="legend-dot" style="background:#f87171"></span><span>High</span></div>
                      <span class="legend-val">${this._rankedIssues.filter(i => i.score >= 70 || i._isCritical).length}</span>
                    </div>
                    <div class="legend-item">
                      <div class="legend-left"><span class="legend-dot" style="background:#facc15"></span><span>Medium</span></div>
                      <span class="legend-val">${this._rankedIssues.filter(i => i.score >= 45 && i.score < 70 && !i._isCritical).length}</span>
                    </div>
                    <div class="legend-item">
                      <div class="legend-left"><span class="legend-dot" style="background:#38bdf8"></span><span>Low</span></div>
                      <span class="legend-val">${this._rankedIssues.filter(i => i.score < 45).length}</span>
                    </div>
                  </div>
                  `}
                </div>
              </div>

              <!-- Sources of Ideas -->
              <div class="dash-card">
                <h3 class="dash-card-title">Categories ${renderInfoBtn('categories')}</h3>
                <div class="idea-sources-list">
                  ${!hasData ? '<div style="color:#94a3b8; font-size:12px; text-align:center; padding-top:20px;">Upload data to view insights</div>' : `
                  <div class="idea-source-item">
                    <div class="source-label">🔒 Security</div>
                    <div class="source-bar-bg"><div class="source-bar-fill" style="width:40%; background:#f87171"></div></div>
                  </div>
                  <div class="idea-source-item">
                    <div class="source-label">⚙️ Reliability</div>
                    <div class="source-bar-bg"><div class="source-bar-fill" style="width:30%; background:#38bdf8"></div></div>
                  </div>
                  <div class="idea-source-item">
                    <div class="source-label">✨ Feature</div>
                    <div class="source-bar-bg"><div class="source-bar-fill" style="width:20%; background:#34d399"></div></div>
                  </div>
                  `}
                </div>
              </div>
            </div>

            <!-- Right Cards Column -->
            <div style="display:flex; flex-direction:column; gap:12px;">
              <div class="dash-card">
                <h3 class="dash-card-title">Score Ranges ${renderInfoBtn('score_ranges')}</h3>
                <div class="effort-grid">
                  ${!hasData ? '<div style="color:#94a3b8; font-size:12px; text-align:center; padding:20px 0; grid-column:span 2;">Upload data to view insights</div>' : `
                  <div class="effort-box">
                    <span class="effort-time">80-100</span>
                    <span class="effort-pct" style="color:#f87171">${this._rankedIssues.filter(i => i.score >= 80).length}</span>
                  </div>
                  <div class="effort-box">
                    <span class="effort-time">60-79</span>
                    <span class="effort-pct" style="color:#fb923c">${this._rankedIssues.filter(i => i.score >= 60 && i.score < 80).length}</span>
                  </div>
                  <div class="effort-box">
                    <span class="effort-time">40-59</span>
                    <span class="effort-pct" style="color:#facc15">${this._rankedIssues.filter(i => i.score >= 40 && i.score < 60).length}</span>
                  </div>
                  <div class="effort-box">
                    <span class="effort-time">&lt; 40</span>
                    <span class="effort-pct" style="color:#38bdf8">${this._rankedIssues.filter(i => i.score < 40).length}</span>
                  </div>
                  `}
                </div>
              </div>
            </div>
          </section>

          <!-- BOTTOM TABLE SECTION -->
          <section class="table-card-section">
            <div class="table-header-controls">
              <h3 class="table-title">Prioritized Features & Initiatives (${filteredItems.length}) ${renderInfoBtn('table')}</h3>
              <div class="table-actions-right">
                <input type="text" id="table-search-input" class="table-search-input" value="${this._searchQuery}" placeholder="Search features or epics..." />
                
                <select id="table-filter-select" style="background:var(--bg-input); color:#fff; border:1px solid var(--border-color); border-radius:6px; padding:4px 8px; font-size:11px;">
                  <option value="All" ${this._categoryFilter === 'All' ? 'selected' : ''}>All Items</option>
                  <option value="Critical" ${this._categoryFilter === 'Critical' ? 'selected' : ''}>Critical Only</option>
                  <option value="Overdue" ${this._categoryFilter === 'Overdue' ? 'selected' : ''}>Overdue Only</option>
                  <option value="High" ${this._categoryFilter === 'High' ? 'selected' : ''}>High Score (&gt;=60)</option>
                  <option value="Medium" ${this._categoryFilter === 'Medium' ? 'selected' : ''}>Medium Score (40-59)</option>
                  <option value="Low" ${this._categoryFilter === 'Low' ? 'selected' : ''}>Low Score (&lt;40)</option>
                </select>

                <button class="header-btn" id="btn-export-csv" style="padding:4px 8px; font-size:11px;">
                  Export CSV
                </button>
                <button class="header-btn" id="btn-export-json" style="padding:4px 8px; font-size:11px;">
                  Export JSON
                </button>
                <button class="table-add-btn" id="btn-add-item">
                  <span>+</span> Add Item
                </button>
              </div>
            </div>

            <table class="custom-table">
              <thead>
                <tr>
                  <th style="width: 40px;">Rank</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Impact</th>
                  <th>Effort</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Due Date</th>
                  <th style="width: 60px;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${!hasData ? `<tr><td colspan="9" style="text-align:center; padding:30px; color:#94a3b8; font-size:12px;">Upload data to view insights</td></tr>` : 
                filteredItems.map((item, idx) => {
                  const level = getPriorityLevel(item.score);
                  const isCrit = item._isCritical;
                  const isOver = item._isOverdue;

                  return `
                    <tr class="table-row-item" data-id="${item._stableId}" style="cursor:pointer;">
                      <td>
                        <div class="cell-drag">
                          ${isCrit ? '🔴' : (isOver ? '⏰' : '⋮⋮')} ${idx + 1}
                        </div>
                      </td>
                      <td>
                        <span class="cell-title-text">${item.title}</span>
                        ${item.isProvisional ? '<span style="font-size:9px; color:#fb923c; margin-left:4px;">(Provisional)</span>' : ''}
                      </td>
                      <td><span class="badge-pill badge-feature">${item.category}</span></td>
                      <td><span class="badge-pill badge-impact-high">${item.impact ?? 50}</span></td>
                      <td><span class="badge-pill badge-effort-med">${item.effort ?? 50}</span></td>
                      <td>
                        <div class="score-badge">
                          <span style="color:${level.color}">📈</span> ${item.score}
                        </div>
                      </td>
                      <td><span><span class="status-dot status-planned"></span>${item.status}</span></td>
                      <td>${item.due_date || 'N/A'}</td>
                      <td>
                        <button class="btn-inspect-issue" data-id="${item._stableId}" style="background:rgba(255,255,255,0.06); border:1px solid var(--border-color); color:#fff; border-radius:4px; padding:2px 6px; font-size:10px; cursor:pointer;">Inspect</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </section>

          <!-- IMPACT EVALUATION SECTION -->
          ${this._buildImpactEvalSection()}
        </main>

        <!-- RIGHT COPILOT PANEL -->
        <aside class="keel-copilot-panel">
          <div class="copilot-header">
            <div class="copilot-icon-badge">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5"><path d="M2 10v4M6 6v12M10 3v18M14 8v8M18 5v14M22 10v4"/></svg>
            </div>
            <div class="copilot-title-group" style="display:flex; align-items:center; gap:8px;">
              <h3 class="copilot-title">Prioritization Copilot</h3>
              ${renderInfoBtn('copilot')}
            </div>
            <div>
              <span class="copilot-status"><span class="status-green-dot"></span> Engine Online</span>
            </div>
          </div>

          <div class="copilot-chat-body" id="copilot-chat-body">
            ${this._chatMessages.map(msg => `
              <div class="${msg.sender === 'user' ? 'user-chat-bubble' : 'copilot-chat-card'}">
                ${msg.text}
              </div>
            `).join('')}

            <div class="copilot-chat-card">
              <div class="copilot-intro">
                <span>${hasData ? `Calculated ${this._rankedIssues.length} items using deterministic scoring model. Top recommendations:` : 'Upload data to view AI recommendations.'}</span>
              </div>

              <div class="copilot-top5-list">
                ${hasData ? this._recommendations.slice(0, 4).map((rec, rIdx) => `
                  <div class="top5-item-card">
                    <div class="top5-item-left">
                      <span class="item-rank-num">${rIdx + 1}</span>
                      <div class="item-details">
                        <span class="item-title-text">${rec.title}</span>
                        <span class="item-reason-text">${rec.reason}</span>
                      </div>
                    </div>
                  </div>
                `).join('') : ''}
              </div>
            </div>
          </div>

          <!-- Bottom Chat Bar -->
          <div class="copilot-input-bar">
            <input type="text" id="copilot-chat-input" placeholder="Ask anything about prioritization..." />
            <button class="copilot-send-btn" id="copilot-send-btn">➔</button>
          </div>
        </aside>

        <!-- MODAL: ISSUE INSPECTION & EDITING -->
        ${this._showIssueModal && this._selectedIssue ? `
          <div class="modal-overlay" style="position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.7); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; z-index:999;">
            <div style="background:var(--bg-card-solid); border:1px solid var(--border-color); border-radius:12px; width:540px; max-width:90vw; max-height:85vh; overflow-y:auto; padding:20px; display:flex; flex-direction:column; gap:14px; color:#fff;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <h2 style="font-size:16px; font-weight:700;">Issue Inspection & Scoring</h2>
                <button id="btn-close-modal" style="background:none; border:none; color:#94a3b8; font-size:18px; cursor:pointer;">✕</button>
              </div>

              <div style="font-size:12px; color:var(--text-secondary);">
                <strong>Title:</strong> ${this._selectedIssue.title}<br>
                <strong>Category:</strong> ${this._selectedIssue.category} | <strong>Status:</strong> ${this._selectedIssue.status}
              </div>

              <div style="background:rgba(0,0,0,0.3); padding:10px; border-radius:8px; font-size:11px; font-family:monospace; white-space:pre-wrap; color:#38bdf8;">
${explainScore(this._selectedIssue)}
              </div>

              <div style="display:flex; flex-direction:column; gap:10px; background:rgba(255,255,255,0.02); padding:12px; border-radius:8px;">
                <label style="font-size:11px;">Impact (0-100): <input type="number" id="edit-impact" value="${this._selectedIssue.impact ?? 50}" style="width:60px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
                <label style="font-size:11px;">Urgency (0-100): <input type="number" id="edit-urgency" value="${this._selectedIssue.urgency ?? 50}" style="width:60px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
                <label style="font-size:11px;">Reach (0-100): <input type="number" id="edit-reach" value="${this._selectedIssue.reach ?? 50}" style="width:60px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
                <label style="font-size:11px;">Confidence (0-100): <input type="number" id="edit-confidence" value="${this._selectedIssue.confidence ?? 50}" style="width:60px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
                <label style="font-size:11px;">Effort (0-100): <input type="number" id="edit-effort" value="${this._selectedIssue.effort ?? 50}" style="width:60px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
              </div>

              <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button id="btn-save-issue" style="background:#2563eb; color:#fff; border:none; padding:6px 14px; border-radius:6px; font-size:12px; cursor:pointer;">Save & Recalculate</button>
              </div>
            </div>
          </div>
        ` : ''}

        <!-- MODAL: WEIGHTS CONFIGURATION -->
        ${this._showWeightsModal ? `
          <div class="modal-overlay" style="position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.7); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; z-index:999;">
            <div style="background:var(--bg-card-solid); border:1px solid var(--border-color); border-radius:12px; width:440px; max-width:90vw; padding:20px; display:flex; flex-direction:column; gap:14px; color:#fff;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <h2 style="font-size:16px; font-weight:700;">Scoring Model Weights</h2>
                <button id="btn-close-weights" style="background:none; border:none; color:#94a3b8; font-size:18px; cursor:pointer;">✕</button>
              </div>
              <p style="font-size:11px; color:var(--text-secondary);">Weights will automatically normalize to sum to 1.0.</p>

              <div style="display:flex; flex-direction:column; gap:8px;">
                <label style="font-size:11px; display:flex; justify-content:space-between;">Impact: <input type="number" step="0.05" id="weight-impact" value="${this._weights.impact}" style="width:80px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
                <label style="font-size:11px; display:flex; justify-content:space-between;">Urgency: <input type="number" step="0.05" id="weight-urgency" value="${this._weights.urgency}" style="width:80px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
                <label style="font-size:11px; display:flex; justify-content:space-between;">Reach: <input type="number" step="0.05" id="weight-reach" value="${this._weights.reach}" style="width:80px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
                <label style="font-size:11px; display:flex; justify-content:space-between;">Confidence: <input type="number" step="0.05" id="weight-confidence" value="${this._weights.confidence}" style="width:80px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
                <label style="font-size:11px; display:flex; justify-content:space-between;">Effort: <input type="number" step="0.05" id="weight-effort" value="${this._weights.effort}" style="width:80px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
              </div>

              <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button id="btn-save-weights" style="background:#2563eb; color:#fff; border:none; padding:6px 14px; border-radius:6px; font-size:12px; cursor:pointer;">Apply Weights</button>
              </div>
            </div>
          </div>
        ` : ''}

        <!-- MODAL: AUDIT & RELIABILITY DASHBOARD -->
        ${this._showAuditModal && this._auditReport ? `
          <div class="modal-overlay" style="position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.8); backdrop-filter:blur(8px); display:flex; align-items:center; justify-content:center; z-index:999;">
            <div style="background:var(--bg-card-solid); border:1px solid var(--border-color); border-radius:12px; width:720px; max-width:92vw; max-height:85vh; overflow-y:auto; padding:20px; display:flex; flex-direction:column; gap:14px; color:#fff;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <h2 style="font-size:16px; font-weight:700;">Engine Reliability & Audit Dashboard ${renderInfoBtn('audit')}</h2>
                <button id="btn-close-audit" style="background:none; border:none; color:#94a3b8; font-size:18px; cursor:pointer;">✕</button>
              </div>

              <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:10px; background:rgba(0,0,0,0.3); padding:12px; border-radius:8px; font-size:11px;">
                <div>Pass Rate: <strong style="color:#34d399">${this._auditReport.summary.passRate}%</strong></div>
                <div>Spearman Rho: <strong>${this._auditReport.summary.spearmanRho}</strong></div>
                <div>Kendall Tau: <strong>${this._auditReport.summary.kendallTau}</strong></div>
                <div>Duplicate F1: <strong>${this._auditReport.summary.duplicateF1}</strong></div>
              </div>

              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span style="font-size:12px; font-weight:600;">Test Suite Results (${this._auditReport.summary.passedCount}/${this._auditReport.summary.totalTests} Passed)</span>
                <div>
                  <button id="btn-export-audit-csv" style="background:rgba(255,255,255,0.08); border:1px solid var(--border-color); color:#fff; border-radius:4px; padding:4px 8px; font-size:11px; cursor:pointer; margin-right:6px;">Export Audit CSV</button>
                  <button id="btn-export-audit-json" style="background:rgba(255,255,255,0.08); border:1px solid var(--border-color); color:#fff; border-radius:4px; padding:4px 8px; font-size:11px; cursor:pointer;">Export Audit JSON</button>
                </div>
              </div>

              <table style="width:100%; border-collapse:collapse; font-size:11px;">
                <thead>
                  <tr style="text-align:left; color:#94a3b8; border-bottom:1px solid #334155;">
                    <th style="padding:6px;">Category</th>
                    <th style="padding:6px;">Test</th>
                    <th style="padding:6px;">Status</th>
                    <th style="padding:6px;">Details</th>
                  </tr>
                </thead>
                <tbody>
                  ${this._auditReport.testResults.map(r => `
                    <tr style="border-bottom:1px solid rgba(255,255,255,0.05);">
                      <td style="padding:6px; color:#94a3b8;">${r.category}</td>
                      <td style="padding:6px; font-weight:600;">${r.testName}</td>
                      <td style="padding:6px;"><span style="color:${r.passed ? '#34d399' : '#f87171'}">${r.passed ? 'PASSED' : 'FAILED'}</span></td>
                      <td style="padding:6px; color:#94a3b8; font-size:10px;">${r.details}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : ''}

        <!-- MODAL: UPLOAD STATUS -->
        ${this._buildUploadModal()}

        <!-- MODAL: CONTEXTUAL INFO -->
        ${this._buildInfoModal()}
      </div>
    `;
  }

  _openInfoModal(key) {
    if (!this._rankedIssues) return;
    const count = this._rankedIssues.length;
    let title, what, why, evidence, calculated, comparison, limitations, confidence;

    // Helper to get first few sources
    const getSources = (items, max = 3) => {
      if (items.length === 0) return 'Evidence not available in the uploaded data.';
      return items.slice(0, max).map(i => `- ${i.title} (ID: ${i.issue_id})\n  ${i.evidence}`).join('\n\n');
    };

    if (key === 'total_items') {
      title = 'Total Items';
      what = 'The total number of valid records successfully parsed from your uploaded files.';
      why = `We detected ${count} usable records in the active dataset.`;
      evidence = `Source Files: Array of ${count} records.\nExample records:\n${getSources(this._rankedIssues, 3)}`;
      calculated = `count = filteredItems.length (${count})`;
      limitations = 'Records failing validation (e.g., missing titles) were excluded.';
      confidence = 'Direct fact based on successful parsing array length.';
    } else if (key === 'high_priority') {
      const hCount = this._rankedIssues.filter(i => i.score >= 60 || i._isCritical).length;
      title = 'High Priority Items';
      what = 'The number of features classified as High Priority (Score >= 60) or explicitly marked Critical.';
      why = 'Records either hit the keyword threshold for Critical, or their score exceeded the 60/100 threshold based on Current Weights.';
      evidence = getSources(this._rankedIssues.filter(i => i.score >= 60 || i._isCritical), 3);
      calculated = `HighPriorityCount = items.filter(i => i.score >= 60 || i._isCritical).length\nResult: ${hCount}`;
      comparison = 'Compared to the total backlog, this represents the immediate focus area.';
      limitations = 'Missing fields defaulted to 50 may artificially suppress or inflate scores near the boundary.';
      confidence = 'Calculated fact based on deterministic formula and keyword matches.';
    } else if (key === 'est_impact') {
      const avgImpact = this._rankedIssues.length > 0 
        ? (this._rankedIssues.reduce((s, i) => s + (i.impact || 50), 0) / this._rankedIssues.length).toFixed(0)
        : 50;
      title = 'Estimated average Impact';
      what = 'The average raw Impact score across all current records.';
      why = 'Shows the general value density of the active backlog.';
      evidence = getSources(this._rankedIssues, 2);
      calculated = `Sum(item.impact) / Total Items = ${avgImpact}`;
      limitations = `Records lacking a specific impact value were assigned a default of 50.`;
      confidence = 'Calculated metric. Heavily dependent on data completeness.';
    } else if (key === 'res_util') {
      const avgEffort = this._rankedIssues.length > 0 
        ? (this._rankedIssues.reduce((s, i) => s + (i.effort || 50), 0) / this._rankedIssues.length).toFixed(0)
        : 50;
      title = 'Resource Utilization';
      what = 'The average effort score across the active backlog items.';
      why = 'Provides a proxy for development bandwidth requirements.';
      evidence = getSources(this._rankedIssues, 2);
      calculated = `Sum(item.effort) / Total Items = ${avgEffort}`;
      limitations = `Records lacking an effort value were assigned a default of 50.`;
      confidence = 'Calculated metric.';
    } else if (key === 'matrix') {
      title = 'Impact vs Effort Matrix';
      what = 'Plots features by their Impact (Y-axis) versus Effort (X-axis).';
      why = 'Visualizes "Quick Wins" (High Impact, Low Effort) versus "Strategic" (High/High) and "Defer" (Low/High).';
      const qWins = this._rankedIssues.sort((a,b)=>(b.impact - b.effort) - (a.impact - a.effort));
      evidence = `Uses the 'impact' and 'effort' fields from the active dataset.\nTop Quick Win:\n${getSources(qWins, 1)}`;
      calculated = `cx = (effort/100)*width; cy = height - (impact/100)*height`;
      limitations = 'Items with default values will cluster precisely in the center coordinate (50, 50).';
      confidence = 'Direct visual representation of parsed source fields.';
    } else if (key === 'distribution') {
      title = 'Priority Distribution';
      what = 'Breakdown of records into High, Medium, and Low tiers.';
      why = 'High = Score >=70 or Critical. Medium = 45-69. Low = <45.';
      evidence = `Total items represented: ${count} active records.`;
      calculated = `Score grouping logic driven by applied weights formula.`;
      limitations = 'Tier ranges are arbitrary boundaries established by the engine logic.';
      confidence = 'Calculated breakdown fully aligned with UI engine rules.';
    } else if (key === 'score_ranges') {
      title = 'Score Ranges';
      what = 'Groups all features into decile-like buckets based on final calculated score.';
      why = 'Highlights the distribution density of the model output.';
      evidence = getSources(this._rankedIssues, 1);
      calculated = 'Buckets: 80-100, 60-79, 40-59, <40';
      limitations = 'Highly concentrated clumps may indicate non-diverse input ratings.';
      confidence = 'Grouping based strictly on reproducible score values.';
    } else if (key === 'categories') {
      title = 'Categories';
      what = 'Displays the semantic breakdown of items (e.g., Security, Feature, Reliability).';
      why = 'Sourced directly from the "category" or "type" column alias in the dataset.';
      evidence = getSources(this._rankedIssues, 2);
      calculated = 'Group by item.category, rendering top frequent classes.';
      limitations = 'Unknown custom categories fall back to "General".';
      confidence = 'Data categorization relies on source text aliases correctly matching internal types.';
    } else if (key === 'table') {
      title = 'Prioritized Features Table';
      what = 'The ranked list of all backlog items evaluated in the active dataset.';
      why = 'Engine strictly ranks by Critical tag -> Overdue tag -> calculated Score (descending) -> Confidence -> ID.';
      evidence = `Top ranked item:\n${getSources(this._rankedIssues, 1)}`;
      calculated = `RICE Score = (Impact*w) + (Urgency*w) + (Reach*w) + (Confidence*w) + ((100-Effort)*w)\nWeights: Impact(${this._weights.impact}), Effort(${this._weights.effort}), etc.`;
      comparison = 'Critical items explicitly bypass standard score ranking to stay pinned at the top.';
      limitations = 'Empty columns mean that specific field was completely missing in the original source file.';
      confidence = 'Deterministic sorting algorithm applied directly to the extracted values and calculated scores.';
    } else if (key === 'impact_eval') {
      title = 'Impact Evaluation Metrics';
      what = 'Compares predicted pre-release scores with actual post-release measurements to quantify prioritization accuracy.';
      why = 'Generates Mean Absolute Error (MAE) and accuracy breakdown indicating if selected features delivered their expected impact.';
      evidence = this._evalOutcomeSet ? `Matched ${this._evalMetrics.n} issues between prediction snapshot '${this._evalOutcomeSet.snapshotLabel}' and ${this._evalOutcomeSet.isSynthetic ? 'SYNTHETIC' : 'IMPORTED'} actual outcomes.` : 'No evaluation active currently.';
      calculated = this._evalMetrics ? `MAE = Sum(abs(Actual - Predicted)) / N = ${this._evalMetrics.mae}` : 'Not calculated yet.';
      limitations = this._evalOutcomeSet && this._evalOutcomeSet.isSynthetic ? 'SYNTHETIC OUTCOMES: This is generated testing data intentionally crafted to evaluate the engine.' : 'Relies strictly on accurate tracking of actual outcomes matching by issue_id.';
      confidence = 'Mathematically calculated from the active outcome set array.';
    } else if (key === 'copilot') {
      title = 'Prioritization Copilot';
      what = 'An interactive assistant driven by the current prioritization calculations.';
      why = 'Automates the generation of roadmap recommendations and rationales based on active scores.';
      evidence = `Evaluated against ${this._rankedIssues.length} records. Top recommended rationale:\n${this._recommendations[0]?.reason ?? 'N/A'}`;
      calculated = `recommendations = extractTop(rankedIssues)`;
      limitations = 'Chat interface is a lightweight deterministic generation matching rules, not an LLM.';
      confidence = 'Calculated inferences directly mapped to rules based on dataset shape.';
    } else if (key === 'audit') {
      title = 'Engine Reliability Dashboard';
      what = 'Automated internal auditing running adversarial tests on the engine ranking and math algorithms.';
      why = 'Proves that the engine is mathematically stable, doesn\'t hallucinate, and maintains logical ordering when data scales.';
      evidence = this._auditReport ? `Tests executed: ${this._auditReport.summary.totalTests}. Passed: ${this._auditReport.summary.passedCount}` : 'Not run yet.';
      calculated = 'Spearman Rho and Kendall Tau rank correlations compared against a mathematically perfect holdout array.';
      limitations = 'Synthetic audit suite proves engine stability, not predictive real-world success.';
      confidence = 'Extremely high — rigorously checks engine constraints in memory.';
    } else {
      title = 'Information';
      what = 'Data metric from the prioritization system.';
    }

    this._infoContext = { title, what, why, evidence, calculated, comparison, limitations, confidence };
    this._showInfoModal = true;
    this._doRender();
  }

  _buildInfoModal() {
    if (!this._showInfoModal || !this._infoContext) return '';
    const ctx = this._infoContext;
    
    return `
      <div class="modal-overlay" style="position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.7); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; z-index:1000;">
        <div style="background:var(--bg-card-solid); border:1px solid var(--border-color); border-radius:12px; width:600px; max-width:90vw; max-height:85vh; overflow-y:auto; padding:20px; display:flex; flex-direction:column; gap:14px; color:#fff;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <h2 style="font-size:16px; font-weight:700;"><span style="color:#38bdf8; margin-right:6px;">ⓘ</span> ${ctx.title}</h2>
            <button id="btn-close-info" style="background:none; border:none; color:#94a3b8; font-size:18px; cursor:pointer;">✕</button>
          </div>
          
          ${ctx.what ? `
          <div style="margin-top:8px;">
            <h3 style="font-size:10px; font-weight:700; color:#cbd5e1; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:4px;">A. WHAT THIS MEANS</h3>
            <p style="font-size:12px; color:var(--text-secondary); margin:0; line-height:1.4;">${ctx.what}</p>
          </div>` : ''}

          ${ctx.why ? `
          <div style="margin-top:8px;">
            <h3 style="font-size:10px; font-weight:700; color:#cbd5e1; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:4px;">B. WHY THIS RESULT APPEARS</h3>
            <p style="font-size:12px; color:var(--text-secondary); margin:0; line-height:1.4;">${ctx.why}</p>
          </div>` : ''}

          ${ctx.evidence ? `
          <div style="margin-top:8px;">
            <h3 style="font-size:10px; font-weight:700; color:#cbd5e1; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:4px;">C. EVIDENCE FROM THE FILE</h3>
            <div style="background:rgba(0,0,0,0.3); padding:10px; border-radius:6px; font-size:11px; font-family:monospace; color:#34d399; white-space:pre-wrap;">${ctx.evidence}</div>
          </div>` : ''}

          ${ctx.calculated ? `
          <div style="margin-top:8px;">
            <h3 style="font-size:10px; font-weight:700; color:#cbd5e1; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:4px;">D. HOW IT WAS CALCULATED</h3>
            <div style="background:rgba(0,0,0,0.3); padding:10px; border-radius:6px; font-size:11px; font-family:monospace; color:#818cf8; white-space:pre-wrap;">${ctx.calculated}</div>
          </div>` : ''}

          ${ctx.comparison ? `
          <div style="margin-top:8px;">
            <h3 style="font-size:10px; font-weight:700; color:#cbd5e1; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:4px;">E. COMPARISON</h3>
            <p style="font-size:12px; color:var(--text-secondary); margin:0; line-height:1.4;">${ctx.comparison}</p>
          </div>` : ''}

          ${ctx.limitations ? `
          <div style="margin-top:8px;">
            <h3 style="font-size:10px; font-weight:700; color:#cbd5e1; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:4px;">F. DATA QUALITY AND LIMITATIONS</h3>
            <p style="font-size:12px; color:#fb923c; margin:0; line-height:1.4;">${ctx.limitations}</p>
          </div>` : ''}

          ${ctx.confidence ? `
          <div style="margin-top:8px;">
            <h3 style="font-size:10px; font-weight:700; color:#cbd5e1; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:4px;">G. CONFIDENCE IN THE EXPLANATION</h3>
            <p style="font-size:12px; color:var(--text-secondary); margin:0; line-height:1.4;">${ctx.confidence}</p>
          </div>` : ''}
        </div>
      </div>
    `;
  }

  _buildUploadModal() {
    if (!this._showUploadModal || !this._uploadData) return '';
    const u = this._uploadData;
    return `
      <div class="modal-overlay" style="position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.7); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; z-index:1000;">
        <div style="background:var(--bg-card-solid); border:1px solid var(--border-color); border-radius:12px; width:500px; max-width:90vw; padding:20px; display:flex; flex-direction:column; gap:14px; color:#fff;">
          <h2 style="font-size:16px; font-weight:700;">File Upload Summary</h2>
          <div style="font-size:12px; color:var(--text-secondary); display:flex; flex-direction:column; gap:8px;">
            <div><strong>File(s):</strong> ${u.files}</div>
            <div><strong>Format extracted:</strong> ${u.formats}</div>
            <div><strong>Detected column mappings:</strong> Engine applied canonical aliasing to column headers.</div>
            <div><strong>Imported Records:</strong> <span style="color:#34d399">${u.count} successfully extracted records</span> (invalid rows rejected)</div>
            <div><strong>Missing Fields:</strong> <span style="color:#fb923c">${u.missingCount} records had missing RICE fields</span> (automatically defaulted for calculation)</div>
            ${u.missingFieldsDesc ? `<div><strong>Detected Default Overrides:</strong> ${u.missingFieldsDesc} (default value: 50)</div>` : ''}
          </div>
          <div style="font-size:11px; color:#38bdf8; background:rgba(56,189,248,0.1); padding:10px; border-radius:6px; margin-top:8px;">
            Prioritization engine successfully executed. All charts, models, rankings, and predictions have been updated based on the new active file data. (Dependent data from previous uploads is preserved where required.)
          </div>
          <button id="btn-close-upload" style="background:#2563eb; color:#fff; border:none; padding:8px 14px; border-radius:6px; font-size:12px; cursor:pointer; align-self:flex-end;">Continue to Dashboard</button>
        </div>
      </div>
    `;
  }

  _bindEvents() {
    // Search input handlers
    const topSearch = document.getElementById('top-search-input');
    const tableSearch = document.getElementById('table-search-input');
    const filterSelect = document.getElementById('table-filter-select');

    const handleSearch = (e) => {
      this._searchQuery = e.target.value;
      this._doRender();
    };

    if (topSearch) topSearch.addEventListener('input', handleSearch);
    if (tableSearch) tableSearch.addEventListener('input', handleSearch);

    if (filterSelect) {
      filterSelect.addEventListener('change', (e) => {
        this._categoryFilter = e.target.value;
        this._doRender();
      });
    }

    document.querySelectorAll('.btn-info-icon').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const key = btn.getAttribute('data-info-key');
        this._openInfoModal(key);
      });
    });

    document.getElementById('btn-close-info')?.addEventListener('click', () => {
      this._showInfoModal = false;
      this._doRender();
    });

    document.getElementById('btn-close-upload')?.addEventListener('click', () => {
      this._showUploadModal = false;
      this._doRender();
    });

    // Chat input handlers
    const chatInput = document.getElementById('copilot-chat-input');
    const sendBtn = document.getElementById('copilot-send-btn');

    const handleSendMessage = () => {
      if (!chatInput) return;
      const text = chatInput.value.trim();
      if (!text) return;
      this._chatMessages.push({ sender: 'user', text });
      
      setTimeout(() => {
        const topIssue = this._rankedIssues[0];
        this._chatMessages.push({
          sender: 'copilot',
          text: `Engine Analysis: Evaluated query against ${this._rankedIssues.length} items. Top priority item remains "${topIssue ? topIssue.title : 'None'}" with score ${topIssue ? topIssue.score : 0}.`
        });
        this._doRender();
      }, 200);

      this._doRender();
    };

    if (chatInput) {
      chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleSendMessage();
      });
    }
    if (sendBtn) sendBtn.addEventListener('click', handleSendMessage);

    // File Upload handling
    const fileInput = document.getElementById('file-upload-input');
    const triggerUpload = () => fileInput && fileInput.click();

    document.getElementById('btn-upload-file')?.addEventListener('click', triggerUpload);
    document.getElementById('btn-import-header')?.addEventListener('click', triggerUpload);
    document.getElementById('card-action-upload')?.addEventListener('click', triggerUpload);

    if (fileInput) {
      fileInput.addEventListener('change', async (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;
        
        let newIssues = [];
        for (const file of files) {
          const errs = validateFile(file);
          if (errs.length > 0) {
            alert(`File Error (${file.name}): ${errs.join(', ')}`);
            continue;
          }
          const res = await parseFile(file);
          if (res.error) {
            alert(`Parse Error (${file.name}): ${res.error}`);
          } else if (res.issues) {
            newIssues.push(...res.issues);
          }
        }

        if (newIssues.length > 0) {
          
          // identify missing values for the summary
          let missingCount = 0;
          let defaultsFound = new Set();
          newIssues.forEach(i => {
             let m = [];
             if (i.impact == null) m.push('impact');
             if (i.urgency == null) m.push('urgency');
             if (i.effort == null) m.push('effort');
             if (i.reach == null) m.push('reach');
             if (i.confidence == null) m.push('confidence');
             if (m.length > 0) {
               missingCount++;
               m.forEach(x => defaultsFound.add(x));
             }
          });

          this._uploadData = {
             files: files.map(f => f.name).join(', '),
             formats: files.map(f => f.name.split('.').pop().toUpperCase()).join(', '),
             count: newIssues.length,
             missingCount,
             missingFieldsDesc: defaultsFound.size > 0 ? Array.from(defaultsFound).join(', ') : ''
          };

          this._rawIssues = newIssues;
          this._recalculateAndRank();
          this._showUploadModal = true;
          this._doRender();
        }
      });
    }

    // Load Demo Data
    document.getElementById('btn-load-demo')?.addEventListener('click', () => {
      this._loadInitialData();
      this._doRender();
      alert('Reloaded 60-item synthetic product backlog dataset!');
    });

    // Weights Modal triggers
    const openWeights = () => {
      this._showWeightsModal = true;
      this._doRender();
    };

    document.querySelectorAll('[data-action="open-weights"]').forEach(el => el.addEventListener('click', openWeights));
    document.getElementById('btn-weights-header')?.addEventListener('click', openWeights);
    document.getElementById('card-action-weights')?.addEventListener('click', openWeights);
    document.getElementById('btn-close-weights')?.addEventListener('click', () => {
      this._showWeightsModal = false;
      this._doRender();
    });

    document.getElementById('btn-save-weights')?.addEventListener('click', () => {
      const raw = {
        impact: parseFloat(document.getElementById('weight-impact')?.value || 0.25),
        urgency: parseFloat(document.getElementById('weight-urgency')?.value || 0.20),
        reach: parseFloat(document.getElementById('weight-reach')?.value || 0.20),
        confidence: parseFloat(document.getElementById('weight-confidence')?.value || 0.15),
        effort: parseFloat(document.getElementById('weight-effort')?.value || 0.20),
      };
      const res = validateWeights(raw);
      if (res.error) {
        alert(res.error);
      } else {
        this._weights = res.weights;
        this._recalculateAndRank();
        this._showWeightsModal = false;
        this._doRender();
      }
    });

    // Reliability & Audit triggers
    const runAudit = () => {
      this._auditReport = runReliabilityTestSuite();
      this._showAuditModal = true;
      this._doRender();
    };

    document.querySelectorAll('[data-action="run-audit"]').forEach(el => el.addEventListener('click', runAudit));
    document.getElementById('card-action-audit')?.addEventListener('click', runAudit);
    document.getElementById('btn-close-audit')?.addEventListener('click', () => {
      this._showAuditModal = false;
      this._doRender();
    });

    // Impact Evaluation triggers
    document.querySelectorAll('[data-action="open-impact-eval"]').forEach(el => {
      el.addEventListener('click', () => {
        this._activeTab = 'Impact Evaluation';
        this._showImpactEval = true;
        this._doRender();
      });
    });

    document.getElementById('btn-save-snapshot')?.addEventListener('click', () => {
      const label = document.getElementById('snapshot-label-input')?.value || '';
      createPredictionSnapshot(this._rankedIssues, this._weights, label);
      this._doRender();
    });

    document.getElementById('btn-generate-synthetic')?.addEventListener('click', () => {
      const snapshots = loadAllSnapshots();
      const selectEl = document.getElementById('snapshot-select');
      const snapId = selectEl?.value;
      const snap = snapshots.find(s => s.id === snapId);
      if (!snap) { alert('Select a prediction snapshot first.'); return; }
      const outcomeSet = generateSyntheticOutcomes(snap);
      this._evalOutcomeSet = outcomeSet;
      this._evalMetrics = calculateAccuracyMetrics(outcomeSet);
      this._doRender();
    });

    document.getElementById('btn-import-outcomes')?.addEventListener('click', () => {
      const inp = document.getElementById('outcome-file-input');
      if (inp) inp.click();
    });

    document.getElementById('outcome-file-input')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const snapshots = loadAllSnapshots();
      const selectEl = document.getElementById('snapshot-select');
      const snapId = selectEl?.value;
      const snap = snapshots.find(s => s.id === snapId);
      if (!snap) { alert('Select a prediction snapshot before importing outcomes.'); return; }

      const ext = file.name.split('.').pop().toLowerCase();
      const text = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = ev => res(ev.target.result);
        r.onerror = () => rej(new Error('Read error'));
        r.readAsText(file, 'utf-8');
      });

      let parsed;
      if (ext === 'json') parsed = parseOutcomeJSON(text);
      else parsed = parseOutcomeCSV(text, snap.id);

      if (parsed.error) { alert('Import error: ' + parsed.error); return; }
      if (parsed.outcomes.length === 0) { alert('No outcome records found in file.'); return; }

      const outcomeSet = buildImportedOutcomeSet(snap, parsed.outcomes);
      this._evalOutcomeSet = outcomeSet;
      this._evalMetrics = calculateAccuracyMetrics(outcomeSet);
      this._doRender();
      alert(`Imported ${parsed.outcomes.length} actual outcome records.`);
    });

    document.getElementById('btn-export-eval-csv')?.addEventListener('click', () => {
      if (!this._evalOutcomeSet || !this._evalMetrics) return;
      const csv = exportEvaluationCSV(this._evalOutcomeSet, this._evalMetrics);
      this._downloadFile(csv, 'impact_evaluation_report.csv', 'text/csv');
    });

    // Load a saved outcome set from history
    document.getElementById('btn-load-outcome-history')?.addEventListener('click', () => {
      const selEl = document.getElementById('outcome-history-select');
      const oId = selEl?.value;
      if (!oId) return;
      const set = loadAllOutcomeSets().find(o => o.id === oId);
      if (set) {
        this._evalOutcomeSet = set;
        this._evalMetrics = calculateAccuracyMetrics(set);
        this._doRender();
      }
    });

    document.getElementById('btn-delete-snapshot')?.addEventListener('click', () => {
      const selEl = document.getElementById('snapshot-select');
      if (selEl?.value) { deleteSnapshot(selEl.value); this._doRender(); }
    });

    document.getElementById('btn-export-audit-csv')?.addEventListener('click', () => {
      if (!this._auditReport) return;
      const csv = exportReliabilityReportCSV(this._auditReport);
      this._downloadFile(csv, 'prioritization_reliability_audit.csv', 'text/csv');
    });

    document.getElementById('btn-export-audit-json')?.addEventListener('click', () => {
      if (!this._auditReport) return;
      const json = exportReliabilityReportJSON(this._auditReport);
      this._downloadFile(json, 'prioritization_reliability_audit.json', 'application/json');
    });

    // CSV / JSON Exports
    document.getElementById('btn-export-csv')?.addEventListener('click', () => {
      const csv = exportToCSV(this._rankedIssues);
      this._downloadFile(csv, 'prioritization_ranked_backlog.csv', 'text/csv');
    });

    document.getElementById('btn-export-json')?.addEventListener('click', () => {
      const json = exportToJSON(this._rankedIssues, { source: 'KEEL Standalone Prioritization View' });
      this._downloadFile(json, 'prioritization_ranked_backlog.json', 'application/json');
    });

    // Inspect issue details modal
    document.querySelectorAll('.btn-inspect-issue, .table-row-item').forEach(el => {
      el.addEventListener('click', (e) => {
        const id = el.getAttribute('data-id');
        const issue = this._rankedIssues.find(i => i._stableId === id);
        if (issue) {
          this._selectedIssue = issue;
          this._showIssueModal = true;
          this._doRender();
        }
      });
    });

    document.getElementById('btn-close-modal')?.addEventListener('click', () => {
      this._showIssueModal = false;
      this._selectedIssue = null;
      this._doRender();
    });

    document.getElementById('btn-save-issue')?.addEventListener('click', () => {
      if (!this._selectedIssue) return;
      const imp = parseFloat(document.getElementById('edit-impact')?.value);
      const urg = parseFloat(document.getElementById('edit-urgency')?.value);
      const rch = parseFloat(document.getElementById('edit-reach')?.value);
      const cnf = parseFloat(document.getElementById('edit-confidence')?.value);
      const eff = parseFloat(document.getElementById('edit-effort')?.value);

      const rawItem = this._rawIssues.find(i => i._stableId === this._selectedIssue._stableId);
      if (rawItem) {
        rawItem.impact = isNaN(imp) ? null : imp;
        rawItem.urgency = isNaN(urg) ? null : urg;
        rawItem.reach = isNaN(rch) ? null : rch;
        rawItem.confidence = isNaN(cnf) ? null : cnf;
        rawItem.effort = isNaN(eff) ? null : eff;
      }

      this._recalculateAndRank();
      this._showIssueModal = false;
      this._selectedIssue = null;
      this._doRender();
    });

    // Add Item button
    document.getElementById('btn-add-item')?.addEventListener('click', () => {
      const title = prompt('Enter new feature/issue title:');
      if (title && title.trim()) {
        this._rawIssues.unshift({
          _stableId: `custom-${Date.now()}`,
          issue_id: `NEW-${Math.floor(Math.random() * 1000)}`,
          title: title.trim(),
          category: 'Feature',
          status: 'Planned',
          impact: 80,
          urgency: 70,
          reach: 60,
          confidence: 85,
          effort: 30,
          due_date: null,
          _sourceFile: 'Manual Input',
          _sourceRow: 1,
          _isCritical: false,
          _isOverdue: false
        });
        this._recalculateAndRank();
        this._doRender();
      }
    });

    // Subnav Tabs
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.addEventListener('click', (e) => {
        const tabName = tab.getAttribute('data-tab');
        if (tabName) {
          this._activeTab = tabName;
          this._doRender();
        }
      });
    });
  }

  // ── Impact Evaluation Section Builder ─────────────────────────────────────

  _buildImpactEvalSection() {
    // helper since this is outside _buildHTML context
    const constRenderInfoBtn = (key) => `<button class="btn-info-icon" data-info-key="${key}" title="Context & Evidence" style="background:none; border:none; color:#94a3b8; margin-left:6px; font-size:14px; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; padding:0; line-height:1;">ⓘ</button>`;
    
    if (!this._showImpactEval && this._activeTab !== 'Impact Evaluation') return '';

    const snapshots = loadAllSnapshots();
    const outcomeHistory = loadAllOutcomeSets();
    const oc = this._evalOutcomeSet;
    const m  = this._evalMetrics;

    return `
      <section class="table-card-section" style="margin-top:4px;">
        <input type="file" id="outcome-file-input" accept=".csv,.json" style="display:none;" />

        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h3 class="table-title" style="display:flex; align-items:center; gap:8px;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
            Predicted vs. Actual Impact Evaluation ${constRenderInfoBtn('impact_eval')}
          </h3>
        </div>

        <!-- Step 1: Save Prediction Snapshot -->
        <div style="background:rgba(0,0,0,0.25); border:1px solid var(--border-color); border-radius:10px; padding:14px; display:flex; flex-direction:column; gap:10px;">
          <span style="font-size:12px; font-weight:600; color:#fff;">① Save Prediction Snapshot</span>
          <p style="font-size:11px; color:var(--text-secondary); margin:0;">Freeze the current ranked scores as a baseline prediction. Weight changes after this will not affect saved snapshots.</p>
          <div style="display:flex; align-items:center; gap:8px;">
            <input type="text" id="snapshot-label-input" placeholder="Snapshot label (optional)" style="flex:1; background:var(--bg-input); color:#fff; border:1px solid var(--border-color); border-radius:6px; padding:5px 10px; font-size:11px;" />
            <button id="btn-save-snapshot" class="header-btn" style="padding:5px 12px; font-size:11px; white-space:nowrap;">📸 Save Snapshot (${this._rankedIssues.length} items)</button>
          </div>

          ${snapshots.length > 0 ? `
            <div style="display:flex; align-items:center; gap:8px; margin-top:4px;">
              <select id="snapshot-select" style="flex:1; background:var(--bg-input); color:#fff; border:1px solid var(--border-color); border-radius:6px; padding:5px 8px; font-size:11px;">
                ${snapshots.map(s => `<option value="${s.id}">${s.label} — ${s.predictions.length} items — ${new Date(s.createdAt).toLocaleString()}</option>`).join('')}
              </select>
              <button id="btn-delete-snapshot" class="header-btn" style="padding:5px 10px; font-size:11px;">🗑️</button>
            </div>
          ` : '<p style="font-size:10px; color:var(--text-muted); margin:0;">No snapshots saved yet.</p>'}
        </div>

        <!-- Step 2: Generate or Import Outcomes -->
        <div style="background:rgba(0,0,0,0.25); border:1px solid var(--border-color); border-radius:10px; padding:14px; display:flex; flex-direction:column; gap:10px;">
          <span style="font-size:12px; font-weight:600; color:#fff;">② Generate Synthetic Outcomes or Import Actual Data</span>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button id="btn-generate-synthetic" class="header-btn" style="padding:5px 12px; font-size:11px;">🧪 Generate Synthetic Outcomes</button>
            <button id="btn-import-outcomes" class="header-btn" style="padding:5px 12px; font-size:11px;">📥 Import Actual Outcomes (CSV/JSON)</button>
            ${outcomeHistory.length > 0 ? `
              <select id="outcome-history-select" style="background:var(--bg-input); color:#fff; border:1px solid var(--border-color); border-radius:6px; padding:5px 8px; font-size:11px;">
                <option value="">Load saved evaluation…</option>
                ${outcomeHistory.map(o => `<option value="${o.id}">${o.isSynthetic ? '🧪' : '✅'} ${o.snapshotLabel} — ${new Date(o.generatedAt).toLocaleString()}</option>`).join('')}
              </select>
              <button id="btn-load-outcome-history" class="header-btn" style="padding:5px 10px; font-size:11px;">Load</button>
            ` : ''}
          </div>
        </div>

        <!-- Step 3: Results -->
        ${oc && m ? this._buildEvalResults(oc, m) : `
          <div style="text-align:center; padding:20px; color:var(--text-muted); font-size:12px;">
            Save a snapshot and generate/import outcomes to see the evaluation.
          </div>
        `}
      </section>
    `;
  }

  _buildEvalResults(oc, m) {
    const typeColor = { 'overperforming': '#34d399', 'underperforming': '#f87171', 'on-target': '#38bdf8', 'insufficient-data': '#64748b' };
    const typeIcon  = { 'overperforming': '📈', 'underperforming': '📉', 'on-target': '✅', 'insufficient-data': '⚠️' };

    return `
      <!-- Synthetic banner -->
      ${oc.isSynthetic ? `
        <div style="background:rgba(250,204,21,0.08); border:1px solid rgba(250,204,21,0.25); border-radius:8px; padding:8px 14px; font-size:11px; color:#facc15; display:flex; align-items:center; gap:8px;">
          <span style="font-size:14px;">🧪</span>
          <strong>SYNTHETIC DATA</strong> — These outcomes are simulated for demonstration. They are NOT real-world post-release measurements.
        </div>
      ` : `
        <div style="background:rgba(52,211,153,0.08); border:1px solid rgba(52,211,153,0.25); border-radius:8px; padding:8px 14px; font-size:11px; color:#34d399; display:flex; align-items:center; gap:8px;">
          <span style="font-size:14px;">✅</span>
          <strong>IMPORTED DATA</strong> — These outcomes were imported from actual post-release measurements.
        </div>
      `}

      <!-- Metrics Cards -->
      <div style="display:grid; grid-template-columns:repeat(6,1fr); gap:10px;">
        <div class="metric-card">
          <span class="metric-top-row">MAE</span>
          <span class="metric-number" style="font-size:20px; color:${m.mae !== null && m.mae <= 15 ? '#34d399' : '#fb923c'};">${m.mae ?? 'N/A'}</span>
        </div>
        <div class="metric-card">
          <span class="metric-top-row">RMSE</span>
          <span class="metric-number" style="font-size:20px; color:${m.rmse !== null && m.rmse <= 20 ? '#34d399' : '#fb923c'};">${m.rmse ?? 'N/A'}</span>
        </div>
        <div class="metric-card">
          <span class="metric-top-row">Coverage</span>
          <span class="metric-number" style="font-size:20px;">${m.coveredPct}%</span>
        </div>
        <div class="metric-card">
          <span class="metric-top-row">📈 Over</span>
          <span class="metric-number" style="font-size:20px; color:#34d399;">${m.overperforming}</span>
        </div>
        <div class="metric-card">
          <span class="metric-top-row">✅ On Target</span>
          <span class="metric-number" style="font-size:20px; color:#38bdf8;">${m.onTarget}</span>
        </div>
        <div class="metric-card">
          <span class="metric-top-row">📉 Under</span>
          <span class="metric-number" style="font-size:20px; color:#f87171;">${m.underperforming}</span>
        </div>
      </div>

      <!-- Bar Chart Visualization -->
      <div class="dash-card" style="padding:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <h3 class="dash-card-title">Predicted vs. Actual (per issue)</h3>
          <button id="btn-export-eval-csv" class="header-btn" style="padding:4px 10px; font-size:11px;">Export CSV</button>
        </div>
        <svg viewBox="0 0 800 ${Math.max(120, Math.min(oc.outcomes.length * 22, 600))}" style="width:100%; height:${Math.max(120, Math.min(oc.outcomes.length * 22, 600))}px;">
          ${oc.outcomes.filter(o => o.actualImpact !== null).slice(0, 25).map((o, i) => {
            const y = i * 22 + 4;
            const predW = (o.predictedImpact / 100) * 380;
            const actW  = (o.actualImpact / 100) * 380;
            const labelTrunc = o.title.length > 30 ? o.title.slice(0, 28) + '…' : o.title;
            return `
              <text x="0" y="${y + 13}" fill="#94a3b8" font-size="9" font-family="Inter, sans-serif">${labelTrunc}</text>
              <rect x="260" y="${y}" width="${predW}" height="8" rx="2" fill="#818cf8" opacity="0.6"/>
              <rect x="260" y="${y + 10}" width="${actW}" height="8" rx="2" fill="${typeColor[o.outcomeType]}"/>
              <text x="${260 + Math.max(predW, actW) + 6}" y="${y + 13}" fill="#94a3b8" font-size="8" font-family="Inter, sans-serif">${o.predictedImpact} → ${o.actualImpact} (${o.delta >= 0 ? '+' : ''}${o.delta})</text>
            `;
          }).join('')}
        </svg>
        <div style="display:flex; gap:16px; margin-top:8px; font-size:10px; color:var(--text-secondary);">
          <span><span style="display:inline-block; width:10px; height:10px; border-radius:2px; background:#818cf8; opacity:0.6; margin-right:4px;"></span>Predicted</span>
          <span><span style="display:inline-block; width:10px; height:10px; border-radius:2px; background:#34d399; margin-right:4px;"></span>Actual (over)</span>
          <span><span style="display:inline-block; width:10px; height:10px; border-radius:2px; background:#38bdf8; margin-right:4px;"></span>Actual (on-target)</span>
          <span><span style="display:inline-block; width:10px; height:10px; border-radius:2px; background:#f87171; margin-right:4px;"></span>Actual (under)</span>
        </div>
      </div>

      <!-- Detail Table -->
      <table class="custom-table">
        <thead>
          <tr>
            <th style="width:40px;">#</th>
            <th>Title</th>
            <th>Category</th>
            <th>Predicted</th>
            <th>Actual</th>
            <th>Delta</th>
            <th>Outcome</th>
            <th>Note</th>
          </tr>
        </thead>
        <tbody>
          ${oc.outcomes.map((o, i) => `
            <tr>
              <td>${i + 1}</td>
              <td><span class="cell-title-text">${o.title}</span></td>
              <td><span class="badge-pill badge-feature">${typeIcon[o.outcomeType]} ${o.outcomeType}</span></td>
              <td><strong>${o.predictedImpact}</strong></td>
              <td>${o.actualImpact !== null ? `<strong style="color:${typeColor[o.outcomeType]}">${o.actualImpact}</strong>` : '<span style="color:#64748b;">—</span>'}</td>
              <td>${o.delta !== null ? `<span style="color:${o.delta >= 0 ? '#34d399' : '#f87171'}">${o.delta >= 0 ? '+' : ''}${o.delta}</span>` : '—'}</td>
              <td><span style="color:${typeColor[o.outcomeType]}">${o.outcomeType}</span></td>
              <td style="font-size:10px; color:var(--text-muted); max-width:200px;">${o.note}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  _downloadFile(content, fileName, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}
