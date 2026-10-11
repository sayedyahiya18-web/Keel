// ─── WORKER #2: PRD & SPECS WORKSTATION VIEW ─────────────────────────────
// Primary Requirements & Technical Specifications Intelligence Center
// Strictly adheres to KEEL light theme and the visual reference architecture.

import { audio } from './audio.js';
import confetti from 'canvas-confetti';
import { PRD_KPIS, PRD_DOCUMENTS, CHANGE_IMPACT_DATA } from './prdSpecsData.js';

export class PRDSpecsView {
  constructor(options = {}) {
    this.options = options;
    this.onNavigate = options.onNavigate || (() => {});
    
    // State
    this.selectedDocId = 'payment-redesign';
    this.activeDocTab = 'summary'; // 'summary', 'requirements', 'stories', 'ac', 'design', 'code', 'traceability', 'changes'
    this.activeWorkerTab = 'overview'; // 'overview', 'prds', 'specs', 'traceability', 'analysis', 'changes', 'settings'
    this.activeSidebarFilter = 'all-prds';
    this.searchQuery = '';
    this.selectedRequirement = null;
    this.activeModal = null; // 'new-prd', 'configure', 'fix-gap', 'export', 'req-detail'
    this.activeGap = null;
    this.isGeneratingPRD = false;
    this.generationStep = 0;
  }

  getSelectedDoc() {
    return PRD_DOCUMENTS.find(d => d.id === this.selectedDocId) || PRD_DOCUMENTS[0];
  }

