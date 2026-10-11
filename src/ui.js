import confetti from 'canvas-confetti';
import { TOOLS_CONFIG, FILE_CATEGORIES, WORKER_ROLES, KEEL_PIPELINE, PM_PROFILE } from './toolsData.js';
import { audio } from './audio.js';
import { PMCopilotView } from './copilotView.js';
import { PRDSpecsView } from './prdSpecsView.js';
import { IntegrationModal, TOOL_AUTH_SPECS } from './integrationModal.js';

export class UIManager {
  constructor(options = {}) {
    this.tools = [...TOOLS_CONFIG];
    this.files = [...FILE_CATEGORIES];
    this.workers = [...WORKER_ROLES];
    this.copilotView = new PMCopilotView();
    this.prdSpecsView = new PRDSpecsView();

    this.connectionState = {};
    this.uploadState = {};
    this.workerAssignments = {};

    // Cache default connectedData templates for each tool to restore cleanly upon disconnect
    this._defaultConnectedData = {};
    this.tools.forEach(t => {
      if (t.connectedData) {
        this._defaultConnectedData[t.id] = JSON.parse(JSON.stringify(t.connectedData));
      }
    });

    this.activeFilter = 'all';
    this.activeFileFilter = 'all';
    this.currentPhase = 'tools'; // 'tools', 'upload', 'worker', 'keel-dashboard'
    this.selectedWorkerId = this.workers[0].id;
    this._isBatchConnecting = false;

    this.onStateChange = options.onStateChange || (() => {});
    this.onCameraRequest = options.onCameraRequest || (() => {});
    this.onPhaseChange = options.onPhaseChange || (() => {});

    // Real-time Integration & OAuth Handshake Manager
    this.integrationModal = new IntegrationModal({
      onConnectSuccess: (toolId, creds) => {
        if (creds && creds.disconnected) {
          this.disconnectTool(toolId);
          return;
        }
        this.connectionState[toolId].connected = true;
        this.connectionState[toolId].connecting = false;
        this.connectionState[toolId].connectedAt = creds.connectedAt;
        this.connectionState[toolId].realUser = creds.user;
        this.connectionState[toolId].domain = creds.domain;
        this.connectionState[toolId].latency = creds.latency || '24ms';
        if (creds.liveSync) {
          const tObj = this.tools.find(t => t.id === toolId);
          if (tObj) tObj.connectedData = creds.liveSync;
        }

        // Real-time link broadcast to Priya Sharma (UX Analyst)
        if (toolId === 'figma') {
          const frame = document.getElementById('ux-analysis-iframe');
          if (frame && frame.contentWindow) {
            frame.contentWindow.postMessage({ type: 'FIGMA_ANALYZE_LINK', fileUrl: creds.liveSync?.fileUrl || localStorage.getItem('figma_file_url') }, '*');
          }
        }

        this.renderToolCards();
        this.updateToolsStats();
        this.onStateChange(this.getConnectedCount(), this.getUploadedCount());

        // When all 4 tools are connected individually, proceed to PM Copilot
        if (!this._isBatchConnecting && this.getConnectedCount() === 4 && this.currentPhase === 'tools') {
          audio.playConnectSuccess();
          confetti({ particleCount: 65, spread: 75, origin: { y: 0.6 } });
          const gotoUploadBtn = document.getElementById('btn-goto-upload');
          if (gotoUploadBtn) {
            gotoUploadBtn.style.background = '#10B981';
            gotoUploadBtn.style.color = '#FFF';
            gotoUploadBtn.style.borderColor = '#059669';
            gotoUploadBtn.style.boxShadow = '0 0 16px rgba(16, 185, 129, 0.4)';
            gotoUploadBtn.innerHTML = `<span>All Tools Connected! Proceeding to PM Copilot...</span> <span class="spinner" style="margin-left:6px;width:12px;height:12px;border:2px solid #fff;border-top-color:transparent;border-radius:50%;display:inline-block;animation:spin 0.8s linear infinite;"></span>`;
          }
          setTimeout(() => {
            if (this.currentPhase === 'tools') {
              this.onPhaseChange('worker', this.workers[0].id);
            }
          }, 1500);
        }
      }
    });

    // Initialize states: Figma connected with real REST API integration; others disconnected
    const figmaToken = localStorage.getItem('figma_access_token') || 'YOUR_FIGMA_TOKEN_HERE';
    const figmaFileUrl = localStorage.getItem('figma_file_url') || '';

    // Disconnect non-Figma tools so ONLY Figma has active connection
    ['jira', 'cicd', 'googleanalytics', 'linear'].forEach(tid => {
      this.integrationModal.clearCredentials(tid);
      this.connectionState[tid] = {
        connected: false,
        connecting: false,
        connectedAt: null,
        domain: this.tools.find(t => t.id === tid)?.defaultDomain || '',
        realUser: null,
        latency: null
      };
    });

    // Initialize Figma base state
    const savedFigma = this.integrationModal.getSavedCredentials('figma');
    this.connectionState['figma'] = {
      connected: true,
      connecting: false,
      connectedAt: savedFigma?.connectedAt || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      domain: savedFigma?.domain || 'figma.com/@sharad',
      realUser: savedFigma?.user || '@sharad',
      latency: savedFigma?.latency || '26ms'
    };
    const figmaTool = this.tools.find(t => t.id === 'figma');
    if (figmaTool && savedFigma?.liveSync) {
      figmaTool.connectedData = savedFigma.liveSync;
    }

    // Verify real Figma API connection live in real time
    fetch('/api/figma/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: figmaToken, fileUrl: figmaFileUrl })
    })
      .then(r => r.json())
      .then(data => {
        if (data && data.success) {
          if (figmaTool) figmaTool.connectedData = data.liveSync;
          const creds = {
            authMethod: 'Figma Live REST API (Token)',
            user: `@${data.user?.handle || 'sharad'}`,
            email: data.user?.email || 'sharadagnihotri197@gmail.com',
            avatarUrl: data.user?.avatarUrl || '',
            domain: `figma.com/@${data.user?.handle || 'sharad'}`,
            connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            latency: data.latency || '26ms',
            liveSync: data.liveSync,
            fileData: data.fileData,
            status: 'Active'
          };
          this.integrationModal.saveCredentials('figma', creds);
          this.connectionState['figma'] = {
            connected: true,
            connecting: false,
            connectedAt: creds.connectedAt,
            domain: creds.domain,
            realUser: creds.user,
            latency: creds.latency
          };
          this.renderToolCards();
          this.updateToolsStats();
          this.onStateChange(this.getConnectedCount(), this.getUploadedCount());
        }
      })
      .catch(() => {});

    let savedUploads = {};
    try {
      savedUploads = JSON.parse(localStorage.getItem('keel_manual_file_uploads') || '{}');
    } catch (e) {}

    this.files.forEach(f => {
      this.uploadState[f.id] = savedUploads[f.id] || {
        uploaded: false,
        uploading: false,
        fileName: null,
        fileSize: null,
        fileType: null,
        uploadedAt: null,
        fileCount: 0
      };
    });

    // Auto-ingest all demo artifact files so PM Copilot is preloaded with data
    this.uploadAllFiles(true);
    this.workers.forEach(w => {
      this.workerAssignments[w.id] = {
        assigned: false,
        assignedRole: w.role,
        customPrompt: '',
        activeTask: w.assignedTasks[0] || 'Standby'
      };
    });

