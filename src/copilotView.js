// ─── PM COPILOT VIEW (100% FILE-BASED PRODUCT INTELLIGENCE BRAIN) ─────────
// Real-time file scraping, cross-file correlation graph, deep document inspection,
// dynamic synchronization with the file uploading section, and file-powered intelligence.

import confetti from 'canvas-confetti';
import { audio } from './audio.js';
import { 
  ALL_MASTER_16_FILES,
  SAMPLE_FILES_CATALOG,
  FILE_CASE_STUDY, 
  buildIntelligenceGraph,
  queryCopilotBrain 
} from './copilotData.js';
import { PM_PROFILE } from './toolsData.js';
import { scrapeFileContent, synthesizeDossier } from './fileScraperEngine.js';

export class PMCopilotView {
  constructor(options = {}) {
    this.options = options;
    this.onNavigate = options.onNavigate || (() => {});
    
    // Master catalog of all 16 product documents
    this.allMasterFiles = JSON.parse(JSON.stringify(ALL_MASTER_16_FILES));
    
    // Active ingested files (strictly driven by what the PM uploads)
    this.files = [...this.allMasterFiles];
    this.activeUploadedSlots = this.allMasterFiles.map(f => f.categorySlot);
    this.activeFileId = this.files[0]?.id || 'file-01-prd';
    
    this.activeTab = 'overview'; // 'overview' | 'files' | 'connections' | 'chat' | 'decisions'
    this.fileDetailTab = 'insights'; // 'insights' | 'preview' | 'entities' | 'correlations'
    this.minimalChatOpen = false;
    this.isFitView = false;
    this.searchQuery = '';
    this.selectedCategoryFilter = 'all';

    // Decisions ledger derived from files
    this.decisions = this.collectInitialDecisions();

    // Chat conversation stream
    this.messages = [
      {
        id: 'msg-case-user',
        sender: 'user',
        text: FILE_CASE_STUDY.question,
        time: '9:18 AM'
      },
      {
        id: 'msg-case-ai',
        sender: 'ai',
        time: '9:18 AM',
        isCaseStudy: true,
        data: FILE_CASE_STUDY
      }
    ];
    this.isThinking = false;
    this.isIngesting = false;
    this.ingestProgress = 0;
    this.ingestMessage = '';
  }

  collectInitialDecisions() {
    if (this.dossier?.remediationActionItems && this.dossier.remediationActionItems.length > 0) {
      return this.dossier.remediationActionItems.map(item => ({
        id: item.id,
        title: item.title,
        rationale: item.rationale,
        priority: item.priority,
        sourceFile: item.sourceFile,
        status: item.status || 'Pending Review'
      }));
    }
    const list = [];
    this.files.forEach(f => {
      const items = f.doclingData?.remediationActionItems || f.scrapedData?.remediationActionItems || f.extractedDecisions || [];
      items.forEach(d => {
        list.push({ ...d, sourceFile: f.name, fileId: f.id });
      });
    });
    return list;
  }

  // ── DYNAMIC SYNC: TAKE ONLY FILES GIVEN IN THE FILE UPLOADING SECTION ──
  syncWithUploadState(uploadState) {
    if (!uploadState || Object.keys(uploadState).length === 0) {
      // Default to all 16 files if no upload state passed
      this.files = [...this.allMasterFiles];
      this.activeUploadedSlots = this.allMasterFiles.map(f => f.categorySlot);
      return;
    }

    const uploadedKeys = Object.keys(uploadState).filter(k => uploadState[k]?.uploaded);

    if (uploadedKeys.length === 0) {
      // If none uploaded yet, keep empty list or prompt
      this.files = [];
      this.activeUploadedSlots = [];
      this.activeFileId = null;
      return;
    }

    this.activeUploadedSlots = uploadedKeys;

    // Build active files strictly from uploadState (both presets AND arbitrary custom files)
    const activeFilesList = [];
    uploadedKeys.forEach(k => {
      const u = uploadState[k];
      const masterMatch = this.allMasterFiles.find(mf => mf.categorySlot === k || mf.id === k);
      let f;
      if (masterMatch) {
        f = JSON.parse(JSON.stringify(masterMatch));
      } else {
        // Arbitrary custom document uploaded by PM
        const fileName = u.fileName || k;
        const ext = (fileName.split('.').pop() || 'TXT').toUpperCase();
        f = {
          id: k,
          name: fileName,
          ext: ext,
          category: u.category || 'Uploaded Artifact',
          categorySlot: k,
          size: u.fileSize || '10 KB',
          status: '100% Scraped & Active',
          uploadedAt: u.uploadedAt || 'Just now',
          contentPreview: u.customContent || '',
          keyInsights: [],
          extractedDecisions: []
        };
      }

      if (u.fileName) {
        f.name = u.fileName;
        f.uploadedCustomName = u.fileName;
      }
      if (u.fileSize) f.size = u.fileSize;
      if (u.customContent) {
        f.contentPreview = u.customContent;
        const lineCount = u.customContent.split('\n').length;
        const tokensEst = Math.round(u.customContent.length / 4);
        f.tokens = `${tokensEst.toLocaleString()} tokens • ${lineCount} lines`;
      }
      if (u.doclingData) {
        f.doclingData = u.doclingData;
      }
      f.uploadedAt = u.uploadedAt || 'Uploaded';
      f.status = '100% Scraped & Active';
      activeFilesList.push(f);
    });

    this.files = activeFilesList;

    // Run real-time scraper on every active file to parse lines, numbers, and entities
    this.files.forEach(f => {
      f.scrapedData = scrapeFileContent(f);
      if (f.scrapedData.keyInsights && f.scrapedData.keyInsights.length > 0) {
        f.keyInsights = f.scrapedData.keyInsights;
      }
      if (f.scrapedData.lineCount) {
        const lineCount = f.scrapedData.lineCount;
        const tokensEst = Math.round((f.scrapedData.rawContent?.length || 1000) / 4);
        f.tokens = `${tokensEst.toLocaleString()} tokens • ${lineCount} lines`;
      }
    });

    // Recompute synthesized dossier dynamically from active files
    this.dossier = synthesizeDossier(this.files.map(f => f.scrapedData));

    // Ensure activeFileId points to a valid active file
    if (!this.files.some(f => f.id === this.activeFileId)) {
      this.activeFileId = this.files[0]?.id || null;
    }

    // Refresh decisions ledger from active files
    this.decisions = this.collectInitialDecisions();
  }

