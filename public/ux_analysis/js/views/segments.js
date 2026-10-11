/**
 * KEEL UX Analyst - 8. Behavioural Segments View
 * Exact visual replication of Screen 8 in reference image.
 */

import { state } from '../state.js';
import { renderSegmentEngagementChart, renderDeviceDonut } from '../components/charts.js';
import { showToast } from '../components/toast.js';

export function renderSegments(container) {
  const s = state.segments;
  const d = s.detail;

  container.innerHTML = `
    <!-- Top Header Strip -->
    <div class="view-header-row">
      <div class="view-header-titles">
        <h1 class="view-title">Behavioural Segments</h1>
        <p class="view-subtitle">Group users based on behaviour, attributes, or events.</p>
      </div>

      <div class="view-header-controls">
        <div class="select-pill-wrapper">
          <select class="custom-select-pill">
            <option>All Users</option>
            <option>Web Users</option>
            <option>Mobile Users</option>
          </select>
        </div>

        <div class="select-pill-wrapper">
          <select class="custom-select-pill">
            <option>Last 30 days</option>
            <option>Last 6 months</option>
          </select>
        </div>

        <button class="btn btn-primary btn-sm btn-pill" id="createSegmentBtn">+ Create Segment</button>
      </div>
    </div>

    <!-- Main Sidebar + Content Layout -->
    <div class="segments-layout">
      <!-- Left Segment List Sidebar -->
      <div class="segments-list-sidebar">
        ${s.list.map(seg => `
          <div class="seg-sidebar-item ${s.activeSegmentId === seg.id ? 'active' : ''}" data-id="${seg.id}">
            <span>${seg.name}</span>
            <span class="seg-sidebar-count">${seg.count}</span>
          </div>
        `).join('')}
      </div>

      <!-- Right Main Content -->
      <div class="dashboard-panel">
        <!-- Segment Header -->
        <div style="margin-bottom: 14px;">
          <div style="font-size: 15px; font-weight: 700; color: #ffffff;">${d.name}</div>
          <div style="font-size: 11px; color: #94a3b8; margin: 2px 0 6px;">${d.desc}</div>
          <div style="display: flex; align-items: baseline; gap: 10px;">
            <span style="font-size: 18px; font-weight: 700; color: #ffffff;">${d.count}</span>
            <span style="font-size: 11px; color: #38bdf8; font-weight: 500;">${d.shareText}</span>
            <span style="font-size: 11px; color: #10b981; font-weight: 600;">${d.trendText}</span>
          </div>
        </div>

        <!-- Sub Tabs -->
        <div class="persona-subnav-row" style="margin-bottom: 14px;">
          <button class="persona-subnav-pill active">Overview</button>
          <button class="persona-subnav-pill">Behaviour</button>
          <button class="persona-subnav-pill">Demographics</button>
          <button class="persona-subnav-pill">Technology</button>
        </div>

        <!-- 2 Side-by-Side Analytics Cards -->
        <div class="segments-charts-grid">
          <!-- Left: Engagement Trend -->
          <div class="persona-bullet-card">
            <div class="persona-bullet-title">Engagement Trend</div>
            <div id="segmentEngagementBox"></div>
          </div>

          <!-- Right: Device Breakdown -->
          <div class="persona-bullet-card">
            <div class="persona-bullet-title">Device Breakdown</div>
            <div id="segmentDeviceBox" style="padding-top: 10px;"></div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Render SVG charts
  renderSegmentEngagementChart(container.querySelector('#segmentEngagementBox'));
  renderDeviceDonut(container.querySelector('#segmentDeviceBox'), d.devices);

  // Switch segment
  container.querySelectorAll('.seg-sidebar-item').forEach(item => {
    item.addEventListener('click', () => {
      s.activeSegmentId = item.dataset.id;
      renderSegments(container);
    });
  });

  // Create segment button
  container.querySelector('#createSegmentBtn')?.addEventListener('click', () => {
    showToast('Create Custom Segment wizard initialized.', 'info');
  });
}
