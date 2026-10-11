/**
 * KEEL UX Analyst - 3. UX Findings View
 * Exact visual replication of Screen 3 in reference image.
 */

import { state, setSeverityFilter, setCategoryFilter } from '../state.js';
import { getSparklineSvg } from '../components/charts.js';
import { openIssueModal, openFileInspectorModal } from '../components/modal.js';

export function renderFindings(container) {
  const f = state.findings;

  // Filter items
  const filtered = f.items.filter(item => {
    if (f.activeCategory !== 'All' && item.category !== f.activeCategory) return false;
    if (state.severityFilter !== 'All' && item.severity.toLowerCase() !== state.severityFilter.toLowerCase()) return false;
    if (state.searchQuery && !item.title.toLowerCase().includes(state.searchQuery.toLowerCase())) return false;
    return true;
  });

  container.innerHTML = `
    <!-- Top Header Strip -->
    <div class="view-header-row">
      <div class="view-header-titles">
        <h1 class="view-title">UX Findings</h1>
        <p class="view-subtitle">AI-powered analysis of user feedback to uncover key insights.</p>
      </div>

      <div class="view-header-controls">
        <div class="select-pill-wrapper">
          <select class="custom-select-pill" id="findingsCategorySelect">
            <option value="All">All Categories</option>
            <option value="Navigation">Navigation</option>
            <option value="Onboarding">Onboarding</option>
            <option value="Visual Design">Visual Design</option>
            <option value="Content">Content</option>
            <option value="Performance">Performance</option>
            <option value="Accessibility">Accessibility</option>
          </select>
        </div>

        <div class="select-pill-wrapper">
          <select class="custom-select-pill" id="findingsSeveritySelect">
            <option value="All" ${state.severityFilter === 'All' ? 'selected' : ''}>All Severity</option>
            <option value="High" ${state.severityFilter === 'High' ? 'selected' : ''}>High</option>
            <option value="Medium" ${state.severityFilter === 'Medium' ? 'selected' : ''}>Medium</option>
            <option value="Low" ${state.severityFilter === 'Low' ? 'selected' : ''}>Low</option>
          </select>
        </div>

        <div class="select-pill-wrapper">
          <select class="custom-select-pill">
            <option>All Users</option>
            <option>Active Users</option>
            <option>New Users</option>
          </select>
        </div>

        <div class="select-pill-wrapper">
          <select class="custom-select-pill">
            <option>Last 30 days</option>
            <option>Last 6 months</option>
            <option>Last 1 year</option>
          </select>
        </div>

        <div style="position: relative; display: flex; align-items: center;">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2" style="position: absolute; left: 10px;">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
          </svg>
          <input type="text" class="header-filter-search" id="findingsSearchInput" placeholder="Search Findings..." value="${state.searchQuery}" />
        </div>
      </div>
    </div>

    <!-- Ingested Source File Context -->
    <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; margin-bottom: 14px; background: rgba(15, 23, 42, 0.6); border: 1px solid rgba(56, 189, 248, 0.25); border-radius: 8px;">
      <div style="display: flex; align-items: center; gap: 10px; font-size: 12px; color: #cbd5e1;">
        <span style="font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; background: rgba(56, 189, 248, 0.15); color: #38bdf8; text-transform: uppercase;">Active Audit File</span>
        <span style="font-weight: 600; color: #f1f5f9;">📄 ${state.figmaSource?.fileName || 'Payment Flow & Checkout System v4'}.fig</span>
        <span style="color: #64748b;">•</span>
        <span style="color: #94a3b8;">${filtered.length} live component findings mapped from this file</span>
      </div>
      <button class="btn btn-secondary btn-sm" id="btnInspectFindingsSource" style="font-size: 11px; padding: 4px 10px; background: rgba(56, 189, 248, 0.1); border: 1px solid rgba(56, 189, 248, 0.3); color: #38bdf8; cursor: pointer;">
        Inspect Scraped Components &rarr;
      </button>
    </div>

    <!-- Main Sidebar + Findings Table Layout -->
    <div class="findings-layout">
      <!-- Left Category Filter Pills List -->
      <div class="vertical-subnav">
        ${f.categories.map(cat => `
          <button class="vert-nav-item ${f.activeCategory === cat.id ? 'active' : ''}" data-cat="${cat.id}">
            <span>${cat.name}</span>
            <span class="vert-nav-badge">${cat.count}</span>
          </button>
        `).join('')}
      </div>

      <!-- Right Findings Table Panel -->
      <div class="dashboard-panel">
        <table class="clean-data-table">
          <thead>
            <tr>
              <th>Finding</th>
              <th>Category</th>
              <th>Severity</th>
              <th>Users</th>
              <th>Trend</th>
              <th width="40" class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map(item => `
              <tr style="cursor: pointer;" class="finding-row-click" data-id="${item.id}">
                <td>
                  <span class="table-issue-name">${item.title}</span>
                  <div style="display: flex; align-items: center; gap: 8px; margin-top: 4px; font-size: 10.5px;">
                    <span style="color: #38bdf8; background: rgba(56, 189, 248, 0.1); padding: 1px 6px; border-radius: 4px; border: 1px solid rgba(56, 189, 248, 0.2);">
                      📄 ${item.sourceFile || state.figmaSource?.fileName || 'Payment Flow'}.fig
                    </span>
                    ${item.component ? `<span style="color: #a78bfa; background: rgba(167, 139, 250, 0.1); padding: 1px 6px; border-radius: 4px; border: 1px solid rgba(167, 139, 250, 0.2);">Target: ${item.component}</span>` : ''}
                    ${item.frame ? `<span style="color: #64748b;">In: ${item.frame}</span>` : ''}
                  </div>
                </td>
                <td><span style="font-size: 11px; color: #94a3b8;">${item.category}</span></td>
                <td>
                  <span class="severity-pill ${item.severity.toLowerCase()}">${item.severity}</span>
                </td>
                <td><span style="font-size: 11.5px; color: #cbd5e1;">${item.users}</span></td>
                <td>${getSparklineSvg(item.trend, 64, 18)}</td>
                <td class="text-right">
                  <button style="background: none; border: none; color: #64748b; cursor: pointer; padding: 2px 6px;" title="View detail">•••</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <!-- Pagination Footer matching Reference -->
        <div class="pagination-footer">
          <button class="page-num-btn">&lt;</button>
          <button class="page-num-btn active">1</button>
          <button class="page-num-btn">2</button>
          <button class="page-num-btn">3</button>
          <button class="page-num-btn">4</button>
          <button class="page-num-btn">5</button>
          <button class="page-num-btn">&gt;</button>
          <span style="margin-left: 10px;">10 / page</span>
        </div>
      </div>
    </div>
  `;

  // Event handlers
  container.querySelectorAll('.vertical-subnav .vert-nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      f.activeCategory = btn.dataset.cat;
      renderFindings(container);
    });
  });

  container.querySelector('#findingsCategorySelect')?.addEventListener('change', (e) => {
    f.activeCategory = e.target.value;
    renderFindings(container);
  });

  container.querySelector('#findingsSeveritySelect')?.addEventListener('change', (e) => {
    setSeverityFilter(e.target.value);
  });

  container.querySelector('#findingsSearchInput')?.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderFindings(container);
  });

  container.querySelector('#btnInspectFindingsSource')?.addEventListener('click', () => {
    openFileInspectorModal(state.figmaSource);
  });

  container.querySelectorAll('.finding-row-click').forEach(row => {
    row.addEventListener('click', () => {
      const item = f.items.find(i => i.id === row.dataset.id);
      if (item) openIssueModal(item);
    });
  });
}