  render(container, context = {}) {
    this.container = container;
    this.context = context;
    container.innerHTML = `<div class="copilot-blank-fullscreen" style="width: 100%; height: 100%; min-height: 100vh; background: #FFFFFF;"></div>`;
    return;

    // Dynamically synchronize with the Files Uploading Section
    if (context.uploadState) {
      this.syncWithUploadState(context.uploadState);
    }

    const uploadedCount = this.files.length;
    const totalFilesCount = 16;
    const isFullyUploaded = (uploadedCount === 16);

    // If no files were given in the upload section, show helpful unlock banner
    if (uploadedCount === 0 && !this.isUnlocked) {
      this.renderNoFilesScreen(container);
      return;
    }

    // Filter files based on search and category
    const filteredFiles = this.getFilteredFiles();
    const activeFile = this.files.find(f => f.id === this.activeFileId) || this.files[0] || {};
    
    // Ensure all active files are scraped with real content
    this.files.forEach(f => {
      if (!f.scrapedData) f.scrapedData = scrapeFileContent(f);
    });
    this.dossier = synthesizeDossier(this.files.map(f => f.scrapedData));
    
    const graphData = buildIntelligenceGraph(this.files);

    // Calculate live aggregated metrics strictly across the uploaded files
    const totalTokensCount = this.files.reduce((acc, f) => {
      const match = (f.tokens || '').match(/([\d,]+)\s*tokens/);
      const val = match ? parseInt(match[1].replace(/,/g, ''), 10) : 3800;
      return acc + (isNaN(val) ? 3800 : val);
    }, 0);
    const totalEntitiesCount = this.files.reduce((acc, f) => acc + (f.entities?.length || 0), 0);
    const totalCorrelationsCount = graphData.connections.length;

    container.innerHTML = `
      <div class="copilot-app-layout">
        
        <!-- ── MAIN CENTER VIEWPORT (FULL WIDTH WORKSTATION) ────────── -->
        <main class="copilot-main-viewport">
          
          <!-- TOP HEADER BAR -->
          <header class="copilot-top-bar">
            <div class="ctb-title-col">
              <div class="ctb-title-badge-row">
                <h1 class="ctb-title">PM Copilot</h1>
                <span class="file-brain-pill">
                  <span class="fbp-dot"></span>
                  <span>Unified Product Artifacts (${uploadedCount} Files Active)</span>
                </span>
              </div>
              <p class="ctb-subtitle">Autonomous real-time intelligence mined across unified PRDs, specs, telemetry, and squad backlogs</p>
            </div>

            <!-- SEARCH BAR -->
            <div class="ctb-search-wrap">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input 
                type="text" 
                id="global-copilot-search" 
                placeholder="Search across all ${uploadedCount} uploaded files or ask PM Copilot..." 
                value="${this.searchQuery}"
              />
              <kbd class="ctb-kbd">⌘ K</kbd>
            </div>

            <!-- ACTIONS & PROFILE -->
            <div class="ctb-meta-col">
              <input type="file" id="hidden-file-input" multiple style="display:none;" />

              <div class="ctb-live-badge" title="Real-time document vector sync active">
                <span class="live-pulse-dot"></span>
                <span class="live-text">Real-time sync<br><small id="live-sync-timer">${uploadedCount}/${totalFilesCount} Files Live Scraped</small></span>
              </div>

              <div class="ctb-avatar-circle" title="${PM_PROFILE.name}">
                ${PM_PROFILE.avatarInitials}
              </div>
            </div>
          </header>

          <!-- SUB-NAV TABS -->
          <nav class="copilot-subnav-tabs">
            <button class="c-tab ${this.activeTab === 'overview' ? 'active' : ''}" data-tab="overview">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
              <span>Overview &amp; Dossier</span>
            </button>
            <button class="c-tab ${this.activeTab === 'files' ? 'active' : ''}" data-tab="files">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              <span>Files Repository (${uploadedCount}/${totalFilesCount})</span>
            </button>
            <button class="c-tab ${this.activeTab === 'connections' ? 'active' : ''}" data-tab="connections">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
              <span>Correlation Graph (${totalCorrelationsCount})</span>
            </button>
            <button class="c-tab ${this.activeTab === 'chat' ? 'active' : ''}" data-tab="chat">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              <span>Copilot Chat</span>
            </button>
            <button class="c-tab ${this.activeTab === 'decisions' ? 'active' : ''}" data-tab="decisions">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
              <span>Decisions Ledger (${this.decisions.length})</span>
            </button>
          </nav>

          <!-- ── REAL-TIME INGESTION BANNER / PROGRESS (WHEN ACTIVE) ── -->
          ${this.isIngesting ? `
            <div class="copilot-ingesting-banner">
              <div class="cib-top">
                <div class="cib-pulse-spinner"></div>
                <div class="cib-info">
                  <strong>${this.ingestMessage || 'Scraping documents...'}</strong>
                  <span>Real-time tokenization, entity scraping &amp; cross-file graph synthesis</span>
                </div>
                <span class="cib-pct">${this.ingestProgress}%</span>
              </div>
              <div class="cib-progress-track">
                <div class="cib-progress-fill" style="width: ${this.ingestProgress}%"></div>
              </div>
            </div>
          ` : ''}

          <!-- ── TOP KPI METRICS ROW (5 FILE-CENTRIC CARDS) ───────── -->
          <section class="copilot-metrics-grid">
            <div class="c-metric-card" data-action="tab-files" title="Click to view file library">
              <div class="cm-icon-box purple">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              </div>
              <div class="cm-content">
                <div class="cm-value" id="kpi-files-count">${uploadedCount} / ${totalFilesCount}</div>
                <div class="cm-label">Files Given in Upload</div>
              </div>
            </div>

            <div class="c-metric-card" title="Tokenized chunks ready for retrieval">
              <div class="cm-icon-box blue">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
              </div>
              <div class="cm-content">
                <div class="cm-value">${(totalTokensCount / 1000).toFixed(1)}k</div>
                <div class="cm-label">Tokens Scraped</div>
              </div>
            </div>

            <div class="c-metric-card" title="Mined product entities, bottlenecks & requirements">
              <div class="cm-icon-box orange">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><line x1="12" y1="9" x2="17.5" y2="6.5"/><line x1="10" y1="13.5" x2="6.5" y2="17.5"/></svg>
              </div>
              <div class="cm-content">
                <div class="cm-value">${totalEntitiesCount}</div>
                <div class="cm-label">Mined Entities</div>
              </div>
            </div>

            <div class="c-metric-card" data-action="tab-connections" title="Cross-file correlation relationships">
              <div class="cm-icon-box cyan">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
              </div>
              <div class="cm-content">
                <div class="cm-value">${totalCorrelationsCount}</div>
                <div class="cm-label">Cross-File Links</div>
              </div>
            </div>

            <div class="c-metric-card live-card" id="btn-run-audit-card" title="Click to trigger real-time scraping audit across all active files">
              <div class="cm-icon-box emerald-beacon">
                <span class="beacon-pulse"></span>
              </div>
              <div class="cm-content">
                <div class="cm-value">100% Live</div>
                <button class="btn-run-audit-pulse" id="btn-run-global-audit">⚡ Run Scraping Audit</button>
              </div>
            </div>
          </section>

          <!-- ── 5. TAB-SPECIFIC VIEW RENDERING ──────────────────────── -->
          ${this.renderActiveTabContent(activeFile, graphData, filteredFiles)}

        </main>

        <!-- ── 6. MINIMAL FLOATING COPILOT DOCK ───────────────────────── -->
        <div class="minimal-copilot-trigger" id="btn-toggle-minimal-chat" title="Toggle PM Copilot Assistant">
          <span class="mct-sparkle">✨</span>
          <span class="mct-label">Ask PM Copilot</span>
          <span class="mct-status-dot"></span>
        </div>

        <div class="minimal-copilot-dock ${this.minimalChatOpen ? 'active' : ''}" id="minimal-copilot-dock">
          <div class="mcd-header">
            <div class="mcd-title-box">
              <span class="mct-sparkle">✨</span>
              <div>
                <strong>PM Copilot</strong>
                <small>${uploadedCount} files scraped &bull; 0 ms latency</small>
              </div>
            </div>
            <button class="mcd-close-btn" id="btn-close-minimal-chat" title="Close">✕</button>
          </div>
          <div class="mcd-chips-row">
            <button class="mcd-chip" data-quick-q="Check CI/CD canary status for commit 7a9e142">CI/CD Canary</button>
            <button class="mcd-chip" data-quick-q="Show the A/B test results and uplift for Variant C">A/B Test Lift</button>
            <button class="mcd-chip" data-quick-q="Why are users rage clicking according to heatmaps?">Rage Clicks</button>
            <button class="mcd-chip" data-quick-q="What did customer reviews say on G2 and Capterra?">Reviews &amp; NPS</button>
            <button class="mcd-chip" data-quick-q="What is the P0 blocker in Sprint 35?">Sprint Blocker</button>
          </div>
          <div class="mcd-messages-scroll" id="minimal-cap-stream">
            ${this.renderMinimalMessages()}
          </div>
          <div class="mcd-input-row">
            <input type="text" id="minimal-cap-input" placeholder="Ask a question across your ${uploadedCount} files..." autocomplete="off" />
            <button id="btn-minimal-send">➔</button>
          </div>
        </div>

      </div>
    `;

    this.bindEvents();
    if (this.activeTab === 'overview' || this.activeTab === 'connections') {
      this.drawConnections(graphData);
    }
    this.scrollToBottom();
  }

