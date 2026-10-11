/**
 * KEEL UX Analyst - 6. Visual Design View
 * Exact visual replication of Screen 6 in reference image.
 */

import { state } from '../state.js';
import { renderContrastDonut, getSparklineSvg } from '../components/charts.js';

export function renderVisual(container) {
  const v = state.visual;

  container.innerHTML = `
    <!-- Top Header Strip -->
    <div class="view-header-row">
      <div class="view-header-titles">
        <h1 class="view-title">Visual Design</h1>
        <p class="view-subtitle">Analyse visual elements and get design improvement insights.</p>
      </div>

      <div class="view-header-controls">
        <div class="select-pill-wrapper">
          <select class="custom-select-pill">
            <option>All Screens</option>
            <option>Auth Flow</option>
            <option>Dashboard</option>
          </select>
        </div>

        <div class="select-pill-wrapper">
          <select class="custom-select-pill">
            <option>All Issues</option>
            <option>Contrast</option>
            <option>Typography</option>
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
    <div class="visual-layout">
      <!-- Left Subnav -->
      <div class="vertical-subnav">
        <button class="vert-nav-item active">Design Analysis</button>
        <button class="vert-nav-item">Component Usage</button>
        <button class="vert-nav-item">Color Analysis</button>
        <button class="vert-nav-item">Typography</button>
        <button class="vert-nav-item">Spacing & Layout</button>
        <button class="vert-nav-item">Design Consistency</button>
      </div>

      <!-- Right Main Content -->
      <div>
        <!-- 4 Top KPI Cards -->
        <div class="visual-kpis-grid">
          <div class="metric-card">
            <div class="metric-card-body">
              <div class="metric-card-label">Design Consistency</div>
              <div class="metric-card-number">${v.kpis.consistency}</div>
              <div class="metric-card-trend trend-green">${v.kpis.consistencyTrend}</div>
            </div>
          </div>

          <div class="metric-card">
            <div class="metric-card-body">
              <div class="metric-card-label">Color Contrast Issues</div>
              <div class="metric-card-number">${v.kpis.contrastIssues}</div>
              <div class="metric-card-trend trend-green">${v.kpis.contrastTrend}</div>
            </div>
          </div>

          <div class="metric-card">
            <div class="metric-card-body">
              <div class="metric-card-label">Component Usage</div>
              <div class="metric-card-number">${v.kpis.componentUsage}</div>
              <div class="metric-card-trend trend-green">${v.kpis.usageTrend}</div>
            </div>
          </div>

          <div class="metric-card">
            <div class="metric-card-body">
              <div class="metric-card-label">Design Suggestions</div>
              <div class="metric-card-number">${v.kpis.suggestionsCount}</div>
              <div class="metric-card-trend trend-green">${v.kpis.suggestionsTrend}</div>
            </div>
          </div>
        </div>

        <!-- Middle Row: Color Contrast Analysis & Typography Usage -->
        <div class="visual-middle-grid">
          <!-- Color Contrast Analysis -->
          <div class="dashboard-panel">
            <div class="panel-header">
              <div class="panel-title">Color Contrast Analysis</div>
            </div>
            <div id="visualContrastChartBox"></div>
          </div>

          <!-- Typography Usage -->
          <div class="dashboard-panel">
            <div class="panel-header">
              <div class="panel-title">Typography Usage</div>
            </div>
            <div style="display: flex; flex-direction: column; gap: 4px; padding-top: 4px;">
              ${v.typography.map(t => `
                <div class="typography-bar-row">
                  <span class="typo-name">${t.name}</span>
                  <div class="typo-bar-outer">
                    <div class="typo-bar-fill" style="width: ${t.pct}%;"></div>
                  </div>
                  <span class="typo-pct">${t.pct}%</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Bottom Row: Design Issues & Suggested Improvements -->
        <div class="visual-bottom-grid">
          <!-- Design Issues -->
          <div class="dashboard-panel">
            <div class="panel-header">
              <div class="panel-title">Design Issues</div>
              <button class="panel-link-btn">View all &rarr;</button>
            </div>

            <table class="clean-data-table">
              <tbody>
                ${v.issues.map(iss => `
                  <tr>
                    <td><span class="table-issue-name">${iss.title}</span></td>
                    <td width="70"><span class="severity-pill ${iss.severity.toLowerCase()}">${iss.severity}</span></td>
                    <td width="70">${getSparklineSvg(iss.trend, 50, 16)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <!-- Suggested Improvements -->
          <div class="dashboard-panel">
            <div class="panel-header">
              <div class="panel-title">Suggested Improvements</div>
              <button class="panel-link-btn">View all &rarr;</button>
            </div>

            <div style="display: flex; flex-direction: column; gap: 8px; padding-top: 2px;">
              ${v.suggestions.map(s => `
                <div style="display: flex; align-items: center; gap: 8px; font-size: 11.5px; color: #cbd5e1;">
                  <span style="width: 5px; height: 5px; border-radius: 50%; background: #38bdf8;"></span>
                  <span>${s}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Render SVG contrast donut
  renderContrastDonut(container.querySelector('#visualContrastChartBox'));

  // Subnav clicks
  container.querySelectorAll('.vertical-subnav .vert-nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.vertical-subnav .vert-nav-item').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });
}
