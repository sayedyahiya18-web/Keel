import { appState } from '../state.js';
import { showToast } from '../components/toast.js';

export function renderFunnelsView(container) {
  const steps = [
    { num: 1, name: "Landing Page", users: "12,482", pct: "100%", drop: "-", barH: 140, time: "0s" },
    { num: 2, name: "Sign Up", users: "7,620", pct: "62%", drop: "-38%", barH: 95, time: "2m 10s" },
    { num: 3, name: "Complete Profile", users: "6,840", pct: "55%", drop: "-10%", barH: 85, time: "7m 24s" },
    { num: 4, name: "Create Project", users: "4,210", pct: "34%", drop: "-26%", barH: 58, time: "2m 16s" },
    { num: 5, name: "Use Core Feature", users: "3,520", pct: "28%", drop: "-16%", barH: 48, time: "3m 05s" }
  ];

  const html = `
    <!-- Screen 5: Funnels Header -->
    <div class="view-header">
      <div class="view-titles">
        <h1 class="view-title">Funnels</h1>
        <p class="view-subtitle">Analyze conversion funnels and identify drop-offs.</p>
      </div>

      <div class="view-controls">
        <select class="select-control" id="funnel-name-select">
          <option value="Signup to Create Project" selected>Signup to Create Project</option>
          <option value="Onboarding to Payment">Onboarding to Payment</option>
          <option value="Trial to Paid">Trial to Paid</option>
        </select>
        <select class="select-control" id="funnel-range-select">
          <option value="Last 30 days" selected>Last 30 days</option>
          <option value="Last 7 days">Last 7 days</option>
          <option value="Last 90 days">Last 90 days</option>
        </select>
        <button class="btn btn-secondary" id="btn-edit-funnel">
          Edit Funnel
        </button>
        <button class="btn btn-secondary" id="btn-export-funnel">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Export
        </button>
      </div>
    </div>

    <!-- Stepped Funnel Visualization Card -->
    <div class="dash-card" style="margin-bottom: 0.85rem; padding: 1.25rem 1.25rem 1rem 1.25rem;">
      <div class="funnel-stepped-grid">
        ${steps.map(s => `
          <div class="funnel-step-col">
            <span class="funnel-col-header">${s.num}. ${s.name}</span>
            <span class="funnel-col-users">${s.users}</span>
            <span class="funnel-col-pct">${s.pct}</span>
            <div style="height: 140px; display: flex; align-items: flex-end;">
              <div class="funnel-pillar-bar" style="height: ${s.barH}px;">
                ${s.drop !== '-' ? `<span class="funnel-drop-badge">(${s.drop})</span>` : ''}
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Sub-tabs + Funnel Steps Table -->
    <div class="dash-card">
      <div style="display:flex; align-items:center; gap:0.5rem; margin-bottom: 0.75rem; border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom: 0.65rem;">
        <button class="btn btn-secondary" style="background:rgba(255,255,255,0.08); color:#fff; font-weight:600;">Table View</button>
        <button class="btn btn-secondary" style="border:none; background:transparent;">Stage Breakdown</button>
        <button class="btn btn-secondary" style="border:none; background:transparent;">Conversion Insights</button>
      </div>

      <div class="data-table-container">
        <table class="app-table">
          <thead>
            <tr>
              <th>Step</th>
              <th>Users</th>
              <th>Conversion Rate</th>
              <th>Drop-off</th>
              <th>Avg. Time</th>
              <th style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${steps.map(s => `
              <tr>
                <td style="font-weight:600; color:#fff;">${s.num}. ${s.name}</td>
                <td style="font-family:var(--font-mono);">${s.users}</td>
                <td style="font-family:var(--font-mono); color:#60a5fa;">${s.pct}</td>
                <td style="color:${s.drop === '-' ? '#94a3b8' : '#ef4444'}; font-weight:${s.drop === '-' ? '400' : '600'};">${s.drop}</td>
                <td style="font-family:var(--font-mono);">${s.time}</td>
                <td style="text-align:right;"><span class="card-actions-menu">•••</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.innerHTML = html;

  container.querySelector('#btn-edit-funnel')?.addEventListener('click', () => {
    showToast('Funnel builder opened for configuration', 'info');
  });

  container.querySelector('#btn-export-funnel')?.addEventListener('click', () => {
    showToast('Exporting Funnel drop-off report as CSV...', 'success');
  });
}
