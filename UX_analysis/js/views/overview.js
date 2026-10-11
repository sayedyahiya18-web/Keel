/**
 * KEEL UX Analyst - 1. Overview View
 * Exact visual replication of Screen 1 in reference image.
 */

import { state, setTab, setTimeframe } from '../state.js';
import { renderSentimentSpline, renderIssueCategoriesDonut, getSparklineSvg } from '../components/charts.js';
import { openIssueModal, openFileInspectorModal } from '../components/modal.js';

export function renderOverview(container) {
  const o = state.overview;
  const figma = state.figmaSource;

  container.innerHTML = `
    <!-- Top Header Strip -->
    <div class="view-header-row">
      <div class="view-header-titles">
        <div class="view-title-tag">1. OVERVIEW</div>
        <h1 class="view-title" style="font-size: 20px;">Good evening, Sayed</h1>
        <p class="view-subtitle">Get a complete view of your UX research and key insights.</p>
      </div>

      <div class="view-header-controls">
        <div class="time-pills-group" id="overviewTimePills">
          <button class="time-pill-btn ${state.timeframe === '7d' ? 'active' : ''}" data-tf="7d">7D</button>
          <button class="time-pill-btn ${state.timeframe === '30d' ? 'active' : ''}" data-tf="30d">30D</button>
          <button class="time-pill-btn ${state.timeframe === '3m' ? 'active' : ''}" data-tf="3m">3M</button>
          <button class="time-pill-btn ${state.timeframe === '6m' ? 'active' : ''}" data-tf="6m">6M</button>
          <button class="time-pill-btn ${state.timeframe === '1y' ? 'active' : ''}" data-tf="1y">1Y</button>
        </div>

        <button class="btn btn-secondary btn-sm" id="overviewCompareBtn">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/>
            <polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/>
          </svg>
          Compare
        </button>
      </div>
    </div>

    <!-- Active Ingested Figma File Evidence Banner -->
    <div class="active-file-source-banner" style="display: flex; justify-content: space-between; align-items: center; padding: 12px 18px; margin-bottom: 16px; background: rgba(15, 23, 42, 0.7); border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 10px; backdrop-filter: blur(12px); box-shadow: 0 4px 20px rgba(0,0,0,0.3);">
      <div style="display: flex; align-items: center; gap: 14px;">
        <div style="width: 38px; height: 38px; border-radius: 8px; background: rgba(242, 78, 30, 0.15); border: 1px solid rgba(242, 78, 30, 0.35); display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F24E1E" stroke-width="2.2"><path d="M5 5.5A3.5 3.5 0 0 1 8.5 2H12v7H8.5A3.5 3.5 0 0 1 5 5.5z"/><path d="M12 2h3.5a3.5 3.5 0 1 1 0 7H12V2z"/><path d="M12 12.5a3.5 3.5 0 1 1 7 0 3.5 3.5 0 1 1-7 0z"/><path d="M5 19.5A3.5 3.5 0 0 1 8.5 16H12v3.5a3.5 3.5 0 1 1-7 0z"/><path d="M5 12.5A3.5 3.5 0 0 1 8.5 9H12v7H8.5A3.5 3.5 0 0 1 5 12.5z"/></svg>
        </div>
        <div>
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 2px;">
            <span style="font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 4px; background: rgba(16, 185, 129, 0.2); color: #10b981; text-transform: uppercase; letter-spacing: 0.5px;">Live File Active</span>
            <span style="font-size: 14px; font-weight: 700; color: #f8fafc;">${figma?.fileName || 'Payment Flow & Checkout System v4'}.fig</span>
            <span style="font-size: 11px; color: #64748b; font-family: monospace;">(${figma?.fileKey || 'checkout-v4'})</span>
          </div>
          <div style="font-size: 11.5px; color: #94a3b8; display: flex; align-items: center; gap: 12px;">
            <span>🖼️ <strong>${figma?.frames?.length || 28}</strong> Scraped Frames</span>
            <span>•</span>
            <span>🧩 <strong>${figma?.components?.length || 142}</strong> Components</span>
            <span>•</span>
            <span>🎨 <strong>${figma?.tokens?.length || 36}</strong> Design Tokens</span>
            <span>•</span>
            <span style="color: #38bdf8;">All results below extracted directly from this file</span>
          </div>
        </div>
      </div>
      <div style="display: flex; align-items: center; gap: 10px;">
        <button class="btn btn-secondary btn-sm" id="btnInspectOverviewSource" style="font-size: 11.5px; padding: 6px 12px; background: rgba(56, 189, 248, 0.12); border: 1px solid rgba(56, 189, 248, 0.35); color: #38bdf8; display: flex; align-items: center; gap: 6px; cursor: pointer;">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
          Inspect Scraped File Nodes (${figma?.components?.length || 142})
        </button>
      </div>
    </div>

    <!-- 4 KPI Metric Cards -->
    <div class="overview-metrics-grid">
      <!-- 1. Files Analysed -->
      <div class="metric-card">
        <div class="metric-card-icon icon-teal-blue">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
          </svg>
        </div>
        <div class="metric-card-body">
          <div class="metric-card-label">Files Analysed</div>
          <div class="metric-card-number">${o.filesAnalysed}</div>
          <div class="metric-card-trend trend-green">${o.filesTrend}</div>
        </div>
      </div>

      <!-- 2. User Feedback -->
      <div class="metric-card">
        <div class="metric-card-icon icon-bright-blue">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
        </div>
        <div class="metric-card-body">
          <div class="metric-card-label">User Feedback</div>
          <div class="metric-card-number">${o.userFeedback.toLocaleString()}</div>
          <div class="metric-card-trend trend-green">${o.feedbackTrend}</div>
        </div>
      </div>

      <!-- 3. UX Health Score -->
      <div class="metric-card">
        <div class="metric-card-icon icon-cyan-gauge">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
          </svg>
        </div>
        <div class="metric-card-body">
          <div class="metric-card-label">UX Health Score</div>
          <div class="metric-card-number">${o.healthScore} <span style="font-size: 13px; color: #64748b; font-weight: 500;">/ 100</span></div>
          <div class="metric-card-trend trend-green">${o.healthTrend}</div>
        </div>
      </div>

      <!-- 4. Usability Issues -->
      <div class="metric-card">
        <div class="metric-card-icon icon-alert-red">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
        </div>
        <div class="metric-card-body">
          <div class="metric-card-label">Usability Issues</div>
          <div class="metric-card-number">${o.usabilityIssuesCount}</div>
          <div class="metric-card-trend trend-red">${o.issuesTrend}</div>
        </div>
      </div>
    </div>

    <!-- Middle Split Row: Sentiment Over Time & Issue Categories -->
    <div class="overview-middle-grid">
      <!-- User Sentiment Over Time -->
      <div class="dashboard-panel">
        <div class="panel-header">
          <div class="panel-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
            <span>User Sentiment Over Time</span>
          </div>

          <div style="display: flex; align-items: center; gap: 8px;">
            <div class="select-pill-wrapper">
              <select class="custom-select-pill">
                <option>All Users</option>
                <option>New Users</option>
                <option>Power Users</option>
              </select>
            </div>
            <div class="select-pill-wrapper">
              <select class="custom-select-pill">
                <option>All Platforms</option>
                <option>Web</option>
                <option>Mobile App</option>
              </select>
            </div>
            <div class="select-pill-wrapper">
              <select class="custom-select-pill">
                <option>Daily</option>
                <option>Weekly</option>
                <option>Monthly</option>
              </select>
            </div>
          </div>
        </div>

        <div id="overviewSentimentSplineBox"></div>
      </div>

      <!-- Issue Categories -->
      <div class="dashboard-panel">
        <div class="panel-header">
          <div class="panel-title">Issue Categories</div>
          <button class="panel-link-btn" id="viewAllCategoriesBtn">View all &rarr;</button>
        </div>

        <div class="categories-card-body">
          <div class="categories-donut-side" id="overviewCategoriesDonutBox"></div>

          <div class="categories-list-side">
            ${o.issueCategories.map(cat => `
              <div class="category-stat-row">
                <span class="cat-label-wrap">
                  <span class="cat-color-dot" style="background: ${cat.color};"></span>
                  ${cat.label}
                </span>
                <div class="cat-numbers-wrap">
                  <span class="cat-pct">${cat.percentage}%</span>
                  <span class="cat-count">${cat.count}</span>
                  ${getSparklineSvg(cat.percentage > 20 ? 'high' : 'medium', 48, 16)}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom Split Row: Top UX Issues & Key Opportunities -->
    <div class="overview-bottom-grid">
      <!-- Top UX Issues Table -->
      <div class="dashboard-panel">
        <div class="panel-header">
          <div class="panel-title">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="2">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <span>Top UX Issues</span>
          </div>
          <button class="panel-link-btn" id="viewAllIssuesBtn">View all &rarr;</button>
        </div>

        <table class="clean-data-table">
          <thead>
            <tr>
              <th width="24">#</th>
              <th>Issue</th>
              <th>Severity</th>
              <th>Users</th>
              <th>Sessions</th>
              <th>Trend</th>
            </tr>
          </thead>
          <tbody>
            ${o.topIssues.map(issue => `
              <tr style="cursor: pointer;" class="issue-interactive-row" data-id="${issue.id}">
                <td class="table-row-index">${issue.rank}</td>
                <td>
                  <span class="table-issue-name">${issue.title}</span>
                  <div style="display: flex; align-items: center; gap: 8px; margin-top: 4px; font-size: 10.5px;">
                    <span style="color: #38bdf8; background: rgba(56, 189, 248, 0.1); padding: 1px 6px; border-radius: 4px; border: 1px solid rgba(56, 189, 248, 0.2);">
                      📄 ${issue.sourceFile || figma?.fileName || 'Payment Flow'}.fig
                    </span>
                    ${issue.component ? `<span style="color: #a78bfa; background: rgba(167, 139, 250, 0.1); padding: 1px 6px; border-radius: 4px; border: 1px solid rgba(167, 139, 250, 0.2);">Target: ${issue.component}</span>` : ''}
                    ${issue.frame ? `<span style="color: #64748b;">In: ${issue.frame}</span>` : ''}
                  </div>
                  ${issue.isAi ? '<span class="ai-tag" style="margin-top: 4px; display: inline-block;">AI Verified</span>' : ''}
                </td>
                <td>
                  <span class="severity-pill ${issue.severity.toLowerCase()}">${issue.severity}</span>
                </td>
                <td>${issue.users}</td>
                <td>${issue.sessions}</td>
                <td>${getSparklineSvg(issue.trend, 54, 18)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <!-- Key Opportunities Table -->
      <div class="dashboard-panel">
        <div class="panel-header">
          <div class="panel-title">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
            </svg>
            <span>Key Opportunities</span>
          </div>
          <button class="panel-link-btn" id="viewAllOpportunitiesBtn">View all &rarr;</button>
        </div>

        <table class="clean-data-table">
          <thead>
            <tr>
              <th width="24">#</th>
              <th>Key Analysis</th>
              <th>Impact</th>
              <th>Effort</th>
              <th>Priority</th>
              <th>Trend</th>
            </tr>
          </thead>
          <tbody>
            ${o.keyOpportunities.map(opp => `
              <tr>
                <td class="table-row-index">${opp.rank}</td>
                <td class="table-issue-name">${opp.analysis}</td>
                <td><span class="badge-impact-${opp.impact.toLowerCase() === 'high' ? 'high' : opp.impact.toLowerCase() === 'medium' ? 'med' : 'low'}">${opp.impact}</span></td>
                <td><span class="badge-effort-${opp.effort.toLowerCase() === 'low' ? 'low' : opp.effort.toLowerCase() === 'medium' ? 'med' : 'high'}">${opp.effort}</span></td>
                <td><span class="severity-pill ${opp.priority.toLowerCase()}">${opp.priority}</span></td>
                <td>${getSparklineSvg(opp.trend, 54, 18)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  // Render SVG Charts
  renderSentimentSpline(container.querySelector('#overviewSentimentSplineBox'));
  renderIssueCategoriesDonut(container.querySelector('#overviewCategoriesDonutBox'), o.issueCategories, o.usabilityIssuesCount);

  // Time pill buttons
  container.querySelectorAll('#overviewTimePills .time-pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setTimeframe(btn.dataset.tf);
    });
  });

  // Jump to tabs
  container.querySelector('#viewAllCategoriesBtn')?.addEventListener('click', () => setTab('findings'));
  container.querySelector('#viewAllIssuesBtn')?.addEventListener('click', () => setTab('findings'));
  container.querySelector('#viewAllOpportunitiesBtn')?.addEventListener('click', () => setTab('recommendations'));
  container.querySelector('#btnInspectOverviewSource')?.addEventListener('click', () => {
    openFileInspectorModal(state.figmaSource);
  });

  // Clickable issue rows open details modal
  container.querySelectorAll('.issue-interactive-row').forEach(row => {
    row.addEventListener('click', () => {
      const issue = state.findings.items.find(i => i.title.toLowerCase().includes(row.querySelector('.table-issue-name').textContent.trim().toLowerCase()));
      if (issue) openIssueModal(issue);
    });
  });
}
