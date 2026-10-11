import { appState } from '../state.js';
import { showToast } from '../components/toast.js';

export function renderInsightsView(container) {
  const categories = [
    { id: "overview", name: "Overview", badge: null, active: true },
    { id: "critical", name: "Critical Issues", badge: "4", active: false },
    { id: "growth", name: "Growth Opportunities", badge: "8", active: false },
    { id: "feedback", name: "User Feedback", badge: "112", active: false },
    { id: "features", name: "Feature Requests", badge: "64", active: false },
    { id: "summary", name: "AI Summary", badge: null, active: false }
  ];

  const html = `
    <!-- Screen 9: Product Insights Header -->
    <div class="view-header">
      <div class="view-titles">
        <h1 class="view-title">Product Insights</h1>
        <p class="view-subtitle">AI-powered insights from your product data.</p>
      </div>

      <div class="view-controls">
        <select class="select-control" id="insights-range-select">
          <option value="Last 30 days" selected>Last 30 days</option>
          <option value="Last 7 days">Last 7 days</option>
          <option value="Last 90 days">Last 90 days</option>
        </select>
        <button class="btn btn-secondary" id="btn-export-insights">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Export
        </button>
      </div>
    </div>

    <!-- 2 Column Layout matching Screen 9 -->
    <div class="insights-layout">
      <!-- Left Sidebar Menu -->
      <div class="dash-card" style="padding: 0.65rem;">
        <div class="sidebar-nav-list" id="insights-category-list">
          ${categories.map(c => `
            <div class="sidebar-nav-item ${c.active ? 'active' : ''}" data-cat="${c.id}">
              <span>${c.name}</span>
              ${c.badge ? `<span class="sidebar-badge">${c.badge}</span>` : ''}
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Right Main Content Area -->
      <div style="display:flex; flex-direction:column; gap:0.75rem;">
        <!-- Top: Key Insights -->
        <div class="dash-card">
          <div class="dash-card-header">
            <span class="dash-card-title">Key Insights</span>
            <button class="dash-card-link" id="view-all-insights-btn" style="background:none; border:none; color:#60a5fa; font-size:0.72rem; cursor:pointer;">View all &gt;</button>
          </div>

          <!-- 3 Cards matching Screen 9 -->
          <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:0.75rem;">
            <!-- Card 1 -->
            <div style="background:rgba(16,185,129,0.06); border:1px solid rgba(16,185,129,0.22); border-radius:8px; padding:0.85rem; display:flex; flex-direction:column; gap:0.4rem;">
              <div style="display:flex; align-items:center; gap:0.5rem;">
                <div style="width:26px; height:26px; border-radius:6px; background:rgba(16,185,129,0.18); color:#10b981; display:flex; align-items:center; justify-content:center;">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <div style="font-size:0.76rem; font-weight:700; color:#fff; line-height:1.25;">
                  Sign up conversion increased by 12%
                </div>
              </div>
              <p style="font-size:0.7rem; color:#94a3b8; line-height:1.4;">
                More users are completing sign up flow this month.
              </p>
            </div>

            <!-- Card 2 -->
            <div style="background:rgba(239,68,68,0.06); border:1px solid rgba(239,68,68,0.22); border-radius:8px; padding:0.85rem; display:flex; flex-direction:column; gap:0.4rem;">
              <div style="display:flex; align-items:center; gap:0.5rem;">
                <div style="width:26px; height:26px; border-radius:6px; background:rgba(239,68,68,0.18); color:#ef4444; display:flex; align-items:center; justify-content:center;">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                </div>
                <div style="font-size:0.76rem; font-weight:700; color:#fff; line-height:1.25;">
                  Drop-off at profile step
                </div>
              </div>
              <p style="font-size:0.7rem; color:#94a3b8; line-height:1.4;">
                38% of users drop off during profile completion.
              </p>
            </div>

            <!-- Card 3 -->
            <div style="background:rgba(59,130,246,0.06); border:1px solid rgba(59,130,246,0.22); border-radius:8px; padding:0.85rem; display:flex; flex-direction:column; gap:0.4rem;">
              <div style="display:flex; align-items:center; gap:0.5rem;">
                <div style="width:26px; height:26px; border-radius:6px; background:rgba(59,130,246,0.18); color:#3b82f6; display:flex; align-items:center; justify-content:center;">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
                </div>
                <div style="font-size:0.76rem; font-weight:700; color:#fff; line-height:1.25;">
                  Mobile users are 2.3x more active
                </div>
              </div>
              <p style="font-size:0.7rem; color:#94a3b8; line-height:1.4;">
                Mobile users show higher engagement across features.
              </p>
            </div>
          </div>
        </div>

        <!-- Bottom Row: Trending Feedback & AI Summary -->
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
          <!-- Trending Feedback -->
          <div class="dash-card">
            <div class="dash-card-header">
              <span class="dash-card-title">Trending Feedback</span>
            </div>

            <div style="display:flex; flex-wrap:wrap; gap:0.45rem; padding-top:0.25rem;">
              <span style="background:rgba(59,130,246,0.12); border:1px solid rgba(59,130,246,0.25); border-radius:6px; padding:4px 9px; font-size:0.72rem; color:#93c5fd;">UI/UX <strong style="color:#fff;">124</strong></span>
              <span style="background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.25); border-radius:6px; padding:4px 9px; font-size:0.72rem; color:#6ee7b7;">Performance <strong style="color:#fff;">96</strong></span>
              <span style="background:rgba(139,92,246,0.12); border:1px solid rgba(139,92,246,0.25); border-radius:6px; padding:4px 9px; font-size:0.72rem; color:#c4b5fd;">Feature Request <strong style="color:#fff;">82</strong></span>
              <span style="background:rgba(245,158,11,0.12); border:1px solid rgba(245,158,11,0.25); border-radius:6px; padding:4px 9px; font-size:0.72rem; color:#fde68a;">Integrations <strong style="color:#fff;">64</strong></span>
              <span style="background:rgba(236,72,153,0.12); border:1px solid rgba(236,72,153,0.25); border-radius:6px; padding:4px 9px; font-size:0.72rem; color:#fbcfe8;">Mobile App <strong style="color:#fff;">58</strong></span>
              <span style="background:rgba(148,163,184,0.12); border:1px solid rgba(148,163,184,0.25); border-radius:6px; padding:4px 9px; font-size:0.72rem; color:#cbd5e1;">Pricing <strong style="color:#fff;">42</strong></span>
            </div>
          </div>

          <!-- AI Summary -->
          <div class="dash-card" style="display:flex; flex-direction:column; justify-content:space-between;">
            <div>
              <div class="dash-card-header">
                <span class="dash-card-title">AI Summary</span>
              </div>
              <p style="font-size:0.75rem; color:#cbd5e1; line-height:1.55; margin-bottom:0.75rem;">
                User engagement is up 12% this month, driven by improved onboarding and increased mobile usage. Focus on resolving drop-off at the profile step and addressing performance issues.
              </p>
            </div>

            <div style="display:flex; justify-content:flex-end;">
              <button class="btn btn-primary" id="btn-generate-report" style="padding:0 14px;">
                Generate Report
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  container.innerHTML = html;

  container.querySelector('#btn-generate-report')?.addEventListener('click', () => {
    showToast('AI Synthesis Report compiled and downloaded (PDF/Markdown)', 'success');
  });

  container.querySelectorAll('.sidebar-nav-item').forEach(item => {
    item.addEventListener('click', () => {
      container.querySelectorAll('.sidebar-nav-item').forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      const cat = item.getAttribute('data-cat');
      showToast(`Viewing insights: ${item.querySelector('span').textContent}`, 'info');
    });
  });

  container.querySelector('#btn-export-insights')?.addEventListener('click', () => {
    showToast('Exporting Product Insights dataset...', 'success');
  });
}
