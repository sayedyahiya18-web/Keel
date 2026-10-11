/**
 * KEEL UX Analyst - 9. Recommendations View
 * Exact visual replication of Screen 9 in reference image.
 */

import { state } from '../state.js';
import { showToast } from '../components/toast.js';

export function renderRecommendations(container) {
  const r = state.recommendations;

  container.innerHTML = `
    <!-- Top Header Strip -->
    <div class="view-header-row">
      <div class="view-header-titles">
        <h1 class="view-title">Recommendations</h1>
        <p class="view-subtitle">AI-powered recommendations to improve user experience.</p>
      </div>

      <div class="view-header-controls">
        <div class="select-pill-wrapper">
          <select class="custom-select-pill">
            <option>All Categories</option>
            <option>Onboarding</option>
            <option>Navigation</option>
            <option>Accessibility</option>
          </select>
        </div>

        <div class="select-pill-wrapper">
          <select class="custom-select-pill">
            <option>All Priority</option>
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>
        </div>

        <div class="select-pill-wrapper">
          <select class="custom-select-pill">
            <option>Last 30 days</option>
            <option>Last 6 months</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Main Sidebar + Table Layout -->
    <div class="recommendations-layout">
      <!-- Left Category Filters -->
      <div class="vertical-subnav">
        ${r.categories.map(cat => `
          <button class="vert-nav-item ${r.activeFilter === cat.id ? 'active' : ''}" data-cat="${cat.id}">
            <span>${cat.name}</span>
            <span class="vert-nav-badge">${cat.count}</span>
          </button>
        `).join('')}
      </div>

      <!-- Right Recommendations Table Panel -->
      <div class="dashboard-panel">
        <table class="clean-data-table">
          <thead>
            <tr>
              <th width="24"><input type="checkbox" class="custom-chk" id="selectAllRecs" /></th>
              <th width="24">#</th>
              <th>Recommendation</th>
              <th>Category</th>
              <th>Impact</th>
              <th>Effort</th>
              <th>Priority</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${r.items.map(rec => `
              <tr>
                <td><input type="checkbox" class="custom-chk item-rec-chk" data-id="${rec.id}" ${rec.selected ? 'checked' : ''} /></td>
                <td class="table-row-index">${rec.num}</td>
                <td><span class="table-issue-name">${rec.title}</span></td>
                <td><span style="font-size: 11px; color: #94a3b8;">${rec.category}</span></td>
                <td><span class="badge-impact-${rec.impact.toLowerCase() === 'high' ? 'high' : rec.impact.toLowerCase() === 'medium' ? 'med' : 'low'}">${rec.impact}</span></td>
                <td><span class="badge-effort-${rec.effort.toLowerCase() === 'low' ? 'low' : rec.effort.toLowerCase() === 'medium' ? 'med' : 'high'}">${rec.effort}</span></td>
                <td><span class="severity-pill ${rec.priority.toLowerCase()}">${rec.priority}</span></td>
                <td class="text-right">
                  <button class="btn-push-backlog" data-id="${rec.id}">Push to KEEL</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  // Filter Subnav
  container.querySelectorAll('.vertical-subnav .vert-nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      r.activeFilter = btn.dataset.cat;
      renderRecommendations(container);
    });
  });

  // Push to Backlog
  container.querySelectorAll('.btn-push-backlog').forEach(btn => {
    btn.addEventListener('click', () => {
      const rec = r.items.find(i => i.id === btn.dataset.id);
      showToast(`Pushed "${rec.title}" to KEEL Product Backlog with Priority: ${rec.priority}`, 'success');
      btn.textContent = 'Pushed ✓';
      btn.style.borderColor = '#10b981';
      btn.style.color = '#10b981';
    });
  });

  // Select all checkbox
  const selectAll = container.querySelector('#selectAllRecs');
  selectAll?.addEventListener('change', (e) => {
    const checked = e.target.checked;
    container.querySelectorAll('.item-rec-chk').forEach(chk => {
      chk.checked = checked;
    });
  });
}
