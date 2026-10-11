import { appState } from '../state.js';
import { renderSankeyFlow } from '../components/sankeyFlow.js';
import { openFilterModal } from '../components/modal.js';

export function renderUserFlowsView(container) {
  const data = appState.currentData;
  const flow = data.userFlowSankey;

  const html = `
    <!-- View Header -->
    <div class="view-header">
      <div class="view-titles">
        <div class="view-breadcrumb">
          <span>User Flows</span> &bull; <span>User Journey</span>
        </div>
        <h1 class="view-title">Visualize the user journey.</h1>
        <p class="view-subtitle">See how users navigate through your product and identify drop-off points.</p>
      </div>
      <div class="view-controls">
        <select class="select-control" id="flows-date-filter">
          <option value="Today" ${appState.filters.dateRange === 'Today' ? 'selected' : ''}>Today</option>
          <option value="Last 7 days" ${appState.filters.dateRange === 'Last 7 days' ? 'selected' : ''}>Last 7 days</option>
          <option value="Last 30 days" ${appState.filters.dateRange === 'Last 30 days' ? 'selected' : ''}>Last 30 days</option>
          <option value="Last 90 days" ${appState.filters.dateRange === 'Last 90 days' ? 'selected' : ''}>Last 90 days</option>
        </select>
        <button class="btn btn-secondary" id="flows-filter-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
          + Add Filter
        </button>
      </div>
    </div>

    <!-- Main Grid: Flow Diagram & Drop-off Insights -->
    <div class="grid-2">
      <!-- User Journey Flow Diagram -->
      <div class="card">
        <div class="card-header">
          <span class="card-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
            User Journey Flow
          </span>
        </div>
        <div id="flow-diagram-container"></div>
      </div>

      <!-- Drop-off Insights -->
      <div class="card">
        <div class="card-header">
          <span class="card-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            Drop-off Insights
          </span>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.875rem;">
          ${(flow.dropoffInsights || []).map((ins, idx) => `
            <div style="background: rgba(255,255,255,0.02); border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 0.875rem; display:flex; align-items:center; justify-content:space-between;">
              <div style="display:flex;align-items:center;gap:0.75rem;">
                <span style="width:22px;height:22px;border-radius:50%;background:rgba(239,68,68,0.15);color:#ef4444;font-size:0.72rem;display:flex;align-items:center;justify-content:center;font-weight:700;">${idx + 1}</span>
                <span style="font-weight:500;color:var(--text-main);font-size:0.8125rem;">${ins.label}</span>
              </div>
              <span class="badge badge-danger" style="font-family:var(--font-mono);font-weight:600;">${ins.dropoff}</span>
            </div>
          `).join('')}
        </div>
      </div>
    </div>

    <!-- Bottom Row: Flow Step Summary Cards -->
    <div style="display:grid;grid-template-columns:repeat(5, 1fr);gap:1rem;margin-top:1.25rem;">
      ${(flow.steps || []).map((st, i) => `
        <div class="card" style="padding:1rem;">
          <div style="font-size:0.72rem;color:var(--text-muted);font-weight:600;text-transform:uppercase;margin-bottom:0.25rem;">
            Step ${i + 1}
          </div>
          <div style="font-size:0.875rem;color:#fff;font-weight:600;margin-bottom:0.5rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
            ${st.name}
          </div>
          <div style="font-size:1.4rem;font-weight:700;color:var(--primary);letter-spacing:-0.02em;font-family:var(--font-mono);">
            ${st.count}
          </div>
        </div>
      `).join('')}
    </div>
  `;

  container.innerHTML = html;

  // Render Sankey SVG
  const flowContainer = container.querySelector('#flow-diagram-container');
  if (flowContainer) {
    renderSankeyFlow(flowContainer, flow);
  }

  // Event handlers
  container.querySelector('#flows-filter-btn')?.addEventListener('click', () => openFilterModal());
  container.querySelector('#flows-date-filter')?.addEventListener('change', (e) => {
    appState.setFilter('dateRange', e.target.value);
  });
}
