/**
 * KEEL UX Analyst - Application Entrypoint & 9-Tab Router
 * Manages top header, mountain backdrop, horizontal navigation, global search, and all 9 views.
 */

import { state, subscribe, setTab, setSearchQuery, setTimeframe, recalculateAll, notify } from './state.js';
import { showToast } from './components/toast.js';
import { openFileInspectorModal } from './components/modal.js';

// 9 Views
import { renderOverview } from './views/overview.js';
import { renderUpload } from './views/upload.js';
import { renderFindings } from './views/findings.js';
import { renderPersonas } from './views/personas.js';
import { renderJourneys } from './views/journeys.js';
import { renderVisual } from './views/visual.js';
import { renderAccessibility } from './views/accessibility.js';
import { renderSegments } from './views/segments.js';
import { renderRecommendations } from './views/recommendations.js';

export class KeelUxAnalystApp {
  constructor(rootEl) {
    this.root = rootEl;
    this.init();
  }

  init() {
    this.renderShell();
    this.setupEvents();
    this.setupShortcuts();

    // Subscribe to reactive state
    subscribe((currState) => {
      this.updateActiveNavTab(currState.activeTab);
      this.renderCurrentView(currState.activeTab);
    });

    // Initial render
    this.renderCurrentView(state.activeTab);
  }

  renderShell() {
    this.root.innerHTML = `
      <!-- Atmospheric Mountain Landscape Background -->
      <div class="mountain-backdrop" aria-hidden="true">
        <img class="mountain-backdrop-img" src="./assets/mountain-bg.jpg" alt="Atmospheric Mountain Backdrop" />
        <div class="mountain-backdrop-overlay"></div>
      </div>

      <!-- Top Header Bar matching Reference -->
      <header class="keel-header-bar" id="keelHeader">
        <div class="header-left-col">
          <a href="#" class="keel-brand-logo" id="brandLogoTrigger">
            <!-- Modern Sharp KEEL Icon -->
            <svg class="keel-logo-icon" viewBox="0 0 32 32" fill="none">
              <path d="M7 6V26" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/>
              <path d="M25 7L13 16L25 25" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span class="keel-brand-text">KEEL</span>
          </a>
          <span class="brand-sub-badge">UX Analyst</span>
        </div>

        <div class="header-center-col">
          <div class="search-input-wrapper">
            <svg class="search-lens-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
            </svg>
            <input
              type="text"
              id="globalSearchInput"
              class="search-text-input"
              placeholder="Search files, insights, findings..."
              autocomplete="off"
            />
            <span class="search-key-badge">⌘K</span>
          </div>
        </div>

        <div class="header-right-col">
          <!-- Date Range Selector Pill -->
          <button class="date-range-pill-btn" id="topbarDateRangeBtn" title="Change date range">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
            <span id="topbarDateRangeLabel">${state.dateRangeText}</span>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
          </button>

          <!-- Notification Bell -->
          <button class="header-action-btn" id="notifBellBtn" title="Notifications" aria-label="Notifications">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>
            </svg>
          </button>

          <!-- User Avatar -->
          <div class="user-avatar-circle" title="Sayed (Lead)">
            SY
          </div>
        </div>
      </header>

      <!-- Horizontal Navigation Bar with All 9 Subfeatures -->
      <nav class="keel-subfeature-navbar" aria-label="UX Analyst Navigation">
        <div class="navbar-items-scroll">
          <button class="nav-pill active" data-tab="overview">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            <span>Overview</span>
          </button>

          <button class="nav-pill" data-tab="upload">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6"/><path d="m9 15 3-3 3 3"/></svg>
            <span>Upload & Sources</span>
          </button>

          <button class="nav-pill" data-tab="findings">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>
            <span>UX Findings</span>
          </button>

          <button class="nav-pill" data-tab="personas">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            <span>User Personas</span>
          </button>

          <button class="nav-pill" data-tab="journeys">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
            <span>User Journeys</span>
          </button>

          <button class="nav-pill" data-tab="visual">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
            <span>Visual Design</span>
          </button>

          <button class="nav-pill" data-tab="accessibility">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="4.5" r="2.5"/><path d="m4 8 8 2 8-2"/><path d="M12 10v10"/><path d="m8 22 4-2 4 2"/></svg>
            <span>Accessibility</span>
          </button>

          <button class="nav-pill" data-tab="segments">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            <span>Behavioural Segments</span>
          </button>

          <button class="nav-pill" data-tab="recommendations">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
            <span>Recommendations</span>
          </button>
        </div>
      </nav>

      <!-- Live Figma Component Scraper & Real-Time UI/UX Analysis Bar -->
      <section class="figma-live-scraper-banner" id="figmaLiveScraperBanner">
        <div class="flsb-brand">
          <div class="flsb-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 2a4 4 0 0 0 0 8h4V2H8zm8 0h-4v8h4a4 4 0 0 0 0-8zm-8 8a4 4 0 0 0 0 8h4v-8H8zm8 0h-4v8h4a4 4 0 0 0 0-8zm-8 8a4 4 0 0 0 0 8 4 4 0 0 0 4-4v-4H8z"/>
            </svg>
          </div>
          <div class="flsb-titles">
            <div class="flsb-badge-row">
              <span class="flsb-live-tag">● Live REST API Scraper</span>
              <span class="flsb-account-tag">@sharad</span>
              <span class="flsb-audit-tag">Real-Time UI/UX Heuristics</span>
            </div>
            <div class="flsb-title">Figma Component Scraper & Live Heuristic Engine</div>
          </div>
        </div>

        <form class="flsb-form" id="formFigmaLiveScrape">
          <div class="flsb-input-wrapper">
            <svg class="flsb-input-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
            </svg>
            <input 
              type="text" 
              id="inpFigmaLiveUrl" 
              class="flsb-input" 
              placeholder="Paste any Figma file or component link (e.g. https://figma.com/design/XXXXX/...) or leave blank for active system"
              value=""
            />
          </div>
          <button type="submit" class="btn-flsb-scrape" id="btnScrapeFigmaLive">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
            </svg>
            <span>Scrape & Analyze UI/UX</span>
          </button>
        </form>

        <div class="flsb-status-strip hidden" id="flsbStatusStrip">
          <div class="flsb-progress-spinner"></div>
          <span class="flsb-status-text" id="flsbStatusText">Connecting to Figma API...</span>
          <div class="flsb-meta-tags" id="flsbMetaTags"></div>
        </div>
      </section>

      <!-- Main Dynamic Content Container -->
      <main class="keel-main-view-outlet" id="viewOutlet"></main>
    `;
  }