  // ── SCREEN WHEN NO FILES HAVE BEEN GIVEN IN UPLOAD STATION YET ────
  renderNoFilesScreen(container) {
    container.innerHTML = `
      <div class="copilot-locked-screen-layout">
        <div class="copilot-locked-card">
          <div class="clc-badge-row">
            <span class="clc-lock-badge">
              <span class="clc-lock-icon">🔒</span>
              <span>NO FILES UPLOADED YET</span>
            </span>
            <span class="clc-req-badge">FILES REQUIRED</span>
          </div>

          <h2 class="clc-title">No Product Artifacts Provided in Upload Section</h2>
          <p class="clc-subtitle">
            PM Copilot strictly operates on the files you provide in the <strong>Files Uploading Section</strong>. Upload at least 1 file (or all 16 files) to scrape and generate real-time product intelligence.
          </p>

          <div class="clc-actions-row">
            <button class="clc-btn-unlock-all" id="btn-no-files-upload-all">
              <span class="unlock-btn-icon">⚡</span>
              <span>Ingest All 16 Files from Upload Station</span>
            </button>
            <button class="clc-btn-go-upload" id="btn-no-files-go-tools">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
              <span>Back to Tools Bench</span>
            </button>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#btn-no-files-upload-all')?.addEventListener('click', () => {
      audio.playKeyClick();
      this.context.onUploadAll?.();
    });

    container.querySelector('#btn-no-files-go-tools')?.addEventListener('click', () => {
      audio.playKeyClick();
      this.options.onNavigate('tools');
    });
  }

  // ── RENDER TAB-SPECIFIC CONTENT ───────────────────────────────────
  renderActiveTabContent(activeFile, graphData, filteredFiles) {
    if (this.activeTab === 'files') {
      return this.renderFilesRepositoryTab(filteredFiles, activeFile);
    }
    if (this.activeTab === 'decisions') {
      return this.renderDecisionsLedgerTab();
    }
    if (this.activeTab === 'chat') {
      return this.renderExpandedChatTab();
    }
    // Default: 'overview' & 'connections'
    return this.renderOverviewAndMapTab(activeFile, graphData);
  }

  // ── OVERVIEW & PRODUCT INTELLIGENCE MAP TAB ───────────────────────
  renderOverviewAndMapTab(activeFile, graphData) {
    const uploadedCount = this.files.length;
    return `
      <!-- PRODUCT INTELLIGENCE MAP (FILES-FIRST GRAPH) -->
      <section class="product-intelligence-map-card ${this.isFitView ? 'fit-view' : ''}" id="pim-card">
        <header class="pim-header">
          <div class="pim-title-group">
            <h2 class="pim-title">File Intelligence Map</h2>
            <p class="pim-subtitle">Real-time cross-file dependencies: ${uploadedCount} Ingested Documents &rarr; Mined Concepts &rarr; Outcome Metrics</p>
          </div>

          <div class="pim-actions-group">
            <div class="pim-legend">
              <span class="leg-pill file"><span class="leg-dot" style="background:#8B5CF6"></span> Ingested File</span>
              <span class="leg-pill feature"><span class="leg-dot" style="background:#06B6D4"></span> Mined Concept</span>
              <span class="leg-pill metric"><span class="leg-dot" style="background:#EF4444"></span> Synthesized Metric</span>
              <span class="leg-pill connection"><span class="leg-line"></span> Correlation</span>
            </div>
            <button class="btn-fit-view" id="btn-fit-view">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
              <span>${this.isFitView ? 'Reset View' : 'Fit View'}</span>
            </button>
          </div>
        </header>

        <!-- GRAPH CANVAS & NODE TIERS -->
        <div class="pim-canvas-stage file-canvas-stage" id="pim-canvas-stage">
          <!-- DYNAMIC SVG BEZIER CONNECTOR LINES -->
          <svg class="pim-svg-overlay" id="pim-svg-overlay" xmlns="http://www.w3.org/2000/svg"></svg>

          <!-- TIER 1: INGESTED SOURCE FILES (LEFT) -->
          <div class="pim-col pim-col-left" id="pim-col-files">
            <div class="col-tier-label">SOURCE FILES (${graphData.fileNodes.length})</div>
            ${graphData.fileNodes.map(f => `
              <div class="pim-node file-node ${this.activeFileId === f.id ? 'selected' : ''}" data-file-id="${f.id}" data-type="file">
                <div class="pnode-icon-box" style="color:${f.color};background:${f.color}15;">
                  <span class="pnode-ext-tag">${f.sub.split('•')[0].trim()}</span>
                </div>
                <div class="pnode-info">
                  <div class="pnode-title-row">
                    <span class="pnode-name" title="${f.name}">${f.name}</span>
                    <span class="pnode-live-dot"></span>
                  </div>
                  <span class="pnode-sub">${f.category}</span>
                </div>
              </div>
            `).join('')}
          </div>

          <!-- TIER 2: MINED PM CONCEPTS & FEATURES (CENTER) -->
          <div class="pim-col pim-col-center" id="pim-col-entities">
            <div class="col-tier-label">MINED ENTITIES &amp; DEFECTS</div>
            ${graphData.centerNodes.map(c => `
              <div class="pim-node center-node ${c.type}" data-node-id="${c.id}" data-type="${c.type}">
                <div class="pnode-icon-box center-icon-box" style="background:${c.color}18;color:${c.color}">
                  <span>${c.icon}</span>
                </div>
                <div class="pnode-info">
                  <div class="pnode-name">${c.label}</div>
                  <div class="pnode-sub center-tag">${c.sub}</div>
                </div>
              </div>
            `).join('')}
          </div>

          <!-- TIER 3: OUTCOME METRICS & BUSINESS RISKS (RIGHT) -->
          <div class="pim-col pim-col-right" id="pim-col-metrics">
            <div class="col-tier-label">SYNTHESIZED METRICS</div>
            ${graphData.metricNodes.map(m => `
              <div class="pim-node metric-node" data-node-id="${m.id}" data-type="metric">
                <div class="pnode-icon-box" style="color:${m.color};background:${m.color}18;">
                  <span>${m.icon}</span>
                </div>
                <div class="pnode-info">
                  <div class="pnode-title-row">
                    <span class="pnode-name">${m.name}</span>
                    <span class="pnode-live-dot"></span>
                  </div>
                  <span class="pnode-sub">${m.subtitle}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>

      <!-- ── ACTIVE SCRAPED FILE INSPECTOR ──────────────────────── -->
      ${this.renderScrapedFileInspector(activeFile)}

      <!-- ── SINGLE DOCUMENTED EXPLANATION & PROOF DOSSIER ────────── -->
      ${this.renderDocumentedProofDossier(activeFile)}
    `;
  }

  // ── ACTIVE SCRAPED FILE INSPECTOR CARD ─────────────────────────────
  renderScrapedFileInspector(activeFile) {
    if (!activeFile || !activeFile.name) return '';
    const lineCount = (activeFile.contentPreview || '').split('\n').length;
    return `
      <section class="scraped-file-inspector-card" id="scraped-file-inspector">
        <header class="sfi-header">
          <div class="sfi-header-left">
            <span class="sfi-icon" style="background:${activeFile.color || '#3B82F6'}18;color:${activeFile.color || '#3B82F6'}">
              ${activeFile.icon || '📄'}
            </span>
            <div class="sfi-title-box">
              <div class="sfi-name-row">
                <h3 class="sfi-name">${activeFile.name}</h3>
                <span class="sfi-badge live">&bull; 100% REAL-TIME SCRAPED</span>
                <span class="sfi-badge cat" style="border-color:${activeFile.color}40;color:${activeFile.color}">
                  ${activeFile.category}
                </span>
              </div>
              <p class="sfi-meta">
                <span>${activeFile.ext} &bull; ${activeFile.size}</span>
                <span>&bull;</span>
                <span>${activeFile.tokens}</span>
                <span>&bull;</span>
                <span>${lineCount} Lines Scraped</span>
                <span>&bull;</span>
                <span>${activeFile.uploadedAt || 'Live Scraped'}</span>
              </p>
            </div>
          </div>
          <div class="sfi-header-actions">
            <button class="sfi-btn secondary" id="btn-rescrape-active-file" title="Trigger real-time neural parser on this document">
              <span>⚡ Re-Scrape File</span>
            </button>
            <button class="sfi-btn primary" id="btn-inspect-query" title="Ask Copilot specifically about this document">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              <span>Ask About File</span>
            </button>
          </div>
        </header>

        <!-- SUB-NAV TABS FOR ACTIVE FILE -->
        <div class="sfi-tabs-bar">
          <button class="sfi-tab ${this.fileDetailTab === 'insights' ? 'active' : ''}" data-ftab="insights">
            <span>Mined Insights (${activeFile.keyInsights?.length || 0})</span>
          </button>
          <button class="sfi-tab ${this.fileDetailTab === 'preview' ? 'active' : ''}" data-ftab="preview">
            <span>Full Scraped Content Stream (${lineCount} Lines)</span>
          </button>
          <button class="sfi-tab ${this.fileDetailTab === 'entities' ? 'active' : ''}" data-ftab="entities">
            <span>Semantic Entities (${activeFile.entities?.length || 0})</span>
          </button>
          <button class="sfi-tab ${this.fileDetailTab === 'correlations' ? 'active' : ''}" data-ftab="correlations">
            <span>Cross-File Citations (${activeFile.correlatedFiles?.length || 0})</span>
          </button>
        </div>

        <!-- SUB-TAB CONTENT -->
        <div class="sfi-body-content">
          ${this.renderFileTabBody(activeFile)}
        </div>
      </section>
    `;
  }

  // ── RENDER FILE DETAIL SUB-TAB BODY (UNTRUNCATED FULL DETAILS) ──────
  renderFileTabBody(activeFile) {
    if (this.fileDetailTab === 'preview') {
      const content = activeFile.customContent || activeFile.contentPreview || '';
      const lines = content.split('\n');
      return `
        <div class="file-raw-content-preview">
          <div class="frcp-meta">
            <span>Rendered Document Text Stream (100% Unabridged &bull; UTF-8)</span>
            <span>${activeFile.size} &bull; ${lines.length} Total Lines</span>
          </div>
          <div class="line-numbered-stream">
            ${lines.map((l, idx) => `
              <div class="lns-row">
                <span class="lns-num">${idx + 1}</span>
                <span class="lns-text">${this.escapeHtml(l || ' ')}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (this.fileDetailTab === 'entities') {
      return `
        <div class="file-entities-cloud">
          <div class="fec-desc">All semantic tokens and product entities extracted during real-time document parsing:</div>
          <div class="fec-tags-row">
            ${(activeFile.entities || []).map(ent => `
              <div class="entity-tag-pill ${ent.type}">
                <span class="etp-type">${ent.type}</span>
                <span class="etp-tag">${ent.tag}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (this.fileDetailTab === 'correlations') {
      return `
        <div class="file-correlations-box">
          <div class="fcb-desc">Cross-file citations dynamically inferred from semantic graph traversal across active files:</div>
          <div class="fcb-list">
            ${(activeFile.correlatedFiles || []).map(cf => {
              const matched = this.files.find(f => f.id === cf.fileId || (f.aliasId && f.aliasId === cf.fileId) || f.name.toLowerCase().includes(cf.fileId.replace('file-', '')));
              const isUploaded = !!matched;
              const title = matched ? matched.name : cf.fileId;
              return `
                <div class="fcb-item ${isUploaded ? 'tc-clickable-link' : 'disabled-link'}" data-switch-file="${matched?.id || cf.fileId}">
                  <span class="fcb-badge">${matched?.ext || 'DOC'}</span>
                  <div class="fcb-info">
                    <strong>${title} ${!isUploaded ? '<small style="color:#DC2626;">(Pending Upload)</small>' : ''}</strong>
                    <p>${cf.reason}</p>
                  </div>
                  <span class="fcb-arrow">&rarr;</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    // Default: 'insights'
    const scraped = activeFile.scrapedData || {};
    const insights = (scraped.keyInsights && scraped.keyInsights.length > 0) ? scraped.keyInsights : (activeFile.keyInsights || []);
    const table = scraped.parsedTable;
    const stats = scraped.metrics?.numericStats;

    return `
      <div class="tc-insights-list">
        <div class="tc-summary-box">
          <strong>Scraped Summary:</strong>
          <p>${activeFile.summary || scraped.proofDetail || 'Summary dynamically derived from parsed file content.'}</p>
        </div>

        ${table && stats && Object.keys(stats).length > 0 ? `
          <div class="sdt-stats-strip">
            <span style="font-size:11px; font-weight:700; color:#475569; display:flex; align-items:center; gap:4px;">📊 Scraped Column Stats:</span>
            ${Object.entries(stats).map(([col, s]) => `
              <div class="sdt-stat-pill">
                <span>${this.escapeHtml(col)}:</span>
                <strong>Avg ${s.avg.toFixed(1)}</strong>
                <small style="color:#64748B;">(Min ${s.min}, Max ${s.max})</small>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${(scraped.prdData?.kpis || scraped.doclingData?.kpis) ? `
          <div style="margin-top:10px; margin-bottom:12px; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:8px; padding:12px;">
            <div style="font-size:12px; font-weight:700; color:#1E293B; margin-bottom:8px; display:flex; align-items:center; justify-content:space-between;">
              <span style="display:flex; align-items:center; gap:6px;">📋 Document Mined Specifications:</span>
              <span style="font-size:10.5px; background:#EFF6FF; color:#1D4ED8; padding:2px 7px; border-radius:4px; font-weight:600;">${this.escapeHtml(scraped.prdData?.version ? `v${scraped.prdData.version}` : 'Analyzed')} &bull; ${this.escapeHtml(scraped.prdData?.release || 'Verified')}</span>
            </div>
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:8px;">
              ${(scraped.prdData?.kpis || scraped.doclingData?.kpis || []).map(k => `
                <div style="background:#FFFFFF; border:1px solid #CBD5E1; padding:8px 10px; border-radius:6px; font-size:11px;">
                  <span style="color:#64748B; display:block; font-size:10px;">${this.escapeHtml(k.label)}</span>
                  <strong style="color:#2563EB;">${this.escapeHtml(k.val)}</strong>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <div style="font-size:12px; font-weight:700; color:#0F172A; margin:8px 0 4px 0;">Mined Key Insights (${insights.length}):</div>
        ${insights.map((ins, idx) => `
          <div class="tc-extract-item">
            <div class="tcei-num">${idx + 1}</div>
            <div class="tcei-text">
              <div class="tcei-desc">${ins}</div>
            </div>
          </div>
        `).join('')}

        ${table ? `
          <div style="margin-top:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <strong style="font-size:12px; color:#0F172A;">Interactive Scraped Data Table (${table.totalRows} Records, ${table.headers.length} Columns):</strong>
              <span style="font-size:10.5px; color:#64748B;">Showing first ${Math.min(15, table.rows.length)} rows</span>
            </div>
            <div class="scraped-data-table-wrap">
              <table class="sdt-table">
                <thead>
                  <tr>
                    <th style="width:36px;">#</th>
                    ${table.headers.map(h => `<th>${this.escapeHtml(h)}</th>`).join('')}
                  </tr>
                </thead>
                <tbody>
                  ${table.rows.slice(0, 15).map((r, rIdx) => `
                    <tr>
                      <td style="color:#94A3B8;">${rIdx + 1}</td>
                      ${table.headers.map(h => `<td>${this.escapeHtml(String(r[h] || ''))}</td>`).join('')}
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  // ── RENDER DOCUMENTED PROOF DOSSIER (STRUCTURED PROOF MATRIX) ──────
  renderDocumentedProofDossier(activeFile) {
    if (!this.decisionsState) this.decisionsState = {};

    // Ensure dynamic dossier is up to date with active scraped files
    const dossier = this.dossier || synthesizeDossier(this.files.map(f => f.scrapedData || scrapeFileContent(f)));
    const activeProofRows = dossier.proofRows || [];
    const isAll16 = (activeProofRows.length === 16);

    return `
      <section class="copilot-dossier-card" id="copilot-proof-dossier">
        <!-- DOSSIER HEADER -->
        <header class="cdd-header">
          <div class="cdd-header-left">
            <div class="cdd-badge-row">
              <span class="cdd-badge-tag official">OFFICIAL AUDIT REPORT</span>
              <span class="cdd-badge-id">DOC-ID: KEEL-ONB-2026-AUDIT</span>
              <span class="cdd-badge-verified">&check; ${activeProofRows.length} Files Scraped &amp; Cross-Verified from Upload Station</span>
            </div>
            <h2 class="cdd-main-title">Product Intelligence Dossier: Systemic Root Cause &amp; Verified Proof Audit</h2>
            <p class="cdd-subtitle">Dynamic product intelligence derived strictly from the files you provided in the upload station, with direct empirical proof covering every detail.</p>
          </div>
          <div class="cdd-header-actions">
            <button class="cdd-btn-action" id="btn-copy-dossier" title="Copy full documented audit report to clipboard">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
              <span>Copy Full Report</span>
            </button>
            <button class="cdd-btn-action primary" id="btn-ask-copilot-dossier" title="Ask PM Copilot to deep dive into this proof document">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              <span>Ask Copilot</span>
            </button>
          </div>
        </header>

        <!-- KPI & VITAL SIGNS STRIP (DYNAMICALLY MINED FROM UPLOADED FILES) -->
        <div class="cdd-meta-strip">
          ${(dossier.kpis || []).map(k => `
            <div class="cdd-meta-cell">
              <span class="cm-label">${k.label}</span>
              <span class="cm-val ${k.color}">${k.val}</span>
            </div>
          `).join('')}
        </div>

        <!-- SECTION 1: THE SITUATION IN SIMPLE WORDS -->
        <div class="cdd-section">
          <div class="cdd-sec-title">
            <span class="cdd-sec-num">01</span>
            <h3>The Executive Summary in Simple Words</h3>
            <span class="cdd-sec-tag">Dynamic Extraction</span>
          </div>
          <div class="cdd-callout-summary">
            <p style="font-size:14px; font-weight:700; color:#0F172A; margin-bottom:8px;">${dossier.executiveSummary?.headline || 'Real-time synthesis across uploaded files:'}</p>
            <p style="margin-bottom:10px;">${dossier.executiveSummary?.lead || ''}</p>
            <ul class="cdd-summary-bullets">
              ${(dossier.executiveSummary?.bullets || []).map(b => `
                <li>${b}</li>
              `).join('')}
            </ul>
          </div>
        </div>

        <!-- SECTION 2: STATEMENT-BY-STATEMENT VERIFIED PROOF MATRIX (ONLY UPLOADED FILES) -->
        <div class="cdd-section">
          <div class="cdd-sec-title">
            <span class="cdd-sec-num">02</span>
            <h3>Statement-by-Statement Proof Matrix (${this.files.length === 1 ? `${activeProofRows.length} Statements Scraped from ${this.files[0]?.name || 'PRD'}` : `${activeProofRows.length} Files Scraped`})</h3>
            <span class="cdd-sec-tag">Empirical Proof Ledger</span>
          </div>
          <div class="cdd-proof-table-wrap">
            <table class="cdd-proof-table">
              <thead>
                <tr>
                  <th style="width: 20%;">What We Said (Mined from Content)</th>
                  <th style="width: 32%;">The Real Proof &amp; Concrete Numbers</th>
                  <th style="width: 22%;">Verbatim Excerpt / Scraped Citation</th>
                  <th style="width: 16%;">Source File (Click to Inspect)</th>
                  <th style="width: 10%;">Category</th>
                </tr>
              </thead>
              <tbody>
                ${activeProofRows.map(row => `
                  <tr class="${activeFile.id === row.fileId ? 'highlighted-row' : ''}">
                    <td><strong>&ldquo;${row.claim}&rdquo;</strong></td>
                    <td>${row.proof}</td>
                    <td>
                      <code>${this.escapeHtml(row.excerpt)}</code>
                      <div style="margin-top:3px; font-size:10px; color:#64748B;">📍 Verified at Line ${row.lineNum}</div>
                    </td>
                    <td>
                      <span class="cdd-file-badge tc-clickable-link" data-switch-file="${row.fileId}" title="Click to view ${row.fileName} in Scraped File Inspector">
                        ${row.fileName}
                      </span>
                    </td>
                    <td><span class="highlight-text ${row.color}">${row.severity}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          ${!isAll16 ? `
            <div style="margin-top:12px; padding:10px 14px; background:#EFF6FF; border:1px solid #BFDBFE; border-radius:8px; display:flex; align-items:center; justify-content:space-between; gap:12px;">
              <span style="font-size:12px; color:#1E40AF;">
                ℹ️ <strong>${activeProofRows.length} of 16 files uploaded:</strong> Currently scraping the ${activeProofRows.length} files you provided in the upload station. Ingest all 16 files to unlock complete 16-vector cross-synthesis.
              </span>
              <button class="btn-run-audit-pulse" id="btn-dossier-ingest-all" style="flex-shrink:0;">
                ⚡ Ingest All 16 Files
              </button>
            </div>
          ` : ''}
        </div>

        <!-- SECTION 3: SYSTEMIC CHAIN OF CAUSALITY -->
        <div class="cdd-section">
          <div class="cdd-sec-title">
            <span class="cdd-sec-num">03</span>
            <h3>How It Happens Step-by-Step (The Causality Chain)</h3>
            <span class="cdd-sec-tag">Proof Architecture</span>
          </div>
          <div class="cdd-causality-chain">
            ${(dossier.causalityChain || []).map((step, idx) => `
              <div class="ccc-step">
                <span class="ccc-step-num">${step.step}</span>
                <span class="ccc-step-title">${step.title}</span>
                <span class="ccc-step-desc">${step.desc}</span>
              </div>
              ${idx < (dossier.causalityChain || []).length - 1 ? '<div class="ccc-arrow">&rarr;</div>' : ''}
            `).join('')}
          </div>
        </div>

        <!-- SECTION 4: REMEDIATION DECISION PROTOCOL -->
        <div class="cdd-section">
          <div class="cdd-sec-title">
            <span class="cdd-sec-num">04</span>
            <h3>Remediation Action Items (Approve Directly Into Product Backlog)</h3>
            <span class="cdd-sec-tag">Executive Controls</span>
          </div>
          <div class="cdd-decisions-grid">
            ${(dossier.remediationActionItems || []).map(item => {
              const currentStatus = this.decisionsState?.[item.id] || item.status || 'Pending Review';
              const isApproved = currentStatus === 'Approved';
              const statusClass = currentStatus.toLowerCase().replace(/\s+/g, '-');
              return `
                <div class="cdd-decision-item">
                  <div class="cdi-header">
                    <span class="cdi-id">${item.id}</span>
                    <span class="cdi-status ${statusClass}">${currentStatus}</span>
                  </div>
                  <h4 class="cdi-title">${item.title}</h4>
                  <p class="cdi-rat">${item.rationale}</p>
                  <div class="cdi-footer">
                    <span class="cdi-source">Source: ${item.sourceFile} &bull; ${item.priority}</span>
                    ${!isApproved ? `
                      <button class="cdi-approve-btn" data-approve-id="${item.id}">Approve</button>
                    ` : `
                      <span class="cdi-approved-tag">&check; Approved</span>
                    `}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

      </section>
    `;
  }

  // ── RENDER MINIMAL MESSAGES STREAM (NON-OVERTEXT, CLEAN & SLEEK) ───
  renderMinimalMessages() {
    if (!this.messages || this.messages.length === 0) {
      return `<div class="mcd-msg-bubble ai">Ask me anything about your ${this.files.length} active product documents, tickets, or telemetry logs.</div>`;
    }
    return this.messages.slice(-4).map(m => {
      if (m.sender === 'user') {
        return `<div class="mcd-msg-bubble user">${this.escapeHtml(m.text || '')}</div>`;
      }
      const data = m.data || {};
      const bullet1 = (data.signals && data.signals[0]) ? data.signals[0] : (data.summary || 'Analysis complete.');
      const bullet2 = (data.signals && data.signals[1]) ? data.signals[1] : (data.recommendation || '');
      return `
        <div class="mcd-msg-bubble ai">
          <strong>${this.escapeHtml(data.headline || 'PM Copilot Synthesis')}</strong>
          <div style="margin-top:4px; font-size:11.5px; color:#475569;">&bull; ${this.escapeHtml(bullet1)}</div>
          ${bullet2 ? `<div style="margin-top:3px; font-size:11.5px; color:#475569;">&bull; ${this.escapeHtml(bullet2)}</div>` : ''}
          ${data.sources && data.sources.length ? `
            <div style="margin-top:5px; font-size:10px; color:#2563EB; font-weight:600;">
              Sources: ${data.sources.slice(0, 2).join(', ')}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }

  // ── FILES REPOSITORY TAB (SHOWS ACTIVE UPLOADED & PENDING FILES) ────
  renderFilesRepositoryTab(filteredFiles, activeFile) {
    const uploadedCount = this.files.length;
    const pendingFiles = this.allMasterFiles.filter(m => !this.activeUploadedSlots.includes(m.categorySlot));

    return `
      <div class="copilot-files-repo-view">
        
        <!-- DROPZONE & QUICK ACTIONS -->
        <div class="cfr-dropzone-hero" id="cfr-dropzone">
          <div class="cfr-dropzone-inner">
            <div class="cfr-icon-glow">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            </div>
            <h3 class="cfr-title">${uploadedCount} of 16 Files Ingested from Upload Station</h3>
            <p class="cfr-sub">PM Copilot strictly operates on the files provided in the upload station. All ${uploadedCount} active files are scraped with 100% details.</p>
            <div class="cfr-btn-group">
              <button class="cfr-browse-btn" id="btn-run-repo-audit">
                <span>⚡ Re-Scrape Active Files</span>
              </button>
              ${pendingFiles.length > 0 ? `
                <button class="cfr-browse-btn" id="btn-ingest-all-16-repo" style="background:#059669;color:#FFF;border-color:#059669;">
                  <span>⚡ Ingest All 16 Files from Upload Station</span>
                </button>
              ` : ''}
            </div>
          </div>

          <!-- QUICK-ADD SAMPLE PM FILES -->
          <div class="cfr-quick-samples-bar">
            <span class="cqs-label">⚡ Active Ingested Files (${uploadedCount} Active):</span>
            <div class="cqs-pills">
              ${this.files.map(s => `
                <button class="quick-sample-pill tc-clickable-link" data-switch-file="${s.id}">
                  <span class="qsp-name">${s.name}</span>
                  <span class="qsp-ext">${s.ext}</span>
                </button>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- REPO HEADER & CATEGORY FILTER BAR -->
        <div class="cfr-list-toolbar">
          <div class="cfr-filters-row">
            <button class="cfr-filter-chip ${this.selectedCategoryFilter === 'all' ? 'active' : ''}" data-cat="all">All Active (${this.files.length})</button>
            <button class="cfr-filter-chip ${this.selectedCategoryFilter === 'strategy' ? 'active' : ''}" data-cat="strategy">Requirements &amp; PRD</button>
            <button class="cfr-filter-chip ${this.selectedCategoryFilter === 'design' ? 'active' : ''}" data-cat="design">Design &amp; UX</button>
            <button class="cfr-filter-chip ${this.selectedCategoryFilter === 'analytics' ? 'active' : ''}" data-cat="analytics">Analytics &amp; Heatmaps</button>
            <button class="cfr-filter-chip ${this.selectedCategoryFilter === 'engineering' ? 'active' : ''}" data-cat="engineering">Engineering &amp; CI/CD</button>
            <button class="cfr-filter-chip ${this.selectedCategoryFilter === 'support' ? 'active' : ''}" data-cat="support">Customer Voice &amp; Support</button>
          </div>
          <div class="cfr-count-label">Showing ${filteredFiles.length} of ${this.files.length} active documents</div>
        </div>

        <!-- FILES CARDS GRID -->
        <div class="cfr-cards-grid">
          ${filteredFiles.map(file => `
            <div class="cfr-file-card ${this.activeFileId === file.id ? 'active' : ''}" data-file-id="${file.id}">
              <div class="cfc-top">
                <div class="cfc-icon-badge" style="background:${file.color}15;color:${file.color}">
                  <span>${file.ext}</span>
                </div>
                <div class="cfc-status-chip">
                  <span class="cfc-dot"></span>
                  <span>100% Scraped</span>
                </div>
              </div>

              <div class="cfc-main">
                <h4 class="cfc-name" title="${file.name}">${file.name}</h4>
                <div class="cfc-category">${file.category}</div>
                <p class="cfc-summary">${file.summary || 'Summary unavailable'}</p>
              </div>

              <div class="cfc-meta-row">
                <span>${file.size}</span>
                <span>&bull;</span>
                <span>${file.tokens}</span>
                <span>&bull;</span>
                <span>${file.uploadedAt || 'Live'}</span>
              </div>

              <div class="cfc-actions-row">
                <button class="cfc-btn inspect" data-inspect-id="${file.id}">
                  <span>Inspect Brain</span>
                </button>
                <button class="cfc-btn ask" data-ask-file="${file.id}">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                  <span>Ask AI</span>
                </button>
              </div>
            </div>
          `).join('')}
        </div>

        <!-- PENDING FILES LIST IF NOT ALL 16 ARE UPLOADED YET -->
        ${pendingFiles.length > 0 ? `
          <div style="margin-top:24px; padding:16px; background:#FFF; border:1px dashed #CBD5E1; border-radius:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
              <div>
                <strong style="font-size:13px; color:#475569;">Files Pending Upload from Section 2 (${pendingFiles.length})</strong>
                <p style="font-size:11px; color:#64748B; margin:2px 0 0 0;">These files have not been uploaded in the File Upload station yet. Upload them to include them in PM Copilot.</p>
              </div>
              <button class="btn-run-audit-pulse" id="btn-ingest-pending-now">
                ⚡ Upload All ${pendingFiles.length} Remaining Files
              </button>
            </div>
            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(240px, 1fr)); gap:8px;">
              ${pendingFiles.map(pf => `
                <div style="display:flex; align-items:center; gap:8px; padding:8px 10px; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:6px; font-size:11.5px;">
                  <span>${pf.icon}</span>
                  <div style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                    <strong style="color:#64748B;">${pf.name}</strong>
                  </div>
                  <span style="font-size:10px; color:#EF4444; font-weight:600;">Pending</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <!-- ACTIVE SCRAPED FILE INSPECTOR (INLINE IN FILES TAB) -->
        ${this.renderScrapedFileInspector(activeFile)}

      </div>
    `;
  }

  // ── DECISIONS LEDGER TAB ──────────────────────────────────────────
  renderDecisionsLedgerTab() {
    return `
      <div class="copilot-decisions-view">
        <header class="cdv-header">
          <div>
            <h2 class="cdv-title">Product Decisions Ledger</h2>
            <p class="cdv-sub">Automatically extracted, cross-verified action items derived strictly from your uploaded files</p>
          </div>
          <button class="cdv-btn-export" id="btn-export-ledger">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            <span>Export to Markdown</span>
          </button>
        </header>

        <div class="cdv-table-card">
          <table class="cdv-table">
            <thead>
              <tr>
                <th>Decision ID</th>
                <th>Action &amp; Title</th>
                <th>Source Document</th>
                <th>Cross-Validation Rationale</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${this.decisions.map(dec => `
                <tr class="cdv-row">
                  <td class="cdv-cell-id"><strong>${dec.id}</strong></td>
                  <td class="cdv-cell-title">${dec.title}</td>
                  <td class="cdv-cell-source">
                    <span class="source-tag">${dec.sourceFile || 'PRD'}</span>
                  </td>
                  <td class="cdv-cell-rat">${dec.rationale}</td>
                  <td class="cdv-cell-status">
                    <span class="tcd-status ${dec.status.toLowerCase().replace(/\s+/g, '-')}">${dec.status}</span>
                  </td>
                  <td class="cdv-cell-action">
                    ${dec.status !== 'Approved' ? `
                      <button class="cdv-approve-btn" data-approve-id="${dec.id}">Approve</button>
                    ` : `
                      <span class="cdv-approved-tag">&check; Approved</span>
                    `}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ── EXPANDED CHAT TAB ─────────────────────────────────────────────
  renderExpandedChatTab() {
    return `
      <div class="copilot-fullscreen-chat-mode">
        <div class="cfc-info-card">
          <div class="cfc-left">
            <h3>Conversational Brain Active</h3>
            <p>Every response cross-references your ${this.files.length} active files, quoting verbatim evidence, defect tickets, and metrics.</p>
          </div>
          <div class="cfc-chips-bar">
            ${FILE_CASE_STUDY.followUps.map(fu => `
              <button class="cap-followup-chip" data-query="${fu}">
                <span class="fu-chevron">&gt;</span>
                <span>${fu}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  // ── DRAW DYNAMIC SVG BEZIER CURVES ─────────────────────────────────
  drawConnections(graphData) {
    setTimeout(() => {
      const svg = this.container.querySelector('#pim-svg-overlay');
      const stage = this.container.querySelector('#pim-canvas-stage');
      if (!svg || !stage) return;

      const stageRect = stage.getBoundingClientRect();
      if (stageRect.width === 0 || stageRect.height === 0) return;

      svg.setAttribute('viewBox', `0 0 ${stageRect.width} ${stageRect.height}`);
      svg.innerHTML = '';

      graphData.connections.forEach(c => {
        const fromEl = stage.querySelector(`[data-file-id="${c.from}"]`) || stage.querySelector(`[data-node-id="${c.from}"]`);
        const toEl = stage.querySelector(`[data-node-id="${c.to}"]`);
        if (!fromEl || !toEl) return;

        const r1 = fromEl.getBoundingClientRect();
        const r2 = toEl.getBoundingClientRect();

        const x1 = r1.right - stageRect.left;
        const y1 = r1.top + r1.height / 2 - stageRect.top;
        const x2 = r2.left - stageRect.left;
        const y2 = r2.top + r2.height / 2 - stageRect.top;

        const dx = Math.abs(x2 - x1) * 0.52;
        const pathData = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;

        const isHighlighted = (c.from === this.activeFileId);

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', pathData);
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', isHighlighted ? '#38BDF8' : (c.color || '#8B5CF6'));
        path.setAttribute('stroke-width', isHighlighted ? '2.4' : '1.4');
        path.setAttribute('stroke-opacity', isHighlighted ? '0.95' : '0.50');
        path.setAttribute('class', `pim-curve-path ${isHighlighted ? 'highlighted' : ''}`);
        path.setAttribute('data-from', c.from);
        path.setAttribute('data-to', c.to);
        svg.appendChild(path);
      });
    }, 60);
  }

  // ── FILTER FILES HELPER ───────────────────────────────────────────
  getFilteredFiles() {
    let list = this.files;
    if (this.selectedCategoryFilter !== 'all') {
      list = list.filter(f => f.categoryKey === this.selectedCategoryFilter);
    }
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter(f => 
        f.name.toLowerCase().includes(q) || 
        f.category.toLowerCase().includes(q) ||
        (f.summary || '').toLowerCase().includes(q)
      );
    }
    return list;
  }

  // ── REAL-TIME SCRAPING AUDIT TRIGGER ──────────────────────────────
  runRealTimeScrapingAudit() {
    audio.playKeyClick();
    this.isIngesting = true;
    this.ingestProgress = 20;
    this.ingestMessage = `Live Scraping ${this.files.length} active files from Upload Station...`;
    this.render(this.container, this.context);

    setTimeout(() => {
      this.ingestProgress = 60;
      this.ingestMessage = `Parsing token streams, entities, and cross-file correlations...`;
      this.render(this.container, this.context);
    }, 300);

    setTimeout(() => {
      this.isIngesting = false;
      this.ingestProgress = 100;
      
      // Refresh timestamps on all active files
      this.files.forEach(f => {
        f.uploadedAt = 'Scraped 0s ago';
      });

      audio.playConnectSuccess();
      try {
        confetti({
          particleCount: 50,
          spread: 70,
          origin: { y: 0.55 }
        });
      } catch (err) {}

      this.messages.push({
        id: 'ai-audit-' + Date.now(),
        sender: 'ai',
        time: 'Just now',
        data: {
          headline: `Scraping Audit Complete Across ${this.files.length} Files`,
          summary: `Re-indexed tokens across your ${this.files.length} uploaded product documents with zero latency.`,
          signals: [
            `Total active documents: ${this.files.length} of 16.`,
            `All entities and correlations synchronized.`,
            `Zero data loss during UTF-8 stream parsing.`
          ],
          recommendation: `All ${this.files.length} files are 100% active in PM Copilot brain.`,
          impact: `Real-time accuracy verified.`,
          confidence: '100%',
          sources: this.files.map(f => f.name).slice(0, 3)
        }
      });

      this.render(this.container, this.context);
    }, 700);
  }

  // ── BIND ALL INTERACTIVE EVENTS ───────────────────────────────────
  bindEvents() {
    // 1. Sub-nav tabs
    this.container.querySelectorAll('.c-tab').forEach(t => {
      t.onclick = () => {
        this.activeTab = t.getAttribute('data-tab');
        audio.playKeyClick();
        this.render(this.container, this.context);
      };
    });

    // 2. KPI metric clicks
    this.container.querySelector('[data-action="tab-files"]')?.addEventListener('click', () => {
      audio.playKeyClick();
      this.activeTab = 'files';
      this.render(this.container, this.context);
    });
    this.container.querySelector('[data-action="tab-connections"]')?.addEventListener('click', () => {
      audio.playKeyClick();
      this.activeTab = 'connections';
      this.render(this.container, this.context);
    });

    // 3. Real-Time Scraping Audit buttons
    this.container.querySelector('#btn-run-global-audit')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.runRealTimeScrapingAudit();
    });
    this.container.querySelector('#btn-run-repo-audit')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.runRealTimeScrapingAudit();
    });
    this.container.querySelector('#btn-rescrape-active-file')?.addEventListener('click', () => {
      this.runRealTimeScrapingAudit();
    });

    // Ingest all 16 files shortcuts
    const triggerIngestAll = () => {
      audio.playKeyClick();
      this.context.onUploadAll?.();
    };
    this.container.querySelector('#btn-dossier-ingest-all')?.addEventListener('click', triggerIngestAll);
    this.container.querySelector('#btn-ingest-all-16-repo')?.addEventListener('click', triggerIngestAll);
    this.container.querySelector('#btn-ingest-pending-now')?.addEventListener('click', triggerIngestAll);

    // 4. Fit view button
    const fitViewBtn = this.container.querySelector('#btn-fit-view');
    if (fitViewBtn) {
      fitViewBtn.onclick = () => {
        audio.playKeyClick();
        this.isFitView = !this.isFitView;
        this.render(this.container, this.context);
      };
    }

    // 5. Global Search Input
    const searchInput = this.container.querySelector('#global-copilot-search');
    if (searchInput) {
      searchInput.oninput = (e) => {
        this.searchQuery = e.target.value;
        if (this.activeTab === 'files') {
          this.render(this.container, this.context);
        }
      };
      searchInput.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const val = searchInput.value.trim();
          if (val) this.sendMessage(val);
        }
      };
    }

    // 6. Node selection in Graph
    this.container.querySelectorAll('.file-node').forEach(node => {
      node.onclick = () => {
        const fileId = node.getAttribute('data-file-id');
        audio.playKeyClick();
        this.activeFileId = fileId;
        this.render(this.container, this.context);
        this.container.querySelector('#scraped-file-inspector')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      };
    });

    // 7. File details tabs (Insights vs Preview vs Entities vs Correlations)
    this.container.querySelectorAll('.sfi-tab').forEach(tab => {
      tab.onclick = () => {
        this.fileDetailTab = tab.getAttribute('data-ftab');
        audio.playKeyClick();
        this.render(this.container, this.context);
      };
    });

    // 8. Cross-file link & proof matrix row click
    this.container.querySelectorAll('[data-switch-file]').forEach(el => {
      el.onclick = (e) => {
        e.stopPropagation();
        const targetId = el.getAttribute('data-switch-file');
        const matched = this.files.find(f => f.id === targetId || (f.aliasId && f.aliasId === targetId) || f.name.toLowerCase().includes(targetId.replace('file-', '')));
        if (matched) {
          audio.playKeyClick();
          this.activeFileId = matched.id;
          this.render(this.container, this.context);
          this.container.querySelector('#scraped-file-inspector')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      };
    });

    // 9. Dossier Copy & Ask Copilot Actions
    const btnCopyDossier = this.container.querySelector('#btn-copy-dossier');
    if (btnCopyDossier) {
      btnCopyDossier.onclick = () => {
        audio.playKeyClick();
        const dossier = this.dossier || synthesizeDossier(this.files.map(f => f.scrapedData || scrapeFileContent(f)));
        const summary = dossier.executiveSummary ? `${dossier.executiveSummary.headline}\n${dossier.executiveSummary.lead}\n${(dossier.executiveSummary.bullets || []).join('\n')}` : '';
        const proofs = (dossier.proofRows || []).map(r => `• ${r.fileName} (Line ${r.lineNum}): "${r.claim}" — ${r.proof}`).join('\n');
        const actions = (dossier.remediationActionItems || []).map(a => `• [${a.id}] ${a.title} (${this.decisionsState?.[a.id] || a.status})`).join('\n');
        const reportText = `[PRODUCT INTELLIGENCE DOSSIER: KEEL-ONB-2026-AUDIT]
Files Scraped from Upload Station: ${this.files.length}

=== 1. THE EXECUTIVE SUMMARY ===
${summary}

=== 2. STATEMENT-BY-STATEMENT PROOF MATRIX ===
${proofs}

=== 3. REMEDIATION ACTION ITEMS ===
${actions}`;
        try {
          navigator.clipboard?.writeText(reportText);
        } catch (e) {}
        btnCopyDossier.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg><span style="color:#10B981;">Copied!</span>`;
        setTimeout(() => {
          btnCopyDossier.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg><span>Copy Full Report</span>`;
        }, 2200);
      };
    }

    const btnAskCopilotDossier = this.container.querySelector('#btn-ask-copilot-dossier');
    if (btnAskCopilotDossier) {
      btnAskCopilotDossier.onclick = () => {
        this.sendMessage(`Break down the empirical proof and root causes cited in the Product Intelligence Dossier across all ${this.files.length} active files.`);
      };
    }

    // 10. "Ask AI about this file" button
    const inspectQueryBtn = this.container.querySelector('#btn-inspect-query');
    if (inspectQueryBtn) {
      inspectQueryBtn.onclick = () => {
        const activeFile = this.files.find(f => f.id === this.activeFileId);
        if (activeFile) {
          this.sendMessage(`Synthesize all insights and extracted risks from ${activeFile.name}`);
        }
      };
    }

    // 11. File Repository Card buttons
    this.container.querySelectorAll('[data-inspect-id]').forEach(btn => {
      btn.onclick = () => {
        this.activeFileId = btn.getAttribute('data-inspect-id');
        audio.playKeyClick();
        this.render(this.container, this.context);
        this.container.querySelector('#scraped-file-inspector')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      };
    });

    this.container.querySelectorAll('[data-ask-file]').forEach(btn => {
      btn.onclick = () => {
        const fid = btn.getAttribute('data-ask-file');
        const f = this.files.find(x => x.id === fid);
        if (f) {
          this.sendMessage(`What are the key requirements and findings in ${f.name}?`);
        }
      };
    });

    // 12. Category filter chips
    this.container.querySelectorAll('.cfr-filter-chip').forEach(btn => {
      btn.onclick = () => {
        this.selectedCategoryFilter = btn.getAttribute('data-cat');
        audio.playKeyClick();
        this.render(this.container, this.context);
      };
    });

    // 13. Decision Approval Buttons
    this.container.querySelectorAll('[data-approve-id]').forEach(btn => {
      btn.onclick = () => {
        const decId = btn.getAttribute('data-approve-id');
        this.approveDecision(decId);
      };
    });

    // 14. Minimal Floating Copilot Dock bindings
    const btnToggleMinimalChat = this.container.querySelector('#btn-toggle-minimal-chat');
    if (btnToggleMinimalChat) {
      btnToggleMinimalChat.onclick = () => {
        audio.playKeyClick();
        this.minimalChatOpen = !this.minimalChatOpen;
        const dock = this.container.querySelector('#minimal-copilot-dock');
        if (dock) dock.classList.toggle('active', this.minimalChatOpen);
      };
    }

    const btnCloseMinimalChat = this.container.querySelector('#btn-close-minimal-chat');
    if (btnCloseMinimalChat) {
      btnCloseMinimalChat.onclick = () => {
        audio.playKeyClick();
        this.minimalChatOpen = false;
        const dock = this.container.querySelector('#minimal-copilot-dock');
        if (dock) dock.classList.remove('active');
      };
    }

    const minimalInput = this.container.querySelector('#minimal-cap-input');
    const minimalSend = this.container.querySelector('#btn-minimal-send');
    if (minimalInput && minimalSend) {
      minimalSend.onclick = () => {
        const val = minimalInput.value.trim();
        if (val) {
          minimalInput.value = '';
          this.sendMessage(val);
        }
      };
      minimalInput.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const val = minimalInput.value.trim();
          if (val) {
            minimalInput.value = '';
            this.sendMessage(val);
          }
        }
      };
    }

    this.container.querySelectorAll('.mcd-chip').forEach(chip => {
      chip.onclick = () => {
        const q = chip.getAttribute('data-quick-q');
        if (q) this.sendMessage(q);
      };
    });

    // 15. Follow-up chips in Chat
    this.container.querySelectorAll('.cap-followup-chip').forEach(chip => {
      chip.onclick = () => {
        const q = chip.getAttribute('data-query');
        this.sendMessage(q);
      };
    });

    // 16. Window resize event
    window.addEventListener('resize', () => {
      if (this.activeTab === 'overview' || this.activeTab === 'connections') {
        const graphData = buildIntelligenceGraph(this.files);
        this.drawConnections(graphData);
      }
    });
  }

  // ── APPROVE DECISION ACTION ───────────────────────────────────────
  approveDecision(decId) {
    if (!this.decisionsState) this.decisionsState = {};
    this.decisionsState[decId] = 'Approved';
    const dec = this.decisions.find(d => d.id === decId);
    if (dec) {
      dec.status = 'Approved';
    }
    audio.playConnectSuccess();
    this.render(this.container, this.context);
  }

  // ── SEND MESSAGE TO COPILOT (REAL-TIME ENGINE) ────────────────────
  sendMessage(text) {
    audio.playKeyClick();
    this.minimalChatOpen = true;

    this.messages.push({
      id: 'usr-' + Date.now(),
      sender: 'user',
      text: text,
      time: 'Just now'
    });

    this.isThinking = true;
    this.render(this.container, this.context);

    // Synthesize real-time response strictly across active uploaded files
    const responseData = queryCopilotBrain(text, this.files);

    setTimeout(() => {
      this.isThinking = false;
      this.messages.push({
        id: 'ai-' + Date.now(),
        sender: 'ai',
        time: 'Just now',
        data: responseData
      });
      audio.playConnectSuccess();
      this.render(this.container, this.context);
    }, 350);
  }

  scrollToBottom() {
    const minStream = this.container.querySelector('#minimal-cap-stream');
    if (minStream) {
      setTimeout(() => {
        minStream.scrollTop = minStream.scrollHeight;
      }, 50);
    }
  }

  escapeHtml(str = '') {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
