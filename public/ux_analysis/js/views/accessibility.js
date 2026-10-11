/**
 * KEEL UX Analyst - 7. Accessibility View
 * Exact visual replication of Screen 7 in reference image.
 */

import { state } from '../state.js';
import { renderAccessibilityGauge, getSparklineSvg } from '../components/charts.js';

export function renderAccessibility(container) {
  const a = state.accessibility;

  container.innerHTML = `
    <!-- Top Header Strip -->
    <div class="view-header-row">
      <div class="view-header-titles">
        <h1 class="view-title">Accessibility</h1>
        <p class="view-subtitle">Ensure your product is inclusive and meets accessibility standards.</p>
      </div>

      <div class="view-header-controls">
        <div class="select-pill-wrapper">
          <select class="custom-select-pill">
            <option>All Screens</option>
            <option>Onboarding</option>
            <option>Settings</option>
          </select>
        </div>

        <div class="select-pill-wrapper">
          <select class="custom-select-pill">
            <option>WCAG 2.1</option>
            <option>WCAG 2.2</option>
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

    <!-- Main Sidebar + Content Layout -->
    <div class="a11y-layout">
      <!-- Left Subnav -->
      <div class="vertical-subnav">
        <button class="vert-nav-item active">Overview</button>
        <button class="vert-nav-item">Audit Results</button>
        <button class="vert-nav-item">Guidelines</button>
        <button class="vert-nav-item">Recommendations</button>
      </div>

      <!-- Right Main Content -->
      <div>
        <!-- Top Row: Accessibility Score & Issues by Category -->
        <div class="a11y-top-grid">
          <!-- Accessibility Score Gauge -->
          <div class="dashboard-panel">
            <div class="panel-header">
              <div class="panel-title">Accessibility Score</div>
            </div>
            <div id="a11yGaugeChartBox"></div>
          </div>

          <!-- Issues by Category Horizontal Bars -->
          <div class="dashboard-panel">
            <div class="panel-header">
              <div class="panel-title">Issues by Category</div>
            </div>

            <div style="padding-top: 4px;">
              ${a.categories.map(cat => `
                <div class="category-bar-item">
                  <span class="cat-bar-name">${cat.name}</span>
                  <div class="cat-bar-track">
                    <div class="cat-bar-progress" style="width: ${(cat.count / cat.max) * 100}%;"></div>
                  </div>
                  <span style="font-size: 11px; color: #64748b; width: 20px; text-align: right;">${cat.count}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Bottom Panel: Top Accessibility Issues Table -->
        <div class="dashboard-panel">
          <div class="panel-header">
            <div class="panel-title">Top Accessibility Issues</div>
            <button class="panel-link-btn">View all &rarr;</button>
          </div>

          <table class="clean-data-table">
            <thead>
              <tr>
                <th>Issue</th>
                <th>WCAG</th>
                <th>Severity</th>
                <th>Affected Pages</th>
                <th>Trend</th>
              </tr>
            </thead>
            <tbody>
              ${a.issues.map(iss => `
                <tr>
                  <td><span class="table-issue-name">${iss.title}</span></td>
                  <td><span style="font-size: 11px; color: #94a3b8;">${iss.wcag}</span></td>
                  <td><span class="severity-pill ${iss.severity.toLowerCase()}">${iss.severity}</span></td>
                  <td><span style="font-size: 11.5px; color: #cbd5e1;">${iss.pages}</span></td>
                  <td>${getSparklineSvg(iss.trend, 54, 18)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  // Render SVG accessibility gauge
  renderAccessibilityGauge(container.querySelector('#a11yGaugeChartBox'), a.score);

  // Subnav clicks
  container.querySelectorAll('.vertical-subnav .vert-nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.vertical-subnav .vert-nav-item').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });
}
