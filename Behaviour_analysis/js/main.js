import { appState } from './state.js';
import { openSearchModal } from './components/modal.js';
import { showToast } from './components/toast.js';

import { renderOverviewView } from './views/overviewView.js';
import { renderEventAnalysisView } from './views/eventAnalysisView.js';
import { renderUsersView } from './views/usersView.js';
import { renderFeatureUsageView } from './views/featureUsageView.js';
import { renderFunnelsView } from './views/funnelsView.js';
import { renderCohortView } from './views/cohortView.js';
import { renderSessionReplayView } from './views/sessionReplayView.js';
import { renderSegmentsView } from './views/segmentsView.js';
import { renderInsightsView } from './views/insightsView.js';

// 9 Tabs strictly matching all 9 screens in the reference image
const TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'events', label: 'Events' },
  { id: 'users', label: 'Users' },
  { id: 'features', label: 'Features' },
  { id: 'funnels', label: 'Funnels' },
  { id: 'cohorts', label: 'Cohorts' },
  { id: 'replay', label: 'Replay' },
  { id: 'segments', label: 'Segments' },
  { id: 'insights', label: 'Insights' }
];

function initTopHeader() {
  const navMount = document.getElementById('top-nav-bar');
  if (!navMount) return;

  navMount.innerHTML = `
    <!-- Left: Back Arrow + Brand Title -->
    <div class="header-left">
      <button class="nav-back-arrow" id="nav-back-arrow" title="Back">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"></polyline></svg>
      </button>
      <span class="app-brand-title">KEEL</span>
    </div>

    <!-- Center: 9 Navigation Tabs -->
    <nav class="app-nav-tabs-wrapper" id="app-nav-tabs-wrapper">
      ${TABS.map(tab => `
        <button class="app-tab-btn ${appState.activeTab === tab.id ? 'active' : ''}" data-tab="${tab.id}">
          ${tab.label}
        </button>
      `).join('')}
    </nav>

    <!-- Right: Search Input, Bell Icon, User Avatar -->
    <div class="header-right">
      <div class="header-search-pill" id="global-search-btn" title="Quick Search (⌘ K)">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.5"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
        <input type="text" placeholder="Search..." readonly />
      </div>

      <button class="header-icon-btn" id="header-bell-btn" title="Notifications">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
        <span class="bell-badge-dot"></span>
      </button>

      <div class="header-user-avatar" id="header-avatar-btn" title="Sayed • Online">
        <span>S</span>
      </div>
    </div>
  `;

  // Hook tab switching
  navMount.querySelectorAll('.app-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.getAttribute('data-tab');
      appState.switchTab(tabId);
    });
  });

  // Search click
  navMount.querySelector('#global-search-btn')?.addEventListener('click', () => {
    openSearchModal();
  });

  // Notifications click
  navMount.querySelector('#header-bell-btn')?.addEventListener('click', () => {
    showToast('3 new alerts: Spike in Onboarding drop-off detected', 'warning');
  });

  // Back button
  navMount.querySelector('#nav-back-arrow')?.addEventListener('click', () => {
    showToast('Navigating back to main workspace', 'info');
  });

  // Global Keyboard Shortcut: ⌘ K or Ctrl K
  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearchModal();
    }
  });
}

function renderActiveView() {
  const container = document.getElementById('view-content-root');
  if (!container) return;

  // Update tabs active state
  document.querySelectorAll('.app-tab-btn').forEach(btn => {
    const tabId = btn.getAttribute('data-tab');
    if (tabId === appState.activeTab) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Render view
  switch (appState.activeTab) {
    case 'dashboard':
    case 'overview':
      renderOverviewView(container);
      break;
    case 'events':
      renderEventAnalysisView(container);
      break;
    case 'users':
      renderUsersView(container);
      break;
    case 'features':
      renderFeatureUsageView(container);
      break;
    case 'funnels':
      renderFunnelsView(container);
      break;
    case 'cohorts':
      renderCohortView(container);
      break;
    case 'replay':
      renderSessionReplayView(container);
      break;
    case 'segments':
      renderSegmentsView(container);
      break;
    case 'insights':
      renderInsightsView(container);
      break;
    default:
      renderOverviewView(container);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  // Ensure default active tab is dashboard
  if (appState.activeTab === 'overview') {
    appState.activeTab = 'dashboard';
  }

  initTopHeader();
  renderActiveView();

  // Re-render when state changes
  appState.subscribe(() => {
    renderActiveView();
  });
});