  render(container, context = {}) {
    this.container = container;
    this.context = context;
    const doc = this.getSelectedDoc();

    // Filter documents based on search
    const filteredDocs = PRD_DOCUMENTS.filter(d => {
      const matchSearch = d.title.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                          d.version.toLowerCase().includes(this.searchQuery.toLowerCase());
      if (this.activeSidebarFilter === 'all-prds') return matchSearch;
      if (this.activeSidebarFilter === 'specs') return matchSearch && d.type === 'spec';
      if (this.activeSidebarFilter === 'stories') return matchSearch && d.type === 'stories';
      if (this.activeSidebarFilter === 'api') return matchSearch && d.type === 'api';
      if (this.activeSidebarFilter === 'design') return matchSearch && d.type === 'design';
      return matchSearch;
    });

    container.innerHTML = `
      <div class="prd-specs-workspace">
        
        <!-- ── SUB-HEADER BAR (Worker #2 Meta & Integrations) ───────── -->
        <div class="psw-sub-bar">
          <div class="psw-sub-left">
            <button class="psw-back-btn" id="btn-psw-back" title="Back to Squad View">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
            </button>
            <span class="psw-worker-tag">Worker #2 — PRD & Specs</span>
            <span class="psw-status-badge active">
              <span class="psw-dot"></span> Active
            </span>
          </div>

          <div class="psw-sub-right">
            <div class="psw-tools-strip">
              <span class="psw-tools-label">Tools Connected:</span>
              <div class="psw-tools-icons">
                <span class="psw-tool-icon linear" title="Linear">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M3 12l9-9 9 9-9 9-9-9zm9-6.36L5.64 12 12 18.36 18.36 12 12 5.64z"/></svg>
                </span>
                <span class="psw-tool-icon figma" title="Figma">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 2a4 4 0 0 0 0 8h4V2H8zm8 0h-4v8h4a4 4 0 0 0 0-8zm-8 8a4 4 0 0 0 0 8h4v-8H8zm8 0h-4v8h4a4 4 0 0 0 0-8zm-8 8a4 4 0 0 0 0 8 4 4 0 0 0 4-4v-4H8z"/></svg>
                </span>
                <span class="psw-tool-icon github" title="GitHub">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.1-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2z"/></svg>
                </span>
                <span class="psw-tool-icon jira" title="Jira">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M11.53 2c0 5.27 4.27 9.54 9.54 9.54v2.93c-6.88 0-12.47-5.59-12.47-12.47H11.53zM8.6 6.94c0 3.65 2.96 6.61 6.61 6.61v2.93a9.54 9.54 0 0 1-9.54-9.54H8.6zm-2.93 4.94c0 2.03 1.65 3.68 3.68 3.68v2.93A6.61 6.61 0 0 1 2.74 11.88h2.93z"/></svg>
                </span>
                <span class="psw-tool-badge-more">+4</span>
              </div>
            </div>
            <button class="psw-config-btn" id="btn-psw-config">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
              <span>Configure</span>
            </button>
          </div>
        </div>

        <!-- ── MAIN WORKER BANNER & SUB-NAV ───────────────────────────── -->
        <header class="psw-hero-banner">
          <div class="psw-hero-title-box">
            <div class="psw-hero-glyph">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
            </div>
            <div>
              <h1 class="psw-hero-title">Worker #2 — PRD & Specs</h1>
              <p class="psw-hero-sub">Convert product ideas into structured, traceable engineering requirements.</p>
            </div>
          </div>

          <nav class="psw-worker-tabs">
            <button class="psw-tab ${this.activeWorkerTab === 'overview' ? 'active' : ''}" data-wtab="overview">Overview</button>
            <button class="psw-tab ${this.activeWorkerTab === 'prds' ? 'active' : ''}" data-wtab="prds">PRDs</button>
            <button class="psw-tab ${this.activeWorkerTab === 'specs' ? 'active' : ''}" data-wtab="specs">Specs</button>
            <button class="psw-tab ${this.activeWorkerTab === 'traceability' ? 'active' : ''}" data-wtab="traceability">Traceability</button>
            <button class="psw-tab ${this.activeWorkerTab === 'analysis' ? 'active' : ''}" data-wtab="analysis">Analysis</button>
            <button class="psw-tab ${this.activeWorkerTab === 'changes' ? 'active' : ''}" data-wtab="changes">Changes</button>
            <button class="psw-tab ${this.activeWorkerTab === 'settings' ? 'active' : ''}" data-wtab="settings">Settings</button>
          </nav>
        </header>

        <!-- ── TOP 5 KPI METRICS STRIP ───────────────────────────────── -->
        <section class="psw-kpi-strip">
          ${PRD_KPIS.map(kpi => `
            <div class="psw-kpi-card" data-kpi="${kpi.id}">
              <div class="psw-kpi-icon-box ${kpi.icon}">
                ${this.renderKpiIcon(kpi.icon)}
              </div>
              <div class="psw-kpi-content">
                <div class="psw-kpi-val">${kpi.value}</div>
                <div class="psw-kpi-label">${kpi.label}</div>
                ${kpi.progressBar ? `
                  <div class="psw-kpi-progress">
                    <div class="psw-kpi-bar" style="width: ${kpi.progressBar}%;"></div>
                  </div>
                ` : `
                  <div class="psw-kpi-sub ${kpi.changeType}">${kpi.change}</div>
                `}
              </div>
            </div>
          `).join('')}
        </section>

        <!-- ── MAIN 4-COLUMN WORKSTATION BODY ────────────────────────── -->
        <div class="psw-four-col-grid">
          
          <!-- ── COL 1: DOCUMENT CONTROL CENTER (LEFT SIDEBAR) ───────── -->
          <aside class="psw-doc-sidebar">
            
            <!-- PRIMARY ACTION BUTTON WITH DROPDOWN -->
            <div class="psw-new-prd-wrap">
              <button class="psw-btn-new-prd" id="btn-new-prd">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                <span>New PRD</span>
                <svg class="chevron-down" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
              
              <div class="psw-dropdown-menu" id="dropdown-new-prd">
                <button class="psw-dd-item" data-action="new-scratch">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                  <span>Create from scratch</span>
                </button>
                <button class="psw-dd-item" data-action="new-files">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                  <span>Generate from selected files</span>
                </button>
                <button class="psw-dd-item" data-action="new-connected">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><line x1="12" y1="9" x2="17.5" y2="6.5"/><line x1="10" y1="13.5" x2="6.5" y2="17.5"/></svg>
                  <span>Generate from connected sources</span>
                </button>
                <button class="psw-dd-item" data-action="new-template">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
                  <span>Use PRD template</span>
                </button>
              </div>
            </div>

            <!-- QUICK DOCUMENT ACTIONS -->
            <div class="psw-sidebar-actions">
              <button class="psw-sbar-action" id="btn-import-doc">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                <span>Import Document</span>
              </button>
              <button class="psw-sbar-action" id="btn-from-tools">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                <span>From Connected Tools</span>
              </button>
              <button class="psw-sbar-action" id="btn-use-template">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
                <span>Use Template</span>
              </button>
            </div>

            <!-- PRD & SPECS GROUP -->
            <div class="psw-sbar-group">
              <div class="psw-group-title">PRD & SPECS</div>
              <button class="psw-nav-row ${this.activeSidebarFilter === 'all-prds' ? 'active' : ''}" data-sfilter="all-prds">
                <div class="pnr-left">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                  <span>All PRDs</span>
                </div>
                <span class="pnr-badge">12</span>
              </button>

              <button class="psw-nav-row ${this.activeSidebarFilter === 'specs' ? 'active' : ''}" data-sfilter="specs">
                <div class="pnr-left">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/></svg>
                  <span>Technical Specs</span>
                </div>
                <span class="pnr-badge">3</span>
              </button>

              <button class="psw-nav-row ${this.activeSidebarFilter === 'stories' ? 'active' : ''}" data-sfilter="stories">
                <div class="pnr-left">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                  <span>User Stories</span>
                </div>
                <span class="pnr-badge">48</span>
              </button>

              <button class="psw-nav-row ${this.activeSidebarFilter === 'api' ? 'active' : ''}" data-sfilter="api">
                <div class="pnr-left">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
                  <span>API Specs</span>
                </div>
                <span class="pnr-badge">6</span>
              </button>

              <button class="psw-nav-row ${this.activeSidebarFilter === 'design' ? 'active' : ''}" data-sfilter="design">
                <div class="pnr-left">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><line x1="4.93" y1="4.93" x2="9.17" y2="9.17"/></svg>
                  <span>Design Links</span>
                </div>
                <span class="pnr-badge">12</span>
              </button>

              <button class="psw-nav-row ${this.activeSidebarFilter === 'code' ? 'active' : ''}" data-sfilter="code">
                <div class="pnr-left">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/><line x1="14" y1="4" x2="10" y2="20"/></svg>
                  <span>Code Links</span>
                </div>
                <span class="pnr-badge">8</span>
              </button>
            </div>

            <!-- ANALYSIS GROUP -->
            <div class="psw-sbar-group">
              <div class="psw-group-title">ANALYSIS</div>
              <button class="psw-nav-row" data-sfilter="analysis-health">
                <div class="pnr-left">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                  <span>PRD Health</span>
                </div>
                <span class="pnr-badge">12</span>
              </button>

              <button class="psw-nav-row" data-sfilter="analysis-gaps">
                <div class="pnr-left">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                  <span>Gap Detection</span>
                </div>
                <span class="pnr-badge alert">6</span>
              </button>

              <button class="psw-nav-row" data-sfilter="analysis-changes">
                <div class="pnr-left">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
                  <span>Change Impact</span>
                </div>
                <span class="pnr-badge">4</span>
              </button>

              <button class="psw-nav-row" data-sfilter="analysis-traceability">
                <div class="pnr-left">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                  <span>Traceability</span>
                </div>
                <span class="pnr-badge">12</span>
              </button>
            </div>

            <!-- TEMPLATES GROUP -->
            <div class="psw-sbar-group">
              <div class="psw-group-title">TEMPLATES</div>
              <button class="psw-nav-row" data-template="prd">
                <div class="pnr-left">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
                  <span>PRD Template</span>
                </div>
              </button>
              <button class="psw-nav-row" data-template="tech-spec">
                <div class="pnr-left">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                  <span>Technical Spec Template</span>
                </div>
              </button>
              <button class="psw-nav-row" data-template="user-story">
                <div class="pnr-left">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>
                  <span>User Story Template</span>
                </div>
              </button>
              <button class="psw-nav-row" data-template="api-spec">
                <div class="pnr-left">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
                  <span>API Spec Template</span>
                </div>
              </button>
            </div>

          </aside>

          <!-- ── COL 2: PRDs & SPECIFICATIONS LIST PANEL ─────────────── -->
          <section class="psw-doc-list-col">
            <div class="pdl-header">
              <h2 class="pdl-title">PRDs & Specifications</h2>
              <div class="pdl-search-box">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input 
                  type="text" 
                  id="pdl-search-input" 
                  placeholder="Search PRDs, specs..." 
                  value="${this.searchQuery}"
                />
                <button class="pdl-filter-btn" title="Filter list">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>
                </button>
              </div>
            </div>

            <!-- DOCUMENT CARDS SCROLL -->
            <div class="pdl-cards-scroll">
              ${filteredDocs.map(item => `
                <div class="pdl-card ${item.id === this.selectedDocId ? 'selected' : ''}" data-doc-id="${item.id}">
                  <div class="pdl-icon-box" style="background:${item.bgColor};color:${item.iconColor};">
                    ${this.renderDocIcon(item.type)}
                  </div>
                  <div class="pdl-info">
                    <div class="pdl-row-top">
                      <h3 class="pdl-doc-title">${item.title}</h3>
                      <button class="pdl-dots-btn" title="More options">⋮</button>
                    </div>
                    <div class="pdl-row-bottom">
                      <span class="pdl-meta-text">${item.version} · ${item.date}</span>
                      <span class="pdl-status-pill">${item.status}</span>
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>
          </section>

          <!-- ── COL 3: MAIN PRD WORKSPACE (CENTRAL DOCUMENT VIEWER) ─── -->
          <main class="psw-central-workspace">
            
            <!-- DOCUMENT TOP CARD -->
            <div class="pcw-doc-card">
              <div class="pcw-header-left">
                <div class="pcw-doc-icon-large" style="background:${doc.bgColor};color:${doc.iconColor};">
                  ${this.renderDocIcon(doc.type)}
                </div>
                <div>
                  <div class="pcw-title-row">
                    <h2 class="pcw-doc-title">${doc.title}</h2>
                    <span class="pcw-analyzed-badge">
                      <span class="pcw-dot"></span> Analyzed
                    </span>
                  </div>
                  <span class="pcw-doc-sub">${doc.version} · Last updated ${doc.date}</span>
                </div>
              </div>

              <div class="pcw-header-actions">
                <button class="pcw-action-btn" id="btn-edit-prd">Edit</button>
                <button class="pcw-action-btn" id="btn-share-prd">Share</button>
                <div class="pcw-export-wrap">
                  <button class="pcw-action-btn export" id="btn-export-prd">
                    <span>Export</span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
                  </button>
                  <div class="pcw-export-dropdown" id="dropdown-export">
                    <button class="pcw-exp-item" data-export="pdf">Export as PDF</button>
                    <button class="pcw-exp-item" data-export="md">Export as Markdown</button>
                    <button class="pcw-exp-item" data-export="docx">Export as DOCX</button>
                  </div>
                </div>
              </div>
            </div>

            <!-- DOCUMENT INTERNAL TABS -->
            <nav class="pcw-doc-tabs">
              <button class="pcw-tab ${this.activeDocTab === 'summary' ? 'active' : ''}" data-dtab="summary">Summary</button>
              <button class="pcw-tab ${this.activeDocTab === 'requirements' ? 'active' : ''}" data-dtab="requirements">Requirements</button>
              <button class="pcw-tab ${this.activeDocTab === 'stories' ? 'active' : ''}" data-dtab="stories">User Stories</button>
              <button class="pcw-tab ${this.activeDocTab === 'ac' ? 'active' : ''}" data-dtab="ac">Acceptance Criteria</button>
              <button class="pcw-tab ${this.activeDocTab === 'design' ? 'active' : ''}" data-dtab="design">Design Links</button>
              <button class="pcw-tab ${this.activeDocTab === 'code' ? 'active' : ''}" data-dtab="code">Code Links</button>
            </nav>

            <!-- TAB CONTENT AREA -->
            <div class="pcw-tab-content">
              ${this.renderDocTabContent(doc)}
            </div>

          </main>

          <!-- ── COL 4: RIGHT-SIDE INTELLIGENCE PANEL ────────────────── -->
          <aside class="psw-intelligence-panel">
            
            <!-- 1. PRD HEALTH SCORE -->
            <section class="pip-card prd-health-card">
              <h3 class="pip-card-title">PRD Health Score</h3>
              
              <div class="pip-health-gauge-box">
                <div class="pip-gauge-circle">
                  <svg width="110" height="110" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="50" fill="none" stroke="#E2E8F0" stroke-width="10"/>
                    <circle 
                      cx="60" cy="60" r="50" fill="none" stroke="#10B981" stroke-width="10"
                      stroke-dasharray="314.16" 
                      stroke-dashoffset="${314.16 * (1 - doc.healthScore.score / 100)}"
                      stroke-linecap="round"
                      transform="rotate(-90 60 60)"
                    />
                  </svg>
                  <div class="pip-gauge-center">
                    <span class="pip-gauge-num">${doc.healthScore.score}%</span>
                    <span class="pip-gauge-grade">${doc.healthScore.rating}</span>
                  </div>
                </div>
              </div>

              <!-- HEALTH CHECKLIST -->
              <div class="pip-health-checklist">
                ${(doc.healthScore.checklist || []).map(item => `
                  <div class="pip-check-item">
                    <span class="pip-check-icon">✓</span>
                    <span class="pip-check-text">${item.label}</span>
                  </div>
                `).join('')}
              </div>
            </section>

            <!-- 2. TRACEABILITY LINKS -->
            <section class="pip-card traceability-card">
              <div class="pip-header-row">
                <h3 class="pip-card-title">Traceability Links</h3>
              </div>

              <div class="pip-links-list">
                ${doc.traceability.map(t => `
                  <div class="pip-trace-item">
                    <div class="pti-left">
                      <span class="pti-badge ${t.tool}">
                        ${this.renderSmallToolIcon(t.tool)}
                      </span>
                      <span class="pti-name">${t.type}</span>
                    </div>
                    <div class="pti-right">
                      <span class="pti-count">${t.count}</span>
                      <button class="pti-view-btn" data-view-trace="${t.type}">View</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            </section>

            <!-- 3. DETECTED GAPS / ISSUES -->
            <section class="pip-card gaps-card">
              <div class="pip-header-row">
                <h3 class="pip-card-title">Detected Gaps / Issues</h3>
                <button class="pip-view-all" id="btn-view-all-gaps">View All</button>
              </div>

              <div class="pip-gaps-list">
                ${doc.gaps.map(gap => `
                  <div class="pip-gap-item ${gap.severity.toLowerCase()}">
                    <div class="pgi-top">
                      <span class="pgi-severity-badge ${gap.severity.toLowerCase()}">${gap.severity}</span>
                      <button class="pgi-fix-btn" data-fix-gap="${gap.id}">Fix</button>
                    </div>
                    <h4 class="pgi-title">${gap.title}</h4>
                    <p class="pgi-detail">${gap.detail}</p>
                  </div>
                `).join('')}
              </div>
            </section>

          </aside>

        </div>

        <!-- ── MODALS & SLIDE-OUT DRAWERS ────────────────────────────── -->
        ${this.renderModals(doc)}

      </div>
    `;

    this.bindEvents();
  }

  // ── RENDER TAB CONTENT INSIDE CENTRAL WORKSPACE ────────────────────
  renderDocTabContent(doc) {
    if (this.activeDocTab === 'summary') {
      return `
        <div class="pcw-summary-view">
          
          <!-- A. PRD OVERVIEW -->
          <div class="pcw-section-box">
            <div class="pcw-section-header">
              <div class="psh-icon blue">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              </div>
              <h3 class="psh-title">PRD Overview</h3>
            </div>
            
            <p class="pcw-desc-paragraph">${doc.overview.description}</p>

            <div class="pcw-meta-grid">
              <div class="pcw-meta-item">
                <span class="pmi-label">Product Area</span>
                <span class="pmi-val">${doc.overview.productArea}</span>
              </div>
              <div class="pcw-meta-item">
                <span class="pmi-label">Owner</span>
                <div class="pmi-owner-pill">
                  <span class="pmi-owner-avatar">${doc.overview.ownerAvatar}</span>
                  <span class="pmi-val">${doc.overview.owner}</span>
                </div>
              </div>
              <div class="pcw-meta-item">
                <span class="pmi-label">Target Release</span>
                <span class="pmi-val">${doc.overview.targetRelease}</span>
              </div>
              <div class="pcw-meta-item">
                <span class="pmi-label">Status</span>
                <span class="pmi-status-pill in-progress">${doc.overview.status}</span>
              </div>
            </div>
          </div>

          <!-- B. KEY GOALS -->
          <div class="pcw-section-box">
            <div class="pcw-section-header">
              <div class="psh-icon orange">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
              </div>
              <h3 class="psh-title">Key Goals</h3>
            </div>

            <ul class="pcw-bullet-list">
              ${doc.goals.map(g => `<li>${g}</li>`).join('')}
            </ul>
          </div>

          <!-- C. TARGET USERS -->
          <div class="pcw-section-box">
            <div class="pcw-section-header">
              <div class="psh-icon blue">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              </div>
              <h3 class="psh-title">Target Users</h3>
            </div>

            <ul class="pcw-bullet-list">
              ${doc.targetUsers.map(u => `<li>${u}</li>`).join('')}
            </ul>
          </div>

          <!-- D. SUCCESS METRICS -->
          <div class="pcw-section-box">
            <div class="pcw-section-header">
              <div class="psh-icon blue">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
              </div>
              <h3 class="psh-title">Success Metrics</h3>
            </div>

            <div class="pcw-metrics-grid">
              ${doc.successMetrics.map(m => `
                <div class="pcw-metric-cell">
                  <span class="pmc-name">• ${m.name}</span>
                  <div class="pmc-targets">
                    <span class="pmc-target">Target: ${m.target}</span>
                    <span class="pmc-base">Baseline: ${m.baseline}</span>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

        </div>
      `;
    }

    if (this.activeDocTab === 'requirements') {
      return `
        <div class="pcw-requirements-view">
          <div class="prv-toolbar">
            <div class="prv-search">
              <input type="text" placeholder="Filter requirements..." id="prv-filter-input" />
            </div>
            <div class="prv-actions">
              <button class="prv-btn primary" id="btn-add-requirement">+ Add Requirement</button>
            </div>
          </div>

          <div class="prv-table-wrap">
            <table class="prv-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Requirement</th>
                  <th>Type</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Confidence</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${doc.requirements.map(r => `
                  <tr class="prv-row" data-req-id="${r.id}">
                    <td class="prv-id-cell"><strong>${r.id}</strong></td>
                    <td class="prv-desc-cell">
                      <span>${r.text}</span>
                      <div class="prv-artifacts-preview">
                        ${(r.linkedArtifacts || []).map(a => `<span class="prv-art-pill">${a}</span>`).join('')}
                      </div>
                    </td>
                    <td><span class="prv-type-badge">${r.type}</span></td>
                    <td><span class="prv-prio-badge ${r.priority.toLowerCase()}">${r.priority}</span></td>
                    <td><span class="prv-status-badge ${r.status === 'Approved' ? 'approved' : 'review'}">${r.status}</span></td>
                    <td><span class="prv-conf">${r.confidence}</span></td>
                    <td>
                      <button class="prv-inspect-btn" data-req-inspect="${r.id}">Inspect →</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    if (this.activeDocTab === 'stories') {
      return `
        <div class="pcw-stories-view">
          <div class="psv-toolbar">
            <div>
              <h3 class="psv-title">Generated User Stories (${doc.userStories.length})</h3>
              <p class="psv-sub">Connected directly to Jira Epics and Linear engineering queues.</p>
            </div>
            <button class="psv-btn primary" id="btn-gen-story">+ Generate Story</button>
          </div>

          <div class="psv-cards-list">
            ${doc.userStories.map(s => `
              <div class="psv-card">
                <div class="psv-card-top">
                  <div class="psv-top-left">
                    <span class="psv-id-badge">${s.id}</span>
                    <span class="psv-prio-badge ${s.priority.toLowerCase()}">${s.priority}</span>
                    <span class="psv-req-ref">Ref: ${s.reqId}</span>
                  </div>
                  <div class="psv-top-right">
                    <span class="psv-jira-pill">Jira ${s.jiraLink}</span>
                    <span class="psv-status-pill">${s.status}</span>
                  </div>
                </div>

                <p class="psv-story-text">"${s.story}"</p>

                <div class="psv-ac-box">
                  <div class="psv-ac-title">Acceptance Criteria</div>
                  <ul class="psv-ac-list">
                    ${s.acceptanceCriteria.map(ac => `<li>${ac}</li>`).join('')}
                  </ul>
                </div>

                <div class="psv-card-footer">
                  <button class="psv-action-btn push-jira" data-push-jira="${s.id}">Push to Jira</button>
                  <button class="psv-action-btn push-linear" data-push-linear="${s.id}">Push to Linear</button>
                  <button class="psv-action-btn" data-regen-story="${s.id}">Regenerate</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (this.activeDocTab === 'ac') {
      return `
        <div class="pcw-ac-view">
          <div class="pac-toolbar">
            <h3 class="pac-title">Structured Acceptance Criteria</h3>
            <button class="pac-btn primary" id="btn-add-ac">+ New Scenario</button>
          </div>

          <div class="pac-scenarios-list">
            ${doc.acceptanceCriteriaList.map(ac => `
              <div class="pac-scenario-card">
                <div class="pac-top">
                  <div class="pac-id-group">
                    <span class="pac-id">${ac.id}</span>
                    <h4 class="pac-name">${ac.title}</h4>
                  </div>
                  <div class="pac-meta">
                    <span class="pac-type-badge">${ac.type}</span>
                    <span class="pac-ref">Ref: ${ac.linkedReq}</span>
                  </div>
                </div>

                <pre class="pac-gherkin-block">${ac.scenario}</pre>
                
                <div class="pac-card-actions">
                  <button class="pac-btn-sm approve">Approve AC</button>
                  <button class="pac-btn-sm">Link Test Case</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (this.activeDocTab === 'design') {
      return `
        <div class="pcw-design-view">
          <div class="pdv-toolbar">
            <h3 class="pdv-title">Linked Figma Design References</h3>
            <button class="pdv-btn primary" id="btn-link-figma">+ Link Figma Screen</button>
          </div>

          <div class="pdv-cards-grid">
            ${doc.designLinks.map(dl => `
              <div class="pdv-card">
                <div class="pdv-card-header">
                  <div class="pdv-figma-badge">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 2a4 4 0 0 0 0 8h4V2H8zm8 0h-4v8h4a4 4 0 0 0 0-8zm-8 8a4 4 0 0 0 0 8h4v-8H8zm8 0h-4v8h4a4 4 0 0 0 0-8zm-8 8a4 4 0 0 0 0 8 4 4 0 0 0 4-4v-4H8z"/></svg>
                  </div>
                  <div>
                    <h4 class="pdv-doc-name">${dl.name}</h4>
                    <span class="pdv-sub">${dl.components} mapped components</span>
                  </div>
                </div>
                <div class="pdv-card-footer">
                  <span class="pdv-status ${dl.status === 'Synced' ? 'synced' : 'review'}">${dl.status}</span>
                  <a href="${dl.url}" target="_blank" class="pdv-open-link">Open in Figma ↗</a>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (this.activeDocTab === 'code') {
      return `
        <div class="pcw-code-view">
          <div class="pcd-toolbar">
            <h3 class="pcd-title">Engineering Artifacts & Code Links</h3>
            <button class="pcd-btn primary" id="btn-link-repo">+ Link Repository PR</button>
          </div>

          <div class="pcd-list">
            ${doc.codeLinks.map(cl => `
              <div class="pcd-row">
                <div class="pcd-icon-box">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
                </div>
                <div class="pcd-details">
                  <div class="pcd-name">${cl.name}</div>
                  <span class="pcd-meta">${cl.repo} · Branch: ${cl.branch} · PR ${cl.pr}</span>
                </div>
                <button class="pcd-view-btn">View Diff ↗</button>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    return '';
  }

  // ── MODALS & DRAWERS RENDERER ──────────────────────────────────────
  renderModals(doc) {
    let modalHtml = '';

    // NEW PRD WIZARD MODAL
    if (this.activeModal === 'new-prd') {
      modalHtml = `
        <div class="psw-modal-overlay">
          <div class="psw-modal-dialog">
            <div class="pmd-header">
              <div class="pmd-title-group">
                <div class="pmd-icon-box">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                </div>
                <div>
                  <h3 class="pmd-title">Create or Generate New PRD</h3>
                  <p class="pmd-sub">Select a mode to ingest, synthesize, or author requirements.</p>
                </div>
              </div>
              <button class="pmd-close-btn" id="btn-close-modal">✕</button>
            </div>

            <div class="pmd-body">
              ${this.isGeneratingPRD ? `
                <div class="pmd-gen-progress-box">
                  <h4 class="pgpb-title">Synthesizing Connected Product Intelligence...</h4>
                  <div class="pgpb-steps-list">
                    <div class="pgpb-step ${this.generationStep >= 1 ? 'done' : 'active'}">
                      <span class="step-num">${this.generationStep > 1 ? '✓' : '1'}</span>
                      <span>Collecting sources from Jira, Figma, & telemetry</span>
                    </div>
                    <div class="pgpb-step ${this.generationStep >= 2 ? 'done' : (this.generationStep === 2 ? 'active' : 'pending')}">
                      <span class="step-num">${this.generationStep > 2 ? '✓' : '2'}</span>
                      <span>Extracting requirements and user stories</span>
                    </div>
                    <div class="pgpb-step ${this.generationStep >= 3 ? 'done' : (this.generationStep === 3 ? 'active' : 'pending')}">
                      <span class="step-num">${this.generationStep > 3 ? '✓' : '3'}</span>
                      <span>Resolving duplicates and detecting edge cases</span>
                    </div>
                    <div class="pgpb-step ${this.generationStep >= 4 ? 'done' : (this.generationStep === 4 ? 'active' : 'pending')}">
                      <span class="step-num">${this.generationStep >= 4 ? '✓' : '4'}</span>
                      <span>Generating traceability graph and PRD health report</span>
                    </div>
                  </div>
                </div>
              ` : `
                <div class="pmd-options-grid">
                  <div class="pmd-opt-card" data-mode="scratch">
                    <div class="poc-icon">✍️</div>
                    <h4 class="poc-title">Create from Scratch</h4>
                    <p class="poc-desc">Write requirements manually in KEEL's structured editor.</p>
                  </div>
                  <div class="pmd-opt-card" data-mode="files">
                    <div class="poc-icon">📁</div>
                    <h4 class="poc-title">From Selected Files</h4>
                    <p class="poc-desc">Ingest raw customer interviews, RFP documents, or research notes.</p>
                  </div>
                  <div class="pmd-opt-card featured" data-mode="connected">
                    <div class="poc-badge">Recommended</div>
                    <div class="poc-icon">⚡</div>
                    <h4 class="poc-title">From Connected Tools</h4>
                    <p class="poc-desc">Autonomous synthesis from live Jira epics, Linear backlogs, and Figma frames.</p>
                  </div>
                  <div class="pmd-opt-card" data-mode="template">
                    <div class="poc-icon">📑</div>
                    <h4 class="poc-title">Use PRD Template</h4>
                    <p class="poc-desc">Standard Silicon Valley B2B SaaS / Consumer product blueprint.</p>
                  </div>
                </div>
              `}
            </div>

            <div class="pmd-footer">
              <button class="pmd-btn-cancel" id="btn-cancel-modal">Cancel</button>
              ${!this.isGeneratingPRD ? `
                <button class="pmd-btn-primary" id="btn-start-gen">Start Generation →</button>
              ` : ''}
            </div>
          </div>
        </div>
      `;
    }

    // REQUIREMENT DETAIL DRAWER
    if (this.activeModal === 'req-detail' && this.selectedRequirement) {
      const req = this.selectedRequirement;
      modalHtml = `
        <div class="psw-drawer-overlay">
          <div class="psw-drawer-panel">
            <div class="pdp-header">
              <div>
                <span class="pdp-id">${req.id}</span>
                <h3 class="pdp-title">${req.type} Requirement</h3>
              </div>
              <button class="pdp-close-btn" id="btn-close-drawer">✕</button>
            </div>

            <div class="pdp-body">
              <div class="pdp-field">
                <label>Specification</label>
                <p class="pdp-spec-text">${req.text}</p>
              </div>

              <div class="pdp-meta-row">
                <div>
                  <label>Priority</label>
                  <span class="pdp-prio ${req.priority.toLowerCase()}">${req.priority}</span>
                </div>
                <div>
                  <label>Status</label>
                  <span class="pdp-status">${req.status}</span>
                </div>
                <div>
                  <label>Confidence</label>
                  <span class="pdp-conf">${req.confidence}</span>
                </div>
              </div>

              <div class="pdp-field">
                <label>Source Evidence</label>
                <div class="pdp-source-box">
                  <span class="pdp-src-icon">📍</span>
                  <span>${req.source}</span>
                </div>
              </div>

              <div class="pdp-field">
                <label>Linked Artifacts (${(req.linkedArtifacts || []).length})</label>
                <div class="pdp-artifacts-list">
                  ${(req.linkedArtifacts || []).map(a => `
                    <div class="pdp-art-item">
                      <span>${a}</span>
                      <button class="pdp-art-btn">Inspect ↗</button>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>

            <div class="pdp-footer">
              <button class="pdp-btn approve" id="btn-approve-req">Approve Requirement</button>
              <button class="pdp-btn reject" id="btn-reject-req">Flag Issue</button>
            </div>
          </div>
        </div>
      `;
    }

    // FIX GAP MODAL
    if (this.activeModal === 'fix-gap' && this.activeGap) {
      const gap = this.activeGap;
      modalHtml = `
        <div class="psw-modal-overlay">
          <div class="psw-modal-dialog">
            <div class="pmd-header">
              <div class="pmd-title-group">
                <span class="pgi-severity-badge ${gap.severity.toLowerCase()}">${gap.severity}</span>
                <h3 class="pmd-title">${gap.title}</h3>
              </div>
              <button class="pmd-close-btn" id="btn-close-modal">✕</button>
            </div>

            <div class="pmd-body">
              <div class="pdp-field">
                <label>Problem Statement</label>
                <p class="pdp-spec-text">${gap.detail}</p>
              </div>

              <div class="pdp-field">
                <label>KEEL AI Recommended Patch</label>
                <div class="pdp-patch-box">
                  <p>${gap.recommendation}</p>
                </div>
              </div>

              <div class="pdp-field">
                <label>Source Evidence</label>
                <span class="pdp-meta-text">${gap.source}</span>
              </div>
            </div>

            <div class="pmd-footer">
              <button class="pmd-btn-cancel" id="btn-cancel-modal">Dismiss</button>
              <button class="pmd-btn-primary" id="btn-apply-gap-fix">Apply AI Remediation ✓</button>
            </div>
          </div>
        </div>
      `;
    }

    return modalHtml;
  }

  // ── BIND ALL INTERACTIVE EVENTS ────────────────────────────────────
  bindEvents() {
    // Back button
    this.container.querySelector('#btn-psw-back')?.addEventListener('click', () => {
      audio.playKeyClick();
      this.options.onNavigate('home');
    });

    // Configure tools button
    this.container.querySelector('#btn-psw-config')?.addEventListener('click', () => {
      audio.playKeyClick();
      this.options.onNavigate('tools');
    });

    // Worker navigation tabs
    this.container.querySelectorAll('.psw-tab').forEach(t => {
      t.onclick = () => {
        this.activeWorkerTab = t.getAttribute('data-wtab');
        audio.playKeyClick();
        if (this.activeWorkerTab === 'traceability') {
          this.activeDocTab = 'code';
        } else if (this.activeWorkerTab === 'prds') {
          this.activeSidebarFilter = 'all-prds';
        } else if (this.activeWorkerTab === 'specs') {
          this.activeSidebarFilter = 'specs';
        }
        this.render(this.container, this.context);
      };
    });

    // Sidebar filters
    this.container.querySelectorAll('.psw-nav-row[data-sfilter]').forEach(r => {
      r.onclick = () => {
        this.activeSidebarFilter = r.getAttribute('data-sfilter');
        audio.playKeyClick();
        this.render(this.container, this.context);
      };
    });

    // Document search
    const searchInput = this.container.querySelector('#pdl-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        this.searchQuery = e.target.value;
        this.render(this.container, this.context);
      };
    }

    // Document selection
    this.container.querySelectorAll('.pdl-card').forEach(card => {
      card.onclick = () => {
        this.selectedDocId = card.getAttribute('data-doc-id');
        audio.playKeyClick();
        this.render(this.container, this.context);
      };
    });

    // Document internal tabs
    this.container.querySelectorAll('.pcw-tab').forEach(tab => {
      tab.onclick = () => {
        this.activeDocTab = tab.getAttribute('data-dtab');
        audio.playKeyClick();
        this.render(this.container, this.context);
      };
    });

    // New PRD button dropdown toggle
    const newPrdBtn = this.container.querySelector('#btn-new-prd');
    const newPrdDd = this.container.querySelector('#dropdown-new-prd');
    if (newPrdBtn && newPrdDd) {
      newPrdBtn.onclick = (e) => {
        e.stopPropagation();
        audio.playKeyClick();
        newPrdDd.classList.toggle('visible');
      };
    }

    // Dropdown items
    this.container.querySelectorAll('.psw-dd-item').forEach(item => {
      item.onclick = () => {
        audio.playKeyClick();
        newPrdDd?.classList.remove('visible');
        this.activeModal = 'new-prd';
        this.isGeneratingPRD = false;
        this.render(this.container, this.context);
      };
    });

    // Export button dropdown
    const exportBtn = this.container.querySelector('#btn-export-prd');
    const exportDd = this.container.querySelector('#dropdown-export');
    if (exportBtn && exportDd) {
      exportBtn.onclick = (e) => {
        e.stopPropagation();
        audio.playKeyClick();
        exportDd.classList.toggle('visible');
      };
    }

    // Export items
    this.container.querySelectorAll('.pcw-exp-item').forEach(item => {
      item.onclick = () => {
        const type = item.getAttribute('data-export');
        audio.playConnectSuccess();
        confetti({ particleCount: 30, spread: 50, origin: { y: 0.6 } });
        alert(`Exporting ${this.getSelectedDoc().title} as ${type.toUpperCase()}... File ready for download.`);
        exportDd?.classList.remove('visible');
      };
    });

    // Close modals
    this.container.querySelectorAll('#btn-close-modal, #btn-cancel-modal, #btn-close-drawer').forEach(b => {
      b.onclick = () => {
        audio.playKeyClick();
        this.activeModal = null;
        this.render(this.container, this.context);
      };
    });

    // Start generation sequence in New PRD modal
    this.container.querySelector('#btn-start-gen')?.addEventListener('click', () => {
      audio.playKeyClick();
      this.isGeneratingPRD = true;
      this.generationStep = 1;
      this.render(this.container, this.context);

      const interval = setInterval(() => {
        this.generationStep += 1;
        audio.playKeyClick();
        if (this.generationStep > 4) {
          clearInterval(interval);
          audio.playConnectSuccess();
          confetti({ particleCount: 50, spread: 60, origin: { y: 0.5 } });
          this.activeModal = null;
          this.isGeneratingPRD = false;
          this.render(this.container, this.context);
        } else {
          this.render(this.container, this.context);
        }
      }, 700);
    });

    // Inspect requirement drawer
    this.container.querySelectorAll('[data-req-inspect]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const reqId = btn.getAttribute('data-req-inspect');
        const doc = this.getSelectedDoc();
        this.selectedRequirement = doc.requirements.find(r => r.id === reqId);
        audio.playKeyClick();
        this.activeModal = 'req-detail';
        this.render(this.container, this.context);
      };
    });

    // Fix gap modal
    this.container.querySelectorAll('[data-fix-gap]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const gapId = btn.getAttribute('data-fix-gap');
        const doc = this.getSelectedDoc();
        this.activeGap = doc.gaps.find(g => g.id === gapId);
        audio.playKeyClick();
        this.activeModal = 'fix-gap';
        this.render(this.container, this.context);
      };
    });

    // Apply gap fix
    this.container.querySelector('#btn-apply-gap-fix')?.addEventListener('click', () => {
      audio.playConnectSuccess();
      confetti({ particleCount: 40, spread: 55, origin: { y: 0.5 } });
      const doc = this.getSelectedDoc();
      if (this.activeGap) {
        doc.gaps = doc.gaps.filter(g => g.id !== this.activeGap.id);
        doc.healthScore.score = Math.min(100, doc.healthScore.score + 4);
      }
      this.activeModal = null;
      this.render(this.container, this.context);
    });

    // Push to Jira / Linear
    this.container.querySelectorAll('[data-push-jira]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-push-jira');
        audio.playConnectSuccess();
        alert(`Story ${id} pushed to Jira sprint backlog with full Acceptance Criteria!`);
      };
    });

    this.container.querySelectorAll('[data-push-linear]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-push-linear');
        audio.playConnectSuccess();
        alert(`Story ${id} pushed to Linear cycle queue!`);
      };
    });

    // Close any dropdown when clicking outside
    document.addEventListener('click', () => {
      newPrdDd?.classList.remove('visible');
      exportDd?.classList.remove('visible');
    });
  }

  // ── ICONS HELPERS ──────────────────────────────────────────────────
  renderKpiIcon(type) {
    if (type === 'doc') {
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`;
    }
    if (type === 'book') {
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`;
    }
    if (type === 'check') {
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>`;
    }
    if (type === 'warning') {
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D97706" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;
    }
    if (type === 'link') {
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`;
    }
    return '';
  }

  renderDocIcon(type) {
    if (type === 'prd') {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`;
    }
    if (type === 'spec') {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/></svg>`;
    }
    if (type === 'api') {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`;
    }
    if (type === 'stories') {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`;
    }
    if (type === 'design') {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/></svg>`;
    }
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/></svg>`;
  }

  renderSmallToolIcon(tool) {
    if (tool === 'jira') return `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M11.53 2c0 5.27 4.27 9.54 9.54 9.54v2.93c-6.88 0-12.47-5.59-12.47-12.47H11.53zM8.6 6.94c0 3.65 2.96 6.61 6.61 6.61v2.93a9.54 9.54 0 0 1-9.54-9.54H8.6z"/></svg>`;
    if (tool === 'figma') return `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M8 2a4 4 0 0 0 0 8h4V2H8zm8 0h-4v8h4a4 4 0 0 0 0-8zm-8 8a4 4 0 0 0 0 8h4v-8H8z"/></svg>`;
    if (tool === 'github') return `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34z"/></svg>`;
    if (tool === 'api') return `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`;
    if (tool === 'test') return `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`;
    return `•`;
  }
}