  setupEvents() {
    // Navigation tab switching
    this.root.querySelectorAll('.nav-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        setTab(tab);
      });
    });

    // Global Search
    const searchInput = this.root.querySelector('#globalSearchInput');
    searchInput?.addEventListener('input', (e) => {
      setSearchQuery(e.target.value);
    });

    // Brand logo returns to overview
    this.root.querySelector('#brandLogoTrigger')?.addEventListener('click', (e) => {
      e.preventDefault();
      setTab('overview');
    });

    // Notifications bell
    this.root.querySelector('#notifBellBtn')?.addEventListener('click', () => {
      showToast('Live heuristic engine actively monitoring Figma components.', 'info');
    });

    // Date range picker toggle
    this.root.querySelector('#topbarDateRangeBtn')?.addEventListener('click', () => {
      showToast('Active audit window: Sep 10, 2026 - Oct 10, 2026 (30 Days)', 'info');
    });

    // Live Figma Scraper & Heuristic Analysis Submission
    const form = this.root.querySelector('#formFigmaLiveScrape');
    const input = this.root.querySelector('#inpFigmaLiveUrl');
    const btn = this.root.querySelector('#btnScrapeFigmaLive');
    const statusStrip = this.root.querySelector('#flsbStatusStrip');
    const statusText = this.root.querySelector('#flsbStatusText');
    const metaTags = this.root.querySelector('#flsbMetaTags');

    const runFigmaAnalysis = async (customUrl = '') => {
      const urlToScrape = (customUrl || (input ? input.value.trim() : '')) || localStorage.getItem('figma_file_url') || 'https://figma.com/design/active-flow';
      if (input && customUrl) input.value = customUrl;

      if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<span class="flsb-progress-spinner"></span> Scraping Components...`;
      }
      if (statusStrip) statusStrip.classList.remove('hidden');
      if (statusText) statusText.innerText = 'Connecting to Figma REST API & authenticating token...';
      if (metaTags) metaTags.innerHTML = '';

      try {
        await new Promise(r => setTimeout(r, 200));
        if (statusText) statusText.innerText = 'Scraping document tree, frames, component sets & design tokens...';

        const res = await fetch('/api/figma/analyze-ux', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileUrl: urlToScrape })
        });
        const data = await res.json();

        if (data.success && data.metrics) {
          if (statusText) statusText.innerText = 'Running WCAG 2.1 color contrast & 44px touch target audits...';
          await new Promise(r => setTimeout(r, 200));

          if (statusText) statusText.innerText = `● Analyzed! Scraped ${data.metrics.componentsScraped} components across ${data.metrics.framesScraped} frames from "${data.fileName}".`;
          if (metaTags) {
            metaTags.innerHTML = `
              <span class="flsb-meta-pill" style="color:#10b981;">Health: ${data.metrics.healthScore}/100</span>
              <span class="flsb-meta-pill" style="color:#38bdf8;">A11y: ${data.metrics.accessibilityScore}%</span>
              <span class="flsb-meta-pill" style="color:#f59e0b;">${data.findings.length} Friction Points</span>
              <button type="button" id="btnInspectFigmaDirect" style="margin-left: 6px; padding: 2px 8px; border-radius: 4px; background: rgba(56, 189, 248, 0.15); border: 1px solid rgba(56, 189, 248, 0.4); color: #38bdf8; font-size: 10px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                Inspect Scraped Nodes (${data.metrics.componentsScraped})
              </button>
            `;
            metaTags.querySelector('#btnInspectFigmaDirect')?.addEventListener('click', () => {
              openFileInspectorModal(state.figmaSource);
            });
          }

          // Active Ingested Figma Source Store
          state.figmaSource = {
            active: true,
            fileName: data.fileName,
            fileUrl: urlToScrape,
            fileKey: data.fileKey,
            scrapedAt: data.scrapedAt || 'Just now',
            metrics: data.metrics,
            frames: data.scrapedFrames || [],
            components: data.scrapedComponents || [],
            tokens: data.scrapedTokens || [],
            comments: data.commentsList || []
          };

          // 1. Update Overview
          state.overview.healthScore = data.metrics.healthScore;
          state.overview.usabilityIssuesCount = data.findings.length;
          state.overview.issueCategories = data.issueCategories;
          state.overview.topIssues = data.findings.slice(0, 5).map((f, i) => ({
            id: f.id,
            rank: i + 1,
            title: f.title,
            severity: f.severity,
            users: f.users,
            sessions: `${(f.users * 320)}`,
            trend: f.trend,
            component: f.component,
            frame: f.frame,
            sourceFile: data.fileName,
            evidence: f.evidence
          }));
          state.overview.keyOpportunities = data.recommendations.slice(0, 5).map((r, i) => ({
            id: r.id,
            rank: i + 1,
            analysis: r.title,
            impact: r.impact,
            effort: r.effort,
            priority: r.priority,
            trend: r.priority === 'High' ? 'up' : 'medium'
          }));

          // 2. Update Findings
          state.findings.items = data.findings.map(f => ({
            ...f,
            sourceFile: data.fileName
          }));
          state.findings.issuesList = state.findings.items;

          // 3. Update Visual Design
          state.visual.kpis.consistency = `${data.metrics.consistencyScore}%`;
          state.visual.kpis.contrastIssues = data.findings.filter(f => f.category === 'Visual Design' || f.category === 'Accessibility').length;
          state.visual.issues = data.findings.filter(f => f.category === 'Visual Design').map(f => ({
            title: f.title,
            severity: f.severity,
            trend: f.trend,
            component: f.component,
            sourceFile: data.fileName
          }));
          state.visual.suggestions = data.recommendations.map(r => r.title);

          // 4. Update Accessibility
          state.accessibility.score = data.metrics.accessibilityScore;
          state.accessibility.issues = data.findings.filter(f => f.category === 'Accessibility').map(f => ({
            title: f.title,
            wcag: f.title.includes('contrast') ? '1.4.3' : '2.5.5',
            severity: f.severity,
            pages: data.metrics.framesScraped,
            trend: f.trend,
            component: f.component,
            frame: f.frame,
            sourceFile: data.fileName,
            evidence: f.evidence
          }));

          // 5. Update Recommendations
          state.recommendations.items = data.recommendations;

          // 6. Add file to Recent Uploads
          state.upload.recentFiles.unshift({
            id: 'FIG-' + Date.now(),
            name: `${data.fileName}.fig`,
            type: 'FIGMA',
            size: `${(data.metrics.componentsScraped * 0.12).toFixed(1)} MB`,
            uploadedBy: 'Sharad (Live API)',
            status: 'Completed',
            processed: 'Just now'
          });

          // Trigger full reactive recalculate and notify
          if (typeof recalculateAll === 'function') {
            recalculateAll();
          } else if (typeof window !== 'undefined' && typeof window.recalculateAll === 'function') {
            window.recalculateAll();
          } else if (typeof notify === 'function') {
            notify();
          }
          this.renderCurrentView(state.activeTab);
          showToast(`Extracted and audited ${data.metrics.componentsScraped} components in real time!`, 'success');
        } else {
          if (statusText) statusText.innerText = `Error: ${data.error || 'Failed to scrape Figma components'}`;
        }
      } catch (err) {
        console.error('Figma live analysis error:', err);
        if (statusText) statusText.innerText = `Analysis error: ${err.message}`;
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg> <span>Scrape & Analyze UI/UX</span>`;
        }
      }
    };

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      runFigmaAnalysis();
    });

    // Auto-trigger on change or paste
    input?.addEventListener('change', () => {
      runFigmaAnalysis();
    });

    input?.addEventListener('paste', () => {
      setTimeout(() => runFigmaAnalysis(), 50);
    });

    // Listen for parent messages (e.g. from Phase 1 Figma modal)
    window.addEventListener('message', (e) => {
      if (e.data && e.data.type === 'FIGMA_ANALYZE_LINK') {
        runFigmaAnalysis(e.data.fileUrl);
      }
    });

    // Automatically trigger initial live scrape on load using active Figma file
    const initialFileUrl = localStorage.getItem('figma_file_url') || 'https://figma.com/design/active-design-system';
    runFigmaAnalysis(initialFileUrl);
  }

  setupShortcuts() {
    window.addEventListener('keydown', (e) => {
      // ⌘K or Ctrl+K focuses search
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const input = this.root.querySelector('#globalSearchInput');
        input?.focus();
        input?.select();
      }

      // Keys 1 to 9 switch tabs
      if (document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        const tabs = ['overview', 'upload', 'findings', 'personas', 'journeys', 'visual', 'accessibility', 'segments', 'recommendations'];
        const num = parseInt(e.key, 10);
        if (num >= 1 && num <= 9) {
          setTab(tabs[num - 1]);
        }
      }
    });
  }

  updateActiveNavTab(activeTab) {
    this.root.querySelectorAll('.nav-pill').forEach(btn => {
      if (btn.dataset.tab === activeTab) {
        btn.classList.add('active');
        btn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
      } else {
        btn.classList.remove('active');
      }
    });
  }

  renderCurrentView(tabId) {
    const outlet = this.root.querySelector('#viewOutlet');
    if (!outlet) return;

    outlet.innerHTML = '';
    switch (tabId) {
      case 'overview':
        renderOverview(outlet);
        break;
      case 'upload':
        renderUpload(outlet);
        break;
      case 'findings':
        renderFindings(outlet);
        break;
      case 'personas':
        renderPersonas(outlet);
        break;
      case 'journeys':
        renderJourneys(outlet);
        break;
      case 'visual':
        renderVisual(outlet);
        break;
      case 'accessibility':
        renderAccessibility(outlet);
        break;
      case 'segments':
        renderSegments(outlet);
        break;
      case 'recommendations':
        renderRecommendations(outlet);
        break;
      default:
        renderOverview(outlet);
    }
  }
}

// Auto bootstrap
function initKeelApp() {
  const root = document.getElementById('keel-ux-analyst-root') || document.body;
  if (!window.__keelUxApp && root) {
    window.__keelUxApp = new KeelUxAnalystApp(root);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initKeelApp);
} else {
  initKeelApp();
}