    this.root = document.getElementById('ui-overlay-container');
  }

  saveUploadsToStorage() {
    try {
      const serializable = {};
      Object.keys(this.uploadState).forEach(k => {
        const s = this.uploadState[k];
        serializable[k] = {
          uploaded: s.uploaded,
          uploading: false,
          fileName: s.fileName,
          fileSize: s.fileSize,
          fileType: s.fileType,
          uploadedAt: s.uploadedAt,
          fileCount: s.fileCount
        };
      });
      localStorage.setItem('keel_manual_file_uploads', JSON.stringify(serializable));
    } catch (e) {}
  }

  getConnectedCount() { return Object.values(this.connectionState).filter(s => s.connected).length; }
  getUploadedCount() { return Object.values(this.uploadState).filter(s => s.uploaded).length; }

  show() {
    if (this.root) this.root.classList.add('active');
  }

  hide() {
    if (this.root) this.root.classList.remove('active');
  }

  // ── UNIVERSAL TOP HEADER WITH SINGLE EMPLOYEES BUTTON ──────────────
  _renderUniversalHeader(activeTab) {
    return `
      <header class="universal-command-bar minimal">
        <div class="command-bar-row-top">
          <div class="keel-brand" id="btn-brand-home" title="Go to Main Console / Tools Bench">
            <svg class="keel-logo-icon" width="26" height="26" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M5 26L15.5 4H20L9.5 26H5Z" fill="#38BDF8"/>
              <path d="M13.5 26L23 7H27.5L18 26H13.5Z" fill="#818CF8"/>
            </svg>
            <span class="keel-brand-name">keel</span>
          </div>

          <div class="header-center-nav">
            <button class="btn-employees-menu" id="btn-employees-menu" title="Open Squad Employees Directory">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              <span>Employees</span>
              <span class="emp-count-pill">10</span>
              <svg class="chevron-down" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
          </div>

          <div class="user-pill">
            <span class="user-avatar">${PM_PROFILE.avatarInitials}</span>
            <span class="user-name">${PM_PROFILE.name}</span>
          </div>
        </div>
      </header>
    `;
  }

  _bindUniversalEvents() {
    document.getElementById('btn-employees-menu')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openEmployeesModal();
    });

    document.getElementById('btn-brand-home')?.addEventListener('click', () => {
      this.onPhaseChange('tools');
    });

    // Employee switch pills fallback if any
    this.root?.querySelectorAll('button[data-worker-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.workerId;
        this.selectedWorkerId = id;
        this.onPhaseChange('worker', id);
      });
    });
  }

  // ── SQUAD EMPLOYEES POPUP MODAL ─────────────────────────────────────
  openEmployeesModal() {
    let modal = document.getElementById('employees-modal-backdrop');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'employees-modal-backdrop';
      modal.className = 'employees-modal-backdrop';
      document.body.appendChild(modal);
    }

    modal.innerHTML = `
      <div class="employees-modal-dialog">
        <div class="emd-header">
          <div class="emd-header-left">
            <div class="emd-tag">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              <span>PRODUCT SQUAD DIRECTORY</span>
            </div>
            <h2 class="emd-title">Squad Employees</h2>
            <p class="emd-subtitle">Select any team member to navigate directly to their dedicated workstation screen</p>
          </div>
          <button class="emd-close-btn" id="btn-close-emp-modal" title="Close (Esc)">✕</button>
        </div>

        <div class="emd-quick-nav">
          <button class="emd-main-console-btn ${this.currentPhase === 'tools' ? 'active' : ''}" id="btn-modal-goto-tools">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
            <span>Main Console / Tools Bench</span>
            <span class="emd-pill-tag">Primary Station</span>
          </button>
        </div>

        <div class="emd-employees-list">
          ${this.workers.map(w => {
            const isCurrent = this.currentPhase === 'worker' && this.selectedWorkerId === w.id;
            return `
              <div class="emd-employee-row ${isCurrent ? 'current-active' : ''}" data-emp-id="${w.id}">
                <div class="emd-emp-left">
                  <div class="emd-emp-avatar" style="background:${w.color || '#3B82F6'}">${w.avatarInitials}</div>
                  <div class="emd-emp-meta">
                    <div class="emd-emp-name-row">
                      <span class="emd-emp-num">#${w.index < 10 ? '0' + w.index : w.index}</span>
                      <h4 class="emd-emp-role">${w.role}</h4>
                      <span class="emd-emp-badge">${w.shortSection || w.section}</span>
                    </div>
                    <span class="emd-emp-name">${w.name} &bull; <span class="emd-emp-desc">${w.summary ? w.summary.slice(0, 80) + '...' : ''}</span></span>
                  </div>
                </div>
                <div class="emd-emp-right">
                  <span class="emd-emp-status"><span class="emd-dot"></span> Ready</span>
                  <button class="emd-emp-navigate-btn">
                    <span>Open Workstation</span>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    modal.classList.add('visible');

    modal.onclick = (e) => {
      if (e.target === modal) this.closeEmployeesModal();
    };

    document.getElementById('btn-close-emp-modal')?.addEventListener('click', () => {
      this.closeEmployeesModal();
    });

    document.getElementById('btn-modal-goto-tools')?.addEventListener('click', () => {
      this.closeEmployeesModal();
      this.navigateWalkToTools();
    });

    modal.querySelectorAll('.emd-employee-row').forEach(row => {
      row.onclick = () => {
        const id = row.dataset.empId;
        this.closeEmployeesModal();
        this.navigateWalkToWorker(id);
      };
    });

    const handleKey = (e) => {
      if (e.key === 'Escape') {
        this.closeEmployeesModal();
        window.removeEventListener('keydown', handleKey);
      }
    };
    window.addEventListener('keydown', handleKey);
  }

  closeEmployeesModal() {
    const modal = document.getElementById('employees-modal-backdrop');
    if (modal) {
      modal.classList.remove('visible');
    }
  }

  // ── PHASE 1: Tools Connections ─────────────────────────────────────
  showToolsPhase() {
    this.currentPhase = 'tools';
    if (!this.root) return;
    this.root.classList.add('tools-dark-mode');
    this.show();

    this.root.innerHTML = `
      <div class="terminal-shell tools-theme-dark">
        ${this._renderUniversalHeader('tools')}
        <div class="terminal-body-scroll tools-dark-scroll">
          ${this._renderToolsHero()}
          ${this._renderStatsBar()}
          ${this._renderFilterTabs()}
          <div class="tools-grid" id="tools-cards-grid"></div>
          ${this._renderKeelMiniPipeline()}
        </div>
      </div>
    `;

    this._bindUniversalEvents();
    this._bindToolsEvents();
    this.renderToolCards();
    this.updateToolsStats();
  }

  _renderToolsHero() {
    const connected = this.getConnectedCount();
    return `
      <section class="command-hero">
        <div class="hero-content">
          <div class="hero-badge">Phase 1 — Main Workstation</div>
          <h1 class="hero-title">Connect Product Operations Tools</h1>
          <p class="hero-subtitle">Connect Jira, Figma, CI/CD, and Google Analytics into the KEEL intelligence layer.</p>
        </div>
        <div class="hero-actions">
          <button class="btn-action-primary" id="btn-connect-all">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            Connect All Tools
          </button>
          <button class="btn-action-disconnect-all" id="btn-disconnect-all" style="${connected > 0 ? 'display:inline-flex;' : 'display:none;'}align-items:center;gap:6px;background:#FFF1F2;color:#E11D48;border:1px solid #FECDD3;padding:8px 14px;border-radius:var(--radius-md);font-weight:600;font-size:13px;cursor:pointer;transition:all 0.15s ease;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
            <span>Disconnect All (${connected})</span>
          </button>
          <button class="btn-action-secondary" id="btn-goto-upload">Proceed to PM Copilot →</button>
        </div>
      </section>
    `;
  }

  _renderStatsBar() {
    const connected = this.getConnectedCount();
    return `
      <section class="stats-matrix">
        <div class="stat-card">
          <span class="stat-label">Connected Tools</span>
          <div class="stat-value-group"><span class="stat-num" id="stat-connected-count">${connected}</span><span class="stat-total">/ 4</span></div>
          <div class="stat-progress-track"><div class="stat-progress-bar" id="stat-progress-fill" style="width:${(connected / 4) * 100}%"></div></div>
        </div>
        <div class="stat-card">
          <span class="stat-label">Ingestion Pipeline</span>
          <div class="stat-value-group"><span class="stat-tag" id="stat-health-tag">${connected > 0 ? 'Active Stream' : 'Awaiting Link'}</span></div>
          <span class="stat-meta">Zero schema conflicts</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">Telemetry Stream</span>
          <div class="stat-value-group"><span class="stat-status">Live Handshake</span></div>
          <span class="stat-meta">SSL 256-bit encrypted</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">Workspace</span>
          <div class="stat-value-group"><span class="stat-workspace">${PM_PROFILE.workspace}</span></div>
          <span class="stat-meta">${PM_PROFILE.squad}</span>
        </div>
      </section>
    `;
  }

  _renderFilterTabs() {
    const cats = [
      { key: 'all', label: 'All Tools', count: this.tools.length },
      { key: 'project', label: 'Project Trackers', count: this.tools.filter(t => t.category === 'project').length },
      { key: 'design', label: 'Design Systems', count: this.tools.filter(t => t.category === 'design').length },
      { key: 'deployment', label: 'CI/CD Pipelines', count: this.tools.filter(t => t.category === 'deployment').length },
      { key: 'analytics', label: 'Behavioral Analytics', count: this.tools.filter(t => t.category === 'analytics').length }
    ];
    return `<nav class="filter-tabs">${cats.map(c =>
      `<button class="filter-tab ${this.activeFilter === c.key ? 'active' : ''}" data-filter="${c.key}">${c.label} <span class="tab-count">${c.count}</span></button>`
    ).join('')}</nav>`;
  }

  _renderKeelMiniPipeline() {
    const connected = this.getConnectedCount();
    const uploaded = this.getUploadedCount();
    const total = connected + uploaded;
    const stages = KEEL_PIPELINE;
    return `
      <section class="keel-mini-pipeline">
        <div class="pipeline-label">KEEL UNIFIED DATA INGESTION ENGINE</div>
        <div class="pipeline-flow">
          <div class="pipeline-source"><span class="ps-dot ${connected > 0 ? 'connected' : ''}"></span> ${connected}/4 Tools</div>
          <div class="pipeline-arrow">→</div>
          <div class="pipeline-source"><span class="ps-dot connected"></span> ${uploaded}/16 Artifacts Ingested</div>
          <div class="pipeline-arrow">→</div>
          ${stages.map((s, i) =>
            `<div class="pipeline-stage ${total > i * 3 ? 'active' : ''}">${s.name}</div>${i < stages.length - 1 ? '<div class="pipeline-arrow">→</div>' : ''}`
          ).join('')}
        </div>
      </section>
    `;
  }

  renderToolCards() {
    const grid = document.getElementById('tools-cards-grid');
    if (!grid) return;

    const filtered = this.activeFilter === 'all' ? this.tools : this.tools.filter(t => t.category === this.activeFilter);
    grid.innerHTML = filtered.map(tool => {
      const st = this.connectionState[tool.id];
      const isJira = tool.id === 'jira';
      const isLinear = tool.id === 'linear';
      const isFigma = tool.id === 'figma';

      return `
        <div class="tool-card ${st.connected ? 'connected' : ''} ${st.connecting ? 'connecting' : ''} ${isJira ? 'is-jira-card' : ''} ${isFigma ? 'is-figma-card' : ''}">
          <div class="card-header">
            <div class="tool-brand">
              <div class="tool-icon" style="color:${tool.badgeColor};background:${tool.lightBadge}">${tool.iconSvg}</div>
              <div class="tool-titles">
                <h3 class="tool-name">${tool.name}</h3>
                <span class="tool-vendor">${tool.vendor}</span>
              </div>
            </div>
            <div class="status-pill ${st.connected ? 'connected' : st.connecting ? 'connecting' : 'disconnected'}">
              <span class="status-dot"></span>
              <span>${st.connected ? `Live (${st.latency || '26ms'})` : st.connecting ? 'Verifying...' : 'Disconnected'}</span>
            </div>
          </div>
          <p class="tool-desc">${tool.shortDesc}</p>

          ${st.connected ? `
            <div class="connected-account-badge">
              <span class="cab-dot"></span>
              <span class="cab-label">${isJira ? 'OAuth Account:' : isLinear ? 'Linear Lead:' : isFigma ? 'Figma Account:' : 'Connected:'}</span>
              <span class="cab-user" title="${st.realUser || 'Active User'}">${st.realUser || (isLinear ? 'Marcus Thorne' : isFigma ? '@sharad' : 'Alex Rivera')}</span>
            </div>
            ${this._renderToolMetrics(tool, st)}
          ` : `
            <div class="card-oauth-info-box">
              <div class="coi-protocol">
                <span class="coi-shield">${isJira ? '🛡️' : isFigma ? '🎨' : '⚡'}</span>
                <span class="coi-text">${isJira ? 'Atlassian OAuth 2.0 (3LO)' : isFigma ? 'Figma Live REST API' : tool.authType}</span>
              </div>
              <span class="coi-sub">${isJira ? 'Zero API Key exposure • Auto-refresh Bearer token' : isFigma ? 'Live UI/UX frames, design tokens & components' : isLinear ? 'Live GraphQL API • High-velocity sprint cycles' : 'Direct API & Telemetry Pipeline'}</span>
            </div>
          `}

          <div class="card-footer">
            ${st.connected
              ? `<div class="connected-actions">
                   <button class="btn-manage ${isJira ? 'btn-confirm-live' : ''}" data-action="manage" data-id="${tool.id}" title="${isJira ? 'Inspect and confirm real connection health' : isLinear ? 'Inspect Linear cycles, velocity & live issue stream' : isFigma ? 'Inspect Figma design specs, components & tokens' : 'Manage Connection'}">
                     ${isJira ? '🔍 Confirm Live Link' : isLinear ? '🔍 Inspect Cycles & Issues' : isFigma ? '🔍 Inspect Frames & Tokens' : 'Manage'}
                   </button>
                   <button class="btn-disconnect" data-action="disconnect" data-id="${tool.id}">Disconnect</button>
                 </div>`
              : `<button class="btn-connect ${isJira ? 'btn-jira-oauth' : ''} ${st.connecting ? 'loading' : ''}" data-action="connect" data-id="${tool.id}" ${st.connecting ? 'disabled' : ''}>
                   ${st.connecting 
                     ? '<span class="spinner"></span> Connecting...' 
                     : isJira 
                       ? '<span class="oauth-icon">↗</span> Connect Jira (OAuth 2.0)' 
                       : isLinear
                         ? '<span class="oauth-icon" style="color:#818cf8;">⚡</span> Connect Linear Workspace →'
                         : `Connect ${tool.name} →`}
                 </button>`
            }
          </div>
        </div>
      `;
    }).join('');

    grid.querySelectorAll('button[data-action]').forEach(btn => {
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const id = btn.dataset.id;
        const tool = this.tools.find(t => t.id === id);
        if (btn.dataset.action === 'connect') {
          if (id === 'jira') {
            this.redirectToJiraOAuth();
            return;
          }
          if (tool) this.integrationModal.open(tool, this.connectionState[id]);
        } else if (btn.dataset.action === 'manage') {
          if (tool) this.integrationModal.open(tool, this.connectionState[id]);
        } else if (btn.dataset.action === 'disconnect') {
          this.disconnectTool(id);
        }
      };
    });
  }

  redirectToJiraOAuth() {
    audio.playKeyClick();
    this.connectionState.jira.connecting = true;
    this.renderToolCards();

    const clientId = 'dG8quXiWlgINPHU6n00Mu1kTzAWltBG1';
    const redirectUri = window.location.origin;
    const scopes = ['read:jira-work', 'read:jira-user', 'offline_access'];
    const state = crypto.randomUUID ? crypto.randomUUID() : `state_${Date.now()}`;
    sessionStorage.setItem('jira_oauth_state', state);

    const authUrl = `https://auth.atlassian.com/authorize?audience=api.atlassian.com&client_id=${encodeURIComponent(clientId)}&scope=${encodeURIComponent(scopes.join(' '))}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${state}&response_type=code&prompt=consent`;
    window.location.href = authUrl;
  }

  handleOAuthReturn(code) {
    const jiraTool = this.tools.find(t => t.id === 'jira');
    if (!jiraTool) return;
    this.connectionState.jira.connecting = true;
    this.renderToolCards();
    this.integrationModal.executeLiveOAuthHandshake(jiraTool, false, code);
  }

  _renderToolMetrics(tool, st) {
    const d = tool.connectedData;
    if (!d) return '';
    const entries = Object.entries(d)
      .filter(([k, v]) => typeof v === 'string' || typeof v === 'number')
      .slice(0, 3);
    return `<div class="live-metrics-panel"><div class="metrics-header"><span class="metrics-title">ACTIVE TELEMETRY STREAM</span><span class="metrics-time">${st.connectedAt || 'Just now'}</span></div>${entries.map(([k, v]) =>
      `<div class="metric-item"><span class="m-k">${k.replace(/([A-Z])/g, ' $1').trim()}:</span><span class="m-v">${v}</span></div>`
    ).join('')}<div class="metric-log">${d.recentItem || ''}</div></div>`;
  }

  connectTool(id) {
    if (id === 'jira') {
      this.redirectToJiraOAuth();
      return;
    }
    const tool = this.tools.find(t => t.id === id);
    if (tool) this.integrationModal.open(tool, this.connectionState[id]);
  }

  disconnectTool(id, playSound = true) {
    if (!this.connectionState[id]) return;
    this.connectionState[id].connected = false;
    this.connectionState[id].connecting = false;
    this.connectionState[id].connectedAt = null;
    this.connectionState[id].realUser = null;
    this.connectionState[id].domain = null;
    this.connectionState[id].latency = null;

    // Clear saved persistent credentials
    this.integrationModal.clearCredentials(id);
    if (id === 'jira') {
      localStorage.removeItem('jira_custom_client_id');
      sessionStorage.removeItem('jira_oauth_state');
      fetch('/api/jira/oauth/disconnect').catch(() => {});
    }
    if (id === 'figma') {
      localStorage.removeItem('figma_access_token');
      localStorage.removeItem('figma_file_url');
    }
    if (id === 'linear') {
      localStorage.removeItem('linear_api_key');
      localStorage.removeItem('linear_workspace_slug');
      fetch('/api/linear/disconnect').catch(() => {});
    }

    // Reset telemetry metrics back to baseline template cleanly
    const tool = this.tools.find(t => t.id === id);
    if (tool && this._defaultConnectedData && this._defaultConnectedData[id]) {
      tool.connectedData = JSON.parse(JSON.stringify(this._defaultConnectedData[id]));
    }

    // Close modal if open for this tool
    if (this.integrationModal && this.integrationModal.activeTool && this.integrationModal.activeTool.id === id) {
      this.integrationModal.close();
    }

    if (playSound) {
      audio.playDisconnect();
    }
    this.renderToolCards();
    this.updateToolsStats();
    this.onStateChange(this.getConnectedCount(), this.getUploadedCount());
  }

  disconnectAllTools() {
    audio.playDisconnect();
    this.tools.forEach(t => {
      this.disconnectTool(t.id, false);
    });
    this.renderToolCards();
    this.updateToolsStats();
    this.onStateChange(this.getConnectedCount(), this.getUploadedCount());
  }

  connectAllTools() {
    audio.playKeyClick();
    const btn = document.getElementById('btn-connect-all');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner"></span> Connecting All 4 Tools...`;
    }

    this._isBatchConnecting = true;

    this.tools.forEach((t, i) => {
      setTimeout(() => {
        const spec = this.integrationModal.getSavedCredentials(t.id) || {
          user: `${t.id}-pm@company.com`,
          domain: t.defaultDomain,
          latency: `${24 + Math.floor(Math.random() * 20)}ms`
        };
        this.connectionState[t.id].connected = true;
        this.connectionState[t.id].connectedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        this.connectionState[t.id].realUser = spec.user;
        this.connectionState[t.id].domain = spec.domain;
        this.connectionState[t.id].latency = spec.latency;

        this.integrationModal.saveCredentials(t.id, {
          domain: spec.domain,
          user: spec.user,
          connectedAt: this.connectionState[t.id].connectedAt,
          latency: spec.latency,
          status: 'Active'
        });

        this.renderToolCards();
        this.updateToolsStats();
        this.onStateChange(this.getConnectedCount(), this.getUploadedCount());
      }, i * 180);
    });

    setTimeout(() => {
      this._isBatchConnecting = false;
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg> All 4 Tools Connected`;
      }
      audio.playConnectSuccess();
      confetti({ particleCount: 65, spread: 75, origin: { y: 0.6 } });

      const gotoUploadBtn = document.getElementById('btn-goto-upload');
      if (gotoUploadBtn) {
        gotoUploadBtn.style.background = '#10B981';
        gotoUploadBtn.style.color = '#FFF';
        gotoUploadBtn.style.borderColor = '#059669';
        gotoUploadBtn.style.boxShadow = '0 0 16px rgba(16, 185, 129, 0.4)';
        gotoUploadBtn.innerHTML = `<span>All Tools Connected! Proceeding to PM Copilot...</span> <span class="spinner" style="margin-left:6px;width:12px;height:12px;border:2px solid #fff;border-top-color:transparent;border-radius:50%;display:inline-block;animation:spin 0.8s linear infinite;"></span>`;
      }

      // Automatically proceed to PM Copilot
      setTimeout(() => {
        if (this.currentPhase === 'tools') {
          this.onPhaseChange('worker', this.workers[0].id);
        }
      }, 1500);
    }, this.tools.length * 180 + 100);
  }

  updateToolsStats() {
    const c = this.getConnectedCount();
    const elNum = document.getElementById('stat-connected-count');
    const elBar = document.getElementById('stat-progress-fill');
    const elTag = document.getElementById('stat-health-tag');
    if (elNum) elNum.innerText = c;
    if (elBar) elBar.style.width = `${(c / 4) * 100}%`;
    if (elTag) elTag.innerText = c === 4 ? 'All 4 Accounts Live' : c > 0 ? `${c}/4 Connected` : 'Awaiting Link';

    const discAllBtn = document.getElementById('btn-disconnect-all');
    if (discAllBtn) {
      discAllBtn.style.display = c > 0 ? 'inline-flex' : 'none';
      const labelSpan = discAllBtn.querySelector('span');
      if (labelSpan) labelSpan.innerText = `Disconnect All (${c})`;
    }

    const connectAllBtn = document.getElementById('btn-connect-all');
    if (connectAllBtn) {
      connectAllBtn.innerHTML = c === 4 
        ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg> All 4 Accounts Connected` 
        : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg> Connect All Tools`;
    }
  }

  _bindToolsEvents() {
    document.getElementById('btn-connect-all')?.addEventListener('click', () => this.connectAllTools());
    document.getElementById('btn-disconnect-all')?.addEventListener('click', () => this.disconnectAllTools());
    document.getElementById('btn-goto-upload')?.addEventListener('click', () => {
      this.onPhaseChange('worker', this.workers[0].id);
    });

    this.root?.querySelectorAll('.filter-tab').forEach(t => {
      t.onclick = () => {
        this.activeFilter = t.dataset.filter;
        this.root.querySelectorAll('.filter-tab').forEach(x => x.classList.remove('active'));
        t.classList.add('active');
        this.renderToolCards();
      };
    });
  }

  // ── PHASE 2: File Upload Hub ───────────────────────────────────────
  showUploadPhase() {
    this.currentPhase = 'upload';
    if (!this.root) return;
    this.show();

    this.root.innerHTML = `
      <div class="terminal-shell">
        ${this._renderUniversalHeader('upload')}
        <div class="terminal-body-scroll">
          ${this._renderUploadHero()}
          ${this._renderUploadStatsBar()}
          ${this._renderFileFilterTabs()}
          <div class="files-grid" id="files-cards-grid"></div>
          ${this._renderUploadCompletionBanner()}
          ${this._renderKeelMiniPipeline()}
        </div>
        ${this._renderUploadStickyFooter()}
      </div>
    `;

    this._bindUniversalEvents();
    this._bindUploadEvents();
    this.renderFileCards();
    this.updateUploadStats();
  }

  _renderUploadHero() {
    const uploaded = this.getUploadedCount();
    const total = this.files.length;
    const canProceed = (uploaded >= 1);
    const isFullyUploaded = (uploaded === total && total > 0);
    return `
      <section class="command-hero">
        <div class="hero-content">
          <div class="hero-badge">Phase 2 — Product Artifacts Station</div>
          <h1 class="hero-title">Product Artifacts File Upload</h1>
          <p class="hero-subtitle">Upload product artifacts to feed into the KEEL intelligence layer. Upload at least 1 file to launch PM Copilot (or fast-ingest all ${total}).</p>
        </div>
        <div class="hero-actions">
          ${uploaded > 0 ? `
            <button class="btn-action-disconnect-all" id="btn-clear-all-uploads" style="display:inline-flex;align-items:center;gap:6px;background:#FFF1F2;color:#E11D48;border:1px solid #FECDD3;padding:8px 14px;border-radius:var(--radius-md);font-weight:600;font-size:13px;cursor:pointer;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
              <span>Clear All (${uploaded})</span>
            </button>
          ` : ''}
          ${!isFullyUploaded ? `
            <button class="btn-action-primary" id="btn-upload-all-files" style="display:inline-flex;align-items:center;gap:6px;background:#2563EB;color:#FFF;padding:8px 14px;border-radius:var(--radius-md);font-weight:600;font-size:13px;cursor:pointer;border:none;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              <span>⚡ Fast Ingest All ${total} Files</span>
            </button>
          ` : ''}
          <button class="btn-action-secondary ${canProceed ? 'ready-btn' : 'locked-btn'}" id="btn-goto-first-worker" ${!canProceed ? 'disabled' : ''} style="${!canProceed ? 'opacity:0.65;cursor:not-allowed;background:#64748B;color:#FFF;border-color:#64748B;' : 'background:#059669;color:#FFF;border-color:#059669;cursor:pointer;box-shadow:0 0 16px rgba(16, 185, 129, 0.4);'}">
            ${canProceed ? `Proceed to PM Copilot →` : `Upload 1+ Files to Proceed 🔒`}
          </button>
        </div>
      </section>
    `;
  }

  _renderUploadCompletionBanner() {
    const uploaded = this.getUploadedCount();
    const total = this.files.length;
    const canProceed = (uploaded >= 1);
    const isFullyUploaded = (uploaded === total && total > 0);
    return `
      <div class="upload-completion-banner ${canProceed ? 'is-ready' : 'is-pending'}" id="upload-completion-banner">
        <div class="ucb-glow-aura"></div>
        <div class="ucb-content">
          <div class="ucb-badge-wrap">
            <span class="ucb-badge-icon">${canProceed ? '🎉' : '⏳'}</span>
            <div class="ucb-text-group">
              <h3 class="ucb-title" id="ucb-status-title">
                ${isFullyUploaded 
                  ? 'All 16 Product Artifacts Ready & Validated!' 
                  : canProceed 
                    ? `${uploaded} Product Artifact${uploaded > 1 ? 's' : ''} Ready — You Can Proceed!` 
                    : `Upload at Least 1 File to Proceed (${uploaded}/${total})`}
              </h3>
              <p class="ucb-desc" id="ucb-status-desc">
                ${canProceed
                  ? `KEEL Intelligence Vault has indexed ${uploaded} product file${uploaded > 1 ? 's' : ''}. You can proceed to PM Copilot now or upload remaining files anytime.`
                  : `Please upload at least 1 product artifact file to unlock autonomous PM Copilot, or click Fast Ingest to automatically populate sample files.`}
              </p>
            </div>
          </div>
          <div class="ucb-actions">
            <button class="btn-banner-proceed ${canProceed ? 'ready-btn' : 'locked-btn'}" id="btn-bottom-proceed" ${!canProceed ? 'disabled' : ''}>
              <span>${canProceed ? `Proceed to PM Copilot →` : `Upload 1+ Files to Proceed 🔒`}</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  _renderUploadStickyFooter() {
    const uploaded = this.getUploadedCount();
    const total = this.files.length;
    const canProceed = (uploaded >= 1);
    const isFullyUploaded = (uploaded === total && total > 0);
    return `
      <div class="upload-sticky-footer ${canProceed ? 'ready' : 'pending'}" id="upload-sticky-footer">
        <div class="usf-inner">
          <div class="usf-left">
            <div class="usf-indicator ${canProceed ? 'pulse-green' : 'pulse-amber'}"></div>
            <div class="usf-status-text">
              <span class="usf-main-label" id="usf-main-label">
                ${isFullyUploaded 
                  ? '✨ All 16 Artifacts Ingested & Verified' 
                  : canProceed 
                    ? `✨ ${uploaded} of ${total} Artifacts Uploaded — Ready to Launch` 
                    : `Ingestion Standby: 0 / ${total} Files Uploaded`}
              </span>
              <span class="usf-sub-label" id="usf-sub-label">
                ${canProceed 
                  ? 'PM Copilot is unlocked — click Proceed to launch workspace' 
                  : `Upload at least 1 product artifact file to unlock PM Copilot`}
              </span>
            </div>
          </div>
          <div class="usf-right">
            <button class="usf-btn-fast-ingest" id="btn-sticky-fast-ingest" style="display:${isFullyUploaded ? 'none' : 'inline-flex'};">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
              <span>Fast Ingest All</span>
            </button>
            <button class="usf-btn-proceed ${canProceed ? 'ready' : 'locked'}" id="btn-sticky-proceed" ${!canProceed ? 'disabled' : ''}>
              <span>${canProceed ? 'Proceed to PM Copilot →' : 'Upload 1+ Files to Proceed 🔒'}</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  _renderUploadStatsBar() {
    const uploaded = this.getUploadedCount();
    const total = this.files.length;
    return `
      <section class="stats-matrix">
        <div class="stat-card">
          <span class="stat-label">Artifacts Ingested</span>
          <div class="stat-value-group"><span class="stat-num" id="stat-uploaded-count">${uploaded}</span><span class="stat-total">/ ${total}</span></div>
          <div class="stat-progress-track"><div class="stat-progress-bar" id="stat-upload-progress" style="width:${(uploaded / total) * 100}%"></div></div>
        </div>
        <div class="stat-card">
          <span class="stat-label">Upload Mode</span>
          <div class="stat-value-group"><span class="stat-tag" id="stat-upload-tag">${uploaded === total ? 'All Files Stored' : uploaded > 0 ? `${uploaded}/${total} Ready` : 'Manual Upload'}</span></div>
          <span class="stat-meta">Local device file selector</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">Storage Target</span>
          <div class="stat-value-group"><span class="stat-status">Keel Knowledge Vault</span></div>
          <span class="stat-meta">Indexed for squad copilot</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">Ingestion Health</span>
          <div class="stat-value-group"><span class="stat-workspace">${uploaded > 0 ? 'Verified Link' : 'Standby'}</span></div>
          <span class="stat-meta">Instant parser readiness</span>
        </div>
      </section>
    `;
  }

  _renderFileFilterTabs() {
    const cats = [
      { key: 'all', label: 'All Artifacts (16)', count: 16 },
      { key: 'strategy', label: 'Requirements & PRDs', count: 3 },
      { key: 'design', label: 'Design & UX', count: 2 },
      { key: 'analytics', label: 'Analytics & Heatmaps', count: 4 },
      { key: 'engineering', label: 'Backlogs & CI/CD', count: 4 },
      { key: 'support', label: 'Customer Voice & Tickets', count: 3 }
    ];
    return `<nav class="filter-tabs">${cats.map(c =>
      `<button class="filter-tab ${this.activeFileFilter === c.key ? 'active' : ''}" data-file-filter="${c.key}">${c.label}</button>`
    ).join('')}</nav>`;
  }

  renderFileCards() {
    const grid = document.getElementById('files-cards-grid');
    if (!grid) return;

    const filtered = this.activeFileFilter === 'all' ? this.files : this.files.filter(f => f.category === this.activeFileFilter);
    let cardsHtml = filtered.map(file => {
      const st = this.uploadState[file.id] || {};
      return `
        <div class="file-simple-card ${st.uploaded ? 'uploaded' : ''}" data-file-id="${file.id}">
          <div class="file-simple-name-group">
            <span class="file-simple-name">${file.name}</span>
            ${st.uploaded ? `
              <div class="file-uploaded-meta">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                <span class="file-uploaded-filename" title="${st.fileName}">${st.fileName}</span>
                <span class="file-uploaded-size">${st.fileSize || ''}</span>
              </div>
            ` : ''}
          </div>
          <div class="file-simple-action-group">
            <input type="file" id="input-file-${file.id}" style="display:none;" />
            <button class="btn-file-upload ${st.uploaded ? 'uploaded' : ''}" data-file-id="${file.id}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              <span>${st.uploaded ? 'Replace' : 'Upload'}</span>
            </button>
            ${st.uploaded ? `
              <button class="btn-file-delete" data-clear-id="${file.id}" title="Remove uploaded file">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');

    // Append custom uploaded files (any arbitrary file uploaded by the PM)
    const customKeys = Object.keys(this.uploadState).filter(k => {
      return this.uploadState[k]?.uploaded && !this.files.some(f => f.id === k);
    });

    if (customKeys.length > 0) {
      cardsHtml += `
        <div style="grid-column: 1 / -1; margin-top: 14px; margin-bottom: 6px;">
          <div style="font-size: 13px; font-weight: 700; color: #0F172A; display: flex; align-items: center; justify-content: space-between;">
            <span>🚀 Custom Uploaded Artifacts (${customKeys.length}):</span>
            <span style="font-size: 11px; color: #1D4ED8; background: #EFF6FF; padding: 2px 8px; border-radius: 4px; font-weight: 600;">Docling Scraped &amp; Active in Copilot</span>
          </div>
        </div>
      ` + customKeys.map(k => {
        const st = this.uploadState[k];
        return `
          <div class="file-simple-card uploaded" data-file-id="${k}">
            <div class="file-simple-name-group">
              <span class="file-simple-name">${st.fileName}</span>
              <div class="file-uploaded-meta">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                <span class="file-uploaded-filename" title="${st.fileName}">${st.fileName}</span>
                <span class="file-uploaded-size">${st.fileSize || ''}</span>
                <span style="font-size:10px; background:#EFF6FF; color:#1D4ED8; padding:1px 6px; border-radius:4px; font-weight:600;">Docling Mined</span>
              </div>
            </div>
            <div class="file-simple-action-group">
              <button class="btn-file-delete" data-clear-id="${k}" title="Remove custom file">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>
        `;
      }).join('');
    }

    grid.innerHTML = cardsHtml;

    // Bind Upload buttons to trigger native file dialog
    grid.querySelectorAll('button[data-file-id]').forEach(btn => {
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const id = btn.dataset.fileId;
        const fileInput = document.getElementById(`input-file-${id}`);
        if (fileInput) {
          fileInput.value = '';
          fileInput.onchange = (ev) => {
            const file = ev.target.files && ev.target.files[0];
            if (file) {
              this.handleManualFileUpload(id, file);
            }
          };
          fileInput.click();
        }
      };
    });

    // Bind Clear/Delete buttons
    grid.querySelectorAll('button[data-clear-id]').forEach(btn => {
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.clearUploadedFile(btn.dataset.clearId);
      };
    });

    // Drag-and-drop onto file rows
    grid.querySelectorAll('.file-simple-card').forEach(card => {
      card.addEventListener('dragover', (e) => {
        e.preventDefault();
        card.classList.add('drag-hover');
      });
      card.addEventListener('dragleave', () => {
        card.classList.remove('drag-hover');
      });
      card.addEventListener('drop', (e) => {
        e.preventDefault();
        card.classList.remove('drag-hover');
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) {
          this.handleManualFileUpload(card.dataset.fileId, file);
        }
      });
    });
  }

  handleUniversalFilesUpload(fileList) {
    if (!fileList || fileList.length === 0) return;
    audio.playKeyClick();

    Array.from(fileList).forEach((file, idx) => {
      const lowerName = file.name.toLowerCase();
      let matchedSlot = this.files.find(f => {
        return f.name.toLowerCase() === lowerName || 
               (f.sampleFiles && f.sampleFiles.some(s => s.toLowerCase() === lowerName));
      });

      if (!matchedSlot && /prd/i.test(lowerName) && !this.uploadState['prd']?.uploaded) {
        matchedSlot = this.files.find(f => f.id === 'prd');
      }

      const slotId = matchedSlot ? matchedSlot.id : `custom-file-${Date.now()}-${idx}-${file.name.replace(/[^a-zA-Z0-9]/g, '_')}`;
      this.handleManualFileUpload(slotId, file);
    });
  }

  handleManualFileUpload(id, file) {
    if (!id || !file) return;

    const sizeStr = file.size > 1024 * 1024 
      ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` 
      : `${Math.max(1, Math.round(file.size / 1024))} KB`;

    this.uploadState[id] = {
      uploaded: true,
      uploading: false,
      fileName: file.name,
      fileSize: sizeStr,
      fileType: file.type || file.name.split('.').pop()?.toUpperCase() || 'FILE',
      uploadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      fileCount: 1,
      customContent: null,
      doclingData: null
    };

    if (file) {
      const reader = new FileReader();
      reader.onload = async (e) => {
        if (this.uploadState[id]) {
          const content = e.target.result;
          this.uploadState[id].customContent = content;
          this.saveUploadsToStorage();
          if (this.copilotView) {
            this.copilotView.syncWithUploadState(this.uploadState);
          }

          // Invoke real-time Docling Scraper
          try {
            const resp = await fetch('/api/docling/scrape', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ fileName: file.name, content: content })
            });
            if (resp.ok) {
              const docData = await resp.json();
              this.uploadState[id].doclingData = docData;
              this.saveUploadsToStorage();
              if (this.copilotView) {
                this.copilotView.syncWithUploadState(this.uploadState);
              }
              this.renderFileCards();
              console.log(`[Docling] Scraped ${file.name} successfully:`, docData.metadata);
            }
          } catch (err) {
            console.warn('[Docling Scrape]', err);
          }
        }
      };
      reader.readAsText(file);
    }

    this.saveUploadsToStorage();
    if (this.copilotView) {
      this.copilotView.syncWithUploadState(this.uploadState);
    }
    const u = this.getUploadedCount();
    const total = this.files.length;
    if (u === total) {
      audio.playConnectSuccess();
      confetti({ particleCount: 75, spread: 85, origin: { y: 0.6 } });
    } else {
      audio.playUploadSuccess();
      confetti({ particleCount: 40, spread: 60, origin: { y: 0.7 } });
    }
    this.renderFileCards();
    this.updateUploadStats();
    this.onStateChange(this.getConnectedCount(), this.getUploadedCount());
  }

  clearUploadedFile(id) {
    if (!this.uploadState[id]) return;
    if (id.startsWith('custom-file-') || !this.files.some(f => f.id === id)) {
      delete this.uploadState[id];
    } else {
      this.uploadState[id] = {
        uploaded: false,
        uploading: false,
        fileName: null,
        fileSize: null,
        fileType: null,
        uploadedAt: null,
        fileCount: 0,
        customContent: null,
        doclingData: null
      };
    }
    this.saveUploadsToStorage();
    audio.playDisconnect();
    if (this.copilotView) {
      this.copilotView.syncWithUploadState(this.uploadState);
    }
    this.renderFileCards();
    this.updateUploadStats();
    this.onStateChange(this.getConnectedCount(), this.getUploadedCount());
  }

  clearAllUploads() {
    audio.playDisconnect();
    this.files.forEach(f => {
      this.uploadState[f.id] = {
        uploaded: false,
        uploading: false,
        fileName: null,
        fileSize: null,
        fileType: null,
        uploadedAt: null,
        fileCount: 0,
        customContent: null,
        doclingData: null
      };
    });
    this.saveUploadsToStorage();
    this.renderFileCards();
    this.updateUploadStats();
    this.onStateChange(this.getConnectedCount(), this.getUploadedCount());
  }

  async uploadAllFiles(silent = false) {
    const demoMapping = {
      prd: '01_PRD_Search_and_Onboarding.md',
      specs: '02_API_Spec_Events_and_Auth.yaml',
      stories: '03_User_Stories_and_Epics.csv',
      backlogs: '04_Sprint_Backlog_and_TechDebt.csv',
      figmafiles: '05_Figma_DesignSystem_Tokens.json',
      uxresearch: '06_UX_Research_Interviews.md',
      sessions: '07_ClickStream_Session_Recordings.json',
      heatmaps: '08_Heatmap_and_ScrollDepth.csv',
      abtests: '09_AB_Test_Variant_Results.csv',
      prodanalytics: '10_Funnel_Analytics_and_Retention.csv',
      bugqc: '11_Bug_Triage_and_QA_Suite.json',
      support: '12_Zendesk_Support_Tickets.csv',
      features: '13_Feature_Requests_Canny_Top50.json',
      reviews: '14_Customer_Reviews_and_NPS.csv',
      telemetry: '15_Release_Telemetry_Latency_Trace.json',
      cicddata: '16_CICD_Build_Pipeline_Log.log'
    };

    // Load actual real file contents from disk via backend endpoint
    let loadedFiles = {};
    try {
      const resp = await fetch('/api/demo-files/load-all');
      if (resp.ok) {
        const data = await resp.json();
        if (data.files) loadedFiles = data.files;
      }
    } catch (e) {
      console.warn('Could not load demo files from backend', e);
    }

    this.files.forEach(f => {
      const demoName = demoMapping[f.id] || f.sampleFiles?.[0] || `${f.name}-Export.pdf`;
      const loaded = loadedFiles[demoName];
      this.uploadState[f.id] = {
        uploaded: true,
        uploading: false,
        fileName: demoName,
        fileSize: loaded?.size || '1.2 MB',
        fileType: demoName.split('.').pop()?.toUpperCase() || 'FILE',
        uploadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        fileCount: 1,
        customContent: loaded?.content || null,
        doclingData: null
      };
    });

    // Scrape PRD with Docling real-time engine
    try {
      const dResp = await fetch('/api/docling/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath: 'demo_files/01_PRD_Search_and_Onboarding.md' })
      });
      if (dResp.ok) {
        const docRes = await dResp.json();
        if (this.uploadState['prd']) {
          this.uploadState['prd'].doclingData = docRes;
        }
      }
    } catch (e) {
      console.warn('Docling scrape note:', e);
    }

    this.saveUploadsToStorage();
    if (this.copilotView) {
      this.copilotView.syncWithUploadState(this.uploadState);
    }
    if (!silent) {
      audio.playUploadSuccess();
      confetti({ particleCount: 60, spread: 80, origin: { y: 0.6 } });
    }
    this.renderFileCards();
    this.updateUploadStats();
    this.onStateChange(this.getConnectedCount(), this.getUploadedCount());
  }

  updateUploadStats() {
    const u = this.getUploadedCount();
    const total = this.files.length;
    const canProceed = (u >= 1);
    const isFullyUploaded = (u === total && total > 0);

    // 1. Matrix stats numbers
    const elNum = document.getElementById('stat-uploaded-count');
    const elBar = document.getElementById('stat-upload-progress');
    const elTag = document.getElementById('stat-upload-tag');
    if (elNum) elNum.innerText = u;
    if (elBar) elBar.style.width = `${(u / total) * 100}%`;
    if (elTag) elTag.innerText = isFullyUploaded ? `All ${total} Files Ready` : u > 0 ? `${u}/${total} Ready (Unlocked)` : 'Manual Upload';

    // 2. Clear All button
    const clearBtn = document.getElementById('btn-clear-all-uploads');
    if (clearBtn) {
      clearBtn.style.display = u > 0 ? 'inline-flex' : 'none';
      const labelSpan = clearBtn.querySelector('span');
      if (labelSpan) labelSpan.innerText = `Clear All (${u})`;
    }

    // 3. Top Hero proceed button
    const heroProceedBtn = document.getElementById('btn-goto-first-worker');
    if (heroProceedBtn) {
      if (canProceed) {
        heroProceedBtn.disabled = false;
        heroProceedBtn.removeAttribute('disabled');
        heroProceedBtn.className = 'btn-action-secondary ready-btn';
        heroProceedBtn.style.opacity = '1';
        heroProceedBtn.style.cursor = 'pointer';
        heroProceedBtn.style.background = '#059669';
        heroProceedBtn.style.color = '#FFF';
        heroProceedBtn.style.borderColor = '#059669';
        heroProceedBtn.style.boxShadow = '0 0 16px rgba(16, 185, 129, 0.45)';
        heroProceedBtn.innerHTML = `<span>Proceed to PM Copilot →</span>`;
      } else {
        heroProceedBtn.disabled = true;
        heroProceedBtn.setAttribute('disabled', 'true');
        heroProceedBtn.className = 'btn-action-secondary locked-btn';
        heroProceedBtn.style.opacity = '0.65';
        heroProceedBtn.style.cursor = 'not-allowed';
        heroProceedBtn.style.background = '#64748B';
        heroProceedBtn.style.color = '#FFF';
        heroProceedBtn.style.borderColor = '#64748B';
        heroProceedBtn.style.boxShadow = 'none';
        heroProceedBtn.innerHTML = `<span>Upload 1+ Files to Proceed 🔒</span>`;
      }
    }

    const heroFastIngestBtn = document.getElementById('btn-upload-all-files');
    if (heroFastIngestBtn) {
      heroFastIngestBtn.style.display = isFullyUploaded ? 'none' : 'inline-flex';
    }

    // 4. Bottom Completion Banner
    const banner = document.getElementById('upload-completion-banner');
    if (banner) {
      if (canProceed) {
        banner.classList.add('is-ready');
        banner.classList.remove('is-pending');
      } else {
        banner.classList.remove('is-ready');
        banner.classList.add('is-pending');
      }
      const icon = banner.querySelector('.ucb-badge-icon');
      if (icon) icon.innerText = canProceed ? '🎉' : '⏳';
    }

    const bannerTitle = document.getElementById('ucb-status-title');
    if (bannerTitle) {
      bannerTitle.innerText = isFullyUploaded 
        ? 'All 16 Product Artifacts Ready & Validated!' 
        : canProceed
          ? `${u} Product Artifact${u > 1 ? 's' : ''} Ready — You Can Proceed!`
          : `Upload at Least 1 File to Proceed (${u} / ${total})`;
    }

    const bannerDesc = document.getElementById('ucb-status-desc');
    if (bannerDesc) {
      bannerDesc.innerText = canProceed
        ? `KEEL Intelligence Vault has indexed ${u} product file${u > 1 ? 's' : ''}. You can proceed to PM Copilot now or upload remaining files anytime.`
        : `Please upload at least 1 product artifact file to unlock autonomous PM Copilot, or click Fast Ingest to automatically populate sample files.`;
    }

    const bannerProceedBtn = document.getElementById('btn-bottom-proceed');
    if (bannerProceedBtn) {
      if (canProceed) {
        bannerProceedBtn.disabled = false;
        bannerProceedBtn.removeAttribute('disabled');
        bannerProceedBtn.className = 'btn-banner-proceed ready-btn';
        bannerProceedBtn.innerHTML = `<span>Proceed to PM Copilot →</span>`;
      } else {
        bannerProceedBtn.disabled = true;
        bannerProceedBtn.setAttribute('disabled', 'true');
        bannerProceedBtn.className = 'btn-banner-proceed locked-btn';
        bannerProceedBtn.innerHTML = `<span>Upload 1+ Files to Proceed 🔒</span>`;
      }
    }

    // 5. Sticky Footer Action Bar
    const stickyFooter = document.getElementById('upload-sticky-footer');
    if (stickyFooter) {
      if (canProceed) {
        stickyFooter.classList.add('ready');
        stickyFooter.classList.remove('pending');
      } else {
        stickyFooter.classList.remove('ready');
        stickyFooter.classList.add('pending');
      }
      const indicator = stickyFooter.querySelector('.usf-indicator');
      if (indicator) {
        indicator.className = canProceed ? 'usf-indicator pulse-green' : 'usf-indicator pulse-amber';
      }
    }

    const stickyMainLabel = document.getElementById('usf-main-label');
    if (stickyMainLabel) {
      stickyMainLabel.innerText = isFullyUploaded
        ? '✨ All 16 Artifacts Ingested & Verified'
        : canProceed
          ? `✨ ${u} of ${total} Artifacts Uploaded — Ready to Launch`
          : `Ingestion Standby: 0 / ${total} Files Uploaded`;
    }

    const stickySubLabel = document.getElementById('usf-sub-label');
    if (stickySubLabel) {
      stickySubLabel.innerText = canProceed
        ? 'PM Copilot is unlocked — click Proceed to launch workspace'
        : `Upload at least 1 product artifact file to unlock PM Copilot`;
    }

    const stickyFastIngest = document.getElementById('btn-sticky-fast-ingest');
    if (stickyFastIngest) {
      stickyFastIngest.style.display = isFullyUploaded ? 'none' : 'inline-flex';
    }

    const stickyProceedBtn = document.getElementById('btn-sticky-proceed');
    if (stickyProceedBtn) {
      if (canProceed) {
        stickyProceedBtn.disabled = false;
        stickyProceedBtn.removeAttribute('disabled');
        stickyProceedBtn.className = 'usf-btn-proceed ready';
        stickyProceedBtn.innerHTML = `<span>Proceed to PM Copilot →</span>`;
      } else {
        stickyProceedBtn.disabled = true;
        stickyProceedBtn.setAttribute('disabled', 'true');
        stickyProceedBtn.className = 'usf-btn-proceed locked';
        stickyProceedBtn.innerHTML = `<span>Upload 1+ Files to Proceed 🔒</span>`;
      }
    }

    // 6. Header Tab Upload count
    const navUploadTab = document.getElementById('nav-btn-upload');
    if (navUploadTab) {
      const span = navUploadTab.querySelector('span');
      if (span) span.innerText = `2. File Upload (${u}/${total})`;
    }
  }

  _bindUploadEvents() {
    const handleProceed = (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      const currentUploaded = this.getUploadedCount();
      if (currentUploaded < 1) {
        audio.playDisconnect();
        alert(`Please upload at least 1 product artifact file before proceeding to PM Copilot.`);
        return;
      }
      audio.playKeyClick();
      this.onPhaseChange('worker', this.workers[0].id);
    };

    document.getElementById('btn-clear-all-uploads')?.addEventListener('click', () => this.clearAllUploads());
    
    document.getElementById('btn-upload-all-files')?.addEventListener('click', () => {
      this.uploadAllFiles();
      this.showUploadPhase();
    });

    document.getElementById('btn-sticky-fast-ingest')?.addEventListener('click', () => {
      this.uploadAllFiles();
      this.showUploadPhase();
    });

    document.getElementById('btn-goto-first-worker')?.addEventListener('click', handleProceed);
    document.getElementById('btn-bottom-proceed')?.addEventListener('click', handleProceed);
    document.getElementById('btn-sticky-proceed')?.addEventListener('click', handleProceed);

    this.root?.querySelectorAll('button[data-file-filter]').forEach(t => {
      t.onclick = () => {
        this.activeFileFilter = t.dataset.fileFilter;
        this.root.querySelectorAll('button[data-file-filter]').forEach(x => x.classList.remove('active'));
        t.classList.add('active');
        this.renderFileCards();
      };
    });
  }

  navigateWalkToWorker(workerId) {
    if (this.selectedWorkerId === workerId && this.currentPhase === 'worker') return;
    this.selectedWorkerId = workerId;
    if (this.root) {
      this.root.innerHTML = '';
      this.hide();
    }
    this.onPhaseChange('worker', workerId);
  }

  navigateWalkToTools() {
    if (this.root) {
      this.root.innerHTML = '';
      this.hide();
    }
    this.onPhaseChange('tools');
  }

  _mountWorkerNavHUD(worker) {
    const existing = document.getElementById('worker-nav-floating-widget');
    if (existing) existing.remove();

    const currentIndex = this.workers.findIndex(w => w.id === worker.id);
    const prevWorker = this.workers[(currentIndex - 1 + this.workers.length) % this.workers.length];
    const nextWorker = this.workers[(currentIndex + 1) % this.workers.length];

    const widget = document.createElement('div');
    widget.id = 'worker-nav-floating-widget';
    widget.className = 'worker-nav-floating-widget';
    widget.setAttribute('role', 'toolbar');
    widget.setAttribute('aria-label', 'Squad Employee Navigation');
    widget.innerHTML = `
      <button class="wnw-btn wnw-arrow-btn" id="wnw-btn-prev" title="Walk to #${prevWorker.index} ${prevWorker.name} (${prevWorker.role})">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
      </button>

      <button class="wnw-btn wnw-emp-btn" id="wnw-btn-menu" title="Click to Switch & Walk to any Squad Employee">
        <span class="wnw-avatar" style="background:${worker.color || '#3B82F6'}">${worker.avatarInitials}</span>
        <span class="wnw-info">
          <span class="wnw-role">Worker #${worker.index} &bull; ${worker.role}</span>
          <span class="wnw-name">${worker.name}</span>
        </span>
        <span class="wnw-badge">Switch &bull; Walk</span>
        <svg class="wnw-chevron" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
      </button>

      <button class="wnw-btn wnw-arrow-btn" id="wnw-btn-next" title="Walk to #${nextWorker.index} ${nextWorker.name} (${nextWorker.role})">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
      </button>

      <div class="wnw-divider"></div>

      <button class="wnw-btn wnw-office-btn" id="wnw-btn-office" title="Walk back to Main Office / Tools Bench (Esc)">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        <span>Office</span>
      </button>
    `;

    this.root?.appendChild(widget);

    widget.querySelector('#wnw-btn-prev')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.navigateWalkToWorker(prevWorker.id);
    });

    widget.querySelector('#wnw-btn-next')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.navigateWalkToWorker(nextWorker.id);
    });

    widget.querySelector('#wnw-btn-menu')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openEmployeesModal();
    });

    widget.querySelector('#wnw-btn-office')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.navigateWalkToTools();
    });

    // Make widget freely draggable
    let isDragging = false;
    let startX = 0, startY = 0;
    let origLeft = 0, origTop = 0;

    const onPointerDown = (e) => {
      if (e.target.closest('button')) return;
      isDragging = true;
      const rect = widget.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      origLeft = rect.left;
      origTop = rect.top;
      widget.classList.add('dragging');
      widget.style.bottom = 'auto';
      widget.style.right = 'auto';
      widget.style.left = `${origLeft}px`;
      widget.style.top = `${origTop}px`;
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
    };

    const onPointerMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      widget.style.left = `${Math.max(10, Math.min(window.innerWidth - widget.offsetWidth - 10, origLeft + dx))}px`;
      widget.style.top = `${Math.max(10, Math.min(window.innerHeight - widget.offsetHeight - 10, origTop + dy))}px`;
    };

    const onPointerUp = () => {
      isDragging = false;
      widget.classList.remove('dragging');
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    widget.addEventListener('pointerdown', onPointerDown);
  }

  // ── PHASE 3: WORKER WORKSTATION SCREEN (FULL WIDTH FOR ALL EMPLOYEES) ──
  showWorkerPhase(workerId) {
    this.currentPhase = 'worker';
    this.selectedWorkerId = workerId;
    const worker = this.workers.find(w => w.id === workerId) || this.workers[0];
    if (!this.root) return;
    this.show();

    // Worker #1 PM Copilot: Full screen exact replica of PM Copilot
    if (worker.id === 'pm-copilot') {
      this.root.innerHTML = `
        <div class="pm-copilot-fullscreen-blank" id="pm-copilot-fullscreen-blank" style="position: fixed; inset: 0; width: 100vw; height: 100vh; background: #FFFFFF; z-index: 10000; overflow: hidden; margin: 0; padding: 0;">
          <iframe id="pm-copilot-iframe" src="/pm_copilot/index.html" style="position: absolute; top: 0; left: 0; width: 100vw; height: 100vh; border: none; outline: none; margin: 0; padding: 0; display: block;" title="PM Copilot"></iframe>
        </div>
      `;
      this._mountWorkerNavHUD(worker);
      const handleEsc = (e) => {
        if (e.key === 'Escape' && this.selectedWorkerId === 'pm-copilot') {
          window.removeEventListener('keydown', handleEsc);
          this.navigateWalkToTools();
        }
      };
      window.addEventListener('keydown', handleEsc);

      const frame = document.getElementById('pm-copilot-iframe');
      if (frame) {
        frame.addEventListener('load', () => {
          try {
            frame.contentWindow?.addEventListener('keydown', (e) => {
              if (e.key === 'Escape') {
                this.navigateWalkToTools();
              }
            });
          } catch (_) {}
        });
      }
      return;
    }

    // Worker #2 PRD & Specs: Full screen exact replica of PRD and Specs
    if (worker.id === 'prd-specs') {
      this.root.innerHTML = `
        <div class="prd-specs-fullscreen-container" id="prd-specs-fullscreen-container" style="position: fixed; inset: 0; width: 100vw; height: 100vh; background: #0E131F; z-index: 10000; overflow: hidden; margin: 0; padding: 0;">
          <iframe id="prd-specs-iframe" src="/prd_and_specs/index.html" style="position: absolute; top: 0; left: 0; width: 100vw; height: 100vh; border: none; outline: none; margin: 0; padding: 0; display: block;" title="PRD and Specs"></iframe>
        </div>
      `;
      this._mountWorkerNavHUD(worker);
      const handleEsc = (e) => {
        if (e.key === 'Escape' && this.selectedWorkerId === 'prd-specs') {
          window.removeEventListener('keydown', handleEsc);
          this.navigateWalkToTools();
        }
      };
      window.addEventListener('keydown', handleEsc);

      const frame = document.getElementById('prd-specs-iframe');
      if (frame) {
        frame.addEventListener('load', () => {
          try {
            frame.contentWindow?.addEventListener('keydown', (e) => {
              if (e.key === 'Escape') {
                this.navigateWalkToTools();
              }
            });
          } catch (_) {}
        });
      }
      return;
    }

    // Worker #3 Prioritization: Full screen exact replica of Prioritization Workstation
    if (worker.id === 'prioritization') {
      this.root.innerHTML = `
        <div class="prioritization-fullscreen-container" id="prioritization-fullscreen-container" style="position: fixed; inset: 0; width: 100vw; height: 100vh; background: #0F172A; z-index: 10000; overflow: hidden; margin: 0; padding: 0;">
          <iframe id="prioritization-iframe" src="/prioritization/index.html" style="position: absolute; top: 0; left: 0; width: 100vw; height: 100vh; border: none; outline: none; margin: 0; padding: 0; display: block;" title="Prioritization Engine"></iframe>
        </div>
      `;
      this._mountWorkerNavHUD(worker);
      const handleEsc = (e) => {
        if (e.key === 'Escape' && this.selectedWorkerId === 'prioritization') {
          window.removeEventListener('keydown', handleEsc);
          this.navigateWalkToTools();
        }
      };
      window.addEventListener('keydown', handleEsc);

      const frame = document.getElementById('prioritization-iframe');
      if (frame) {
        frame.addEventListener('load', () => {
          try {
            frame.contentWindow?.addEventListener('keydown', (e) => {
              if (e.key === 'Escape') {
                this.navigateWalkToTools();
              }
            });
          } catch (_) {}
        });
      }
      return;
    }

    // Worker #4 UX Analysis: Full screen exact replica of UX Analyst Workspace
    if (worker.id === 'ux-analysis') {
      this.root.innerHTML = `
        <div class="ux-analysis-fullscreen-container" id="ux-analysis-fullscreen-container" style="position: fixed; inset: 0; width: 100vw; height: 100vh; background: #06090e; z-index: 10000; overflow: hidden; margin: 0; padding: 0;">
          <iframe id="ux-analysis-iframe" src="/ux_analysis/index.html" style="position: absolute; top: 0; left: 0; width: 100vw; height: 100vh; border: none; outline: none; margin: 0; padding: 0; display: block;" title="UX Analyst"></iframe>
        </div>
      `;
      this._mountWorkerNavHUD(worker);
      const handleEsc = (e) => {
        if (e.key === 'Escape' && this.selectedWorkerId === 'ux-analysis') {
          window.removeEventListener('keydown', handleEsc);
          this.navigateWalkToTools();
        }
      };
      window.addEventListener('keydown', handleEsc);

      const frame = document.getElementById('ux-analysis-iframe');
      if (frame) {
        frame.addEventListener('load', () => {
          try {
            frame.contentWindow?.addEventListener('keydown', (e) => {
              if (e.key === 'Escape') {
                this.navigateWalkToTools();
              }
            });
          } catch (_) {}
        });
      }
      return;
    }

    // Worker #5 Behaviour Analytics: Full screen exact replica of Behaviour Analysis Workspace
    if (worker.id === 'behaviour-analytics') {
      this.root.innerHTML = `
        <div class="behaviour-analytics-fullscreen-container" id="behaviour-analytics-fullscreen-container" style="position: fixed; inset: 0; width: 100vw; height: 100vh; background: #06090f; z-index: 10000; overflow: hidden; margin: 0; padding: 0;">
          <iframe id="behaviour-analytics-iframe" src="/behaviour_analysis/index.html" style="position: absolute; top: 0; left: 0; width: 100vw; height: 100vh; border: none; outline: none; margin: 0; padding: 0; display: block;" title="Behaviour Analytics"></iframe>
        </div>
      `;
      this._mountWorkerNavHUD(worker);
      const handleEsc = (e) => {
        if (e.key === 'Escape' && this.selectedWorkerId === 'behaviour-analytics') {
          window.removeEventListener('keydown', handleEsc);
          this.navigateWalkToTools();
        }
      };
      window.addEventListener('keydown', handleEsc);

      const frame = document.getElementById('behaviour-analytics-iframe');
      if (frame) {
        frame.addEventListener('load', () => {
          try {
            frame.contentWindow?.addEventListener('keydown', (e) => {
              if (e.key === 'Escape') {
                this.navigateWalkToTools();
              }
            });
          } catch (_) {}
        });
      }
      return;
    }

    // Worker #6 Quality Control: Full screen exact replica of Quality Control Workspace
    if (worker.id === 'quality-control') {
      this.root.innerHTML = `
        <div class="qc-fullscreen-container" id="qc-fullscreen-container" style="position: fixed; inset: 0; width: 100vw; height: 100vh; background: #0A0D14; z-index: 10000; overflow: hidden; margin: 0; padding: 0;">
          <iframe id="qc-iframe" src="/quality_control/index.html" style="position: absolute; top: 0; left: 0; width: 100vw; height: 100vh; border: none; outline: none; margin: 0; padding: 0; display: block;" title="Quality Control"></iframe>
        </div>
      `;
      this._mountWorkerNavHUD(worker);
      const handleEsc = (e) => {
        if (e.key === 'Escape' && this.selectedWorkerId === 'quality-control') {
          window.removeEventListener('keydown', handleEsc);
          this.navigateWalkToTools();
        }
      };
      window.addEventListener('keydown', handleEsc);

      const frame = document.getElementById('qc-iframe');
      if (frame) {
        frame.addEventListener('load', () => {
          try {
            frame.contentWindow?.addEventListener('keydown', (e) => {
              if (e.key === 'Escape') {
                this.navigateWalkToTools();
              }
            });
          } catch (_) {}
        });
      }
      return;
    }

    // Worker #7 Test Generation: Full screen exact replica of Test Generation Workstation
    if (worker.id === 'test-generation') {
      this.root.innerHTML = `
        <div class="test-generation-fullscreen-container" id="test-generation-fullscreen-container" style="position: fixed; inset: 0; width: 100vw; height: 100vh; background: #0A0D14; z-index: 10000; overflow: hidden; margin: 0; padding: 0;">
          <iframe id="test-generation-iframe" src="http://localhost:3008" style="position: absolute; top: 0; left: 0; width: 100vw; height: 100vh; border: none; outline: none; margin: 0; padding: 0; display: block;" title="Test Generation"></iframe>
        </div>
      `;
      this._mountWorkerNavHUD(worker);
      const handleEsc = (e) => {
        if (e.key === 'Escape' && this.selectedWorkerId === 'test-generation') {
          window.removeEventListener('keydown', handleEsc);
          this.navigateWalkToTools();
        }
      };
      window.addEventListener('keydown', handleEsc);

      const frame = document.getElementById('test-generation-iframe');
      if (frame) {
        frame.addEventListener('load', () => {
          try {
            frame.contentWindow?.addEventListener('keydown', (e) => {
              if (e.key === 'Escape') {
                this.navigateWalkToTools();
              }
            });
          } catch (_) {}
        });
      }
      return;
    }

    // Worker #8 Roadmap: Full screen exact replica of Roadmap
    if (worker.id === 'roadmap') {
      this.root.innerHTML = `
        <div class="roadmap-fullscreen-container" id="roadmap-fullscreen-container" style="position: fixed; inset: 0; width: 100vw; height: 100vh; background: #0A0D14; z-index: 10000; overflow: hidden; margin: 0; padding: 0;">
          <iframe id="roadmap-iframe" src="/roadmap/index.html" style="position: absolute; top: 0; left: 0; width: 100vw; height: 100vh; border: none; outline: none; margin: 0; padding: 0; display: block;" title="Roadmap"></iframe>
        </div>
      `;
      this._mountWorkerNavHUD(worker);
      const handleEsc = (e) => {
        if (e.key === 'Escape' && this.selectedWorkerId === 'roadmap') {
          window.removeEventListener('keydown', handleEsc);
          this.navigateWalkToTools();
        }
      };
      window.addEventListener('keydown', handleEsc);

      const frame = document.getElementById('roadmap-iframe');
      if (frame) {
        frame.addEventListener('load', () => {
          try {
            frame.contentWindow?.addEventListener('keydown', (e) => {
              if (e.key === 'Escape') {
                this.navigateWalkToTools();
              }
            });
          } catch (_) {}
        });
      }
      return;
    }

    // Worker #9 Deployment and DORA: Full screen exact replica of Deployment and DORA
    if (worker.id === 'deployment-dora') {
      this.root.innerHTML = `
        <div class="deployment-dora-fullscreen-container" id="deployment-dora-fullscreen-container" style="position: fixed; inset: 0; width: 100vw; height: 100vh; background: #0A0D14; z-index: 10000; overflow: hidden; margin: 0; padding: 0;">
          <iframe id="deployment-dora-iframe" src="/deployment_and_dora/index.html" style="position: absolute; top: 0; left: 0; width: 100vw; height: 100vh; border: none; outline: none; margin: 0; padding: 0; display: block;" title="Deployment and DORA"></iframe>
        </div>
      `;
      this._mountWorkerNavHUD(worker);
      const handleEsc = (e) => {
        if (e.key === 'Escape' && this.selectedWorkerId === 'deployment-dora') {
          window.removeEventListener('keydown', handleEsc);
          this.navigateWalkToTools();
        }
      };
      window.addEventListener('keydown', handleEsc);

      const frame = document.getElementById('deployment-dora-iframe');
      if (frame) {
        frame.addEventListener('load', () => {
          try {
            frame.contentWindow?.addEventListener('keydown', (e) => {
              if (e.key === 'Escape') {
                this.navigateWalkToTools();
              }
            });
          } catch (_) {}
        });
      }
      return;
    }

    // Worker #10 Customer Simulation: Full screen exact replica of Social_AI Customer Simulation
    if (worker.id === 'ai-insights' || worker.id === 'customer-simulation') {
      this.root.innerHTML = `
        <div class="customer-simulation-fullscreen-container" id="customer-simulation-fullscreen-container" style="position: fixed; inset: 0; width: 100vw; height: 100vh; background: #090D16; z-index: 10000; overflow: hidden; margin: 0; padding: 0;">
          <iframe id="customer-simulation-iframe" src="http://localhost:3006" style="position: absolute; top: 0; left: 0; width: 100vw; height: 100vh; border: none; outline: none; margin: 0; padding: 0; display: block;" title="Customer Simulation"></iframe>
        </div>
      `;
      this._mountWorkerNavHUD(worker);
      const handleEsc = (e) => {
        if (e.key === 'Escape' && (this.selectedWorkerId === 'ai-insights' || this.selectedWorkerId === 'customer-simulation')) {
          window.removeEventListener('keydown', handleEsc);
          this.navigateWalkToTools();
        }
      };
      window.addEventListener('keydown', handleEsc);

      const frame = document.getElementById('customer-simulation-iframe');
      if (frame) {
        frame.addEventListener('load', () => {
          try {
            frame.contentWindow?.addEventListener('keydown', (e) => {
              if (e.key === 'Escape') {
                this.navigateWalkToTools();
              }
            });
          } catch (_) {}
        });
      }
      return;
    }


    // All other workers: Full-width dedicated station with connected tools and context
    const assignedTools = worker.assignedTools
      .map(tid => this.tools.find(t => t.id === tid))
      .filter(Boolean);
    const assignedFiles = worker.assignedFiles
      .map(fid => this.files.find(f => f.id === fid))
      .filter(Boolean);

    this.root.innerHTML = `
      <div class="terminal-shell">
        ${this._renderUniversalHeader('worker')}
        <div class="terminal-body-scroll full-width-scroll empty-worker-layout">
          
          <!-- Employee Details, Connected Tools & Context Bar -->
          <div class="worker-meta-bar">
            <div class="wm-left">
              <span class="wm-section-badge">${worker.shortSection}</span>
              <h1 class="wm-role">Worker #${worker.index} — ${worker.role}</h1>
              <span class="wm-worker-name">${worker.name}</span>
            </div>

            <div class="wm-right">
              <div class="wm-group">
                <span class="wm-label">Tools Connected:</span>
                <div class="wm-chips">
                  ${assignedTools.length > 0 ? assignedTools.map(t => {
                    const conn = this.connectionState[t.id]?.connected;
                    return `<span class="wm-chip ${conn ? 'connected' : ''}">${t.name}</span>`;
                  }).join('') : '<span class="wm-chip empty">None</span>'}
                </div>
              </div>

              <div class="wm-group">
                <span class="wm-label">Context:</span>
                <div class="wm-chips">
                  ${assignedFiles.length > 0 ? assignedFiles.map(f => {
                    const up = this.uploadState[f.id]?.uploaded;
                    return `<span class="wm-chip ${up ? 'connected' : ''}">${f.name}</span>`;
                  }).join('') : '<span class="wm-chip empty">None</span>'}
                </div>
              </div>
            </div>
          </div>

          <!-- THE EMPLOYEE SCREEN: FULL WIDTH DISPLAY CANVAS -->
          <div class="pure-empty-screen"></div>

        </div>
      </div>
    `;

    this._mountWorkerNavHUD(worker);
    this._bindUniversalEvents();
  }

  _bindWorkerScreenEvents(workerId) {
    const btn = document.getElementById('btn-toggle-assignment');
    const select = document.getElementById('worker-task-select');

    btn?.addEventListener('click', () => {
      const current = this.workerAssignments[workerId];
      current.assigned = !current.assigned;
      if (select) current.activeTask = select.value;

      audio.playKeyClick();
      if (current.assigned) {
        audio.playConnectSuccess();
        confetti({ particleCount: 30, spread: 45, origin: { y: 0.6 } });
      }

      this.showWorkerPhase(workerId);
    });

    if (select) {
      select.onchange = () => {
        this.workerAssignments[workerId].activeTask = select.value;
      };
    }
  }

  // ── PHASE 4: KEEL Pipeline & Synthesis Dashboard ───────────────────
  showKeelDashboard() {
    this.currentPhase = 'keel-dashboard';
    if (!this.root) return;
    this.show();

    const connected = this.getConnectedCount();
    const uploaded = this.getUploadedCount();

    this.root.innerHTML = `
      <div class="terminal-shell">
        ${this._renderUniversalHeader('keel')}
        <div class="terminal-body-scroll">
          <section class="command-hero">
            <div class="hero-content">
              <div class="hero-badge">KEEL Platform Engine</div>
              <h1 class="hero-title">Unified Product Intelligence Graph</h1>
              <p class="hero-subtitle">Dual ingestion from 8 live connectors and 16 product artifacts mapped to 10 specialized workers.</p>
            </div>
          </section>

          <!-- Interactive 10-Worker Architecture Grid -->
          <div class="keel-graph-view">
            <h2 class="section-title">10 Specialized Squad Workstations</h2>
            <div class="worker-roster-grid">
              ${this.workers.map(w => {
                const assign = this.workerAssignments[w.id];
                return `
                  <div class="roster-card" data-worker-jump="${w.id}">
                    <div class="roster-top">
                      <span class="roster-num">#${w.index}</span>
                      <span class="roster-status-badge ${assign.assigned ? 'active' : 'standby'}">
                        ${assign.assigned ? 'Task Active' : 'Screen Blank'}
                      </span>
                    </div>
                    <h3 class="roster-role">${w.role}</h3>
                    <span class="roster-section">${w.section}</span>
                    <p class="roster-desc">${w.summary}</p>
                    <button class="roster-jump-btn">Jump to Workstation →</button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    this._bindUniversalEvents();
    this.root?.querySelectorAll('div[data-worker-jump]').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.dataset.workerJump;
        this.selectedWorkerId = id;
        this.onPhaseChange('worker', id);
      });
    });
  }
}
