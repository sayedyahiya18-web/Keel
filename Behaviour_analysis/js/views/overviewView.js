import { appState } from '../state.js';
import { renderDonutChart } from '../components/charts.js';
import { showToast } from '../components/toast.js';

export function renderOverviewView(container) {
  const html = `
    <!-- Screen 1: Dashboard Header -->
    <div class="view-header">
      <div class="view-titles">
        <h1 class="view-title">Good evening, Sayed</h1>
        <p class="view-subtitle">Here's how your users are interacting with your product today.</p>
      </div>
    </div>

    <!-- 4 KPI Cards -->
    <div class="kpi-row-4">
      <div class="kpi-card">
        <div class="kpi-left-group">
          <div class="kpi-icon-box">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          </div>
          <div class="kpi-meta">
            <span class="kpi-label">Total Users</span>
            <div class="kpi-val">12,482</div>
          </div>
        </div>
        <span class="kpi-badge">+12%</span>
      </div>

      <div class="kpi-card">
        <div class="kpi-left-group">
          <div class="kpi-icon-box">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
          </div>
          <div class="kpi-meta">
            <span class="kpi-label">Total Events</span>
            <div class="kpi-val">48,220</div>
          </div>
        </div>
        <span class="kpi-badge">+8%</span>
      </div>

      <div class="kpi-card">
        <div class="kpi-left-group">
          <div class="kpi-icon-box">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          </div>
          <div class="kpi-meta">
            <span class="kpi-label">Avg. Session Duration</span>
            <div class="kpi-val">2m 14s</div>
          </div>
        </div>
        <span class="kpi-badge">+3%</span>
      </div>

      <div class="kpi-card">
        <div class="kpi-left-group">
          <div class="kpi-icon-box">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
          </div>
          <div class="kpi-meta">
            <span class="kpi-label">Feature Adoption</span>
            <div class="kpi-val">62%</div>
          </div>
        </div>
        <span class="kpi-badge">+6%</span>
      </div>
    </div>

    <!-- Large User Activity Trend Card -->
    <div class="dash-card" style="margin-bottom: 0.75rem;">
      <div class="dash-card-header">
        <span class="dash-card-title">User Activity Trend</span>
        <select class="select-control" id="activity-trend-range">
          <option value="Daily" selected>Daily</option>
          <option value="Weekly">Weekly</option>
          <option value="Monthly">Monthly</option>
        </select>
      </div>

      <div id="activity-trend-svg-mount" style="width: 100%; height: 180px;"></div>

      <div style="display:flex; align-items:center; justify-content:center; gap:1.25rem; margin-top:0.5rem; font-size:0.72rem; color:#cbd5e1;">
        <div style="display:flex; align-items:center; gap:5px;">
          <span style="width:7px; height:7px; border-radius:50%; background:#3b82f6;"></span>
          <span>Active Users</span>
        </div>
        <div style="display:flex; align-items:center; gap:5px;">
          <span style="width:7px; height:7px; border-radius:50%; background:#f59e0b;"></span>
          <span>Page Views</span>
        </div>
        <div style="display:flex; align-items:center; gap:5px;">
          <span style="width:7px; height:7px; border-radius:50%; background:#8b5cf6;"></span>
          <span>Sessions</span>
        </div>
      </div>
    </div>

    <!-- Bottom Row: Top User Flows + Device Distribution -->
    <div class="dash-grid-split">
      <!-- Left: Top User Flows -->
      <div class="dash-card">
        <div class="dash-card-header">
          <span class="dash-card-title">Top User Flows</span>
          <span class="card-actions-menu">•••</span>
        </div>

        <div style="display:flex; flex-direction:column; gap:0.25rem; margin-top:0.25rem;">
          <div class="user-flow-row">
            <span class="flow-name">Landing Page</span>
            <div class="flow-bar-track">
              <div class="flow-bar-fill" style="width: 100%;"></div>
            </div>
            <div class="flow-metric"><strong>12.4K</strong> 100%</div>
          </div>

          <div class="user-flow-row">
            <span class="flow-name">Sign Up</span>
            <div class="flow-bar-track">
              <div class="flow-bar-fill" style="width: 62%;"></div>
            </div>
            <div class="flow-metric"><strong>7.6K</strong> 62%</div>
          </div>

          <div class="user-flow-row">
            <span class="flow-name">Complete Profile</span>
            <div class="flow-bar-track">
              <div class="flow-bar-fill" style="width: 48%;"></div>
            </div>
            <div class="flow-metric"><strong>6.8K</strong> 48%</div>
          </div>

          <div class="user-flow-row">
            <span class="flow-name">Create Project</span>
            <div class="flow-bar-track">
              <div class="flow-bar-fill" style="width: 34%;"></div>
            </div>
            <div class="flow-metric"><strong>4.2K</strong> 34%</div>
          </div>

          <div class="user-flow-row">
            <span class="flow-name">Use Core Feature</span>
            <div class="flow-bar-track">
              <div class="flow-bar-fill" style="width: 28%;"></div>
            </div>
            <div class="flow-metric"><strong>3.5K</strong> 28%</div>
          </div>
        </div>
      </div>

      <!-- Right: Device Distribution -->
      <div class="dash-card">
        <div class="dash-card-header">
          <span class="dash-card-title">Device Distribution</span>
          <span class="card-actions-menu">•••</span>
        </div>

        <div class="device-dist-content">
          <div id="device-donut-mount" style="width: 140px; height: 140px;"></div>

          <div class="device-legend-list">
            <div class="device-legend-item">
              <span style="width:7px; height:7px; border-radius:50%; background:#3b82f6;"></span>
              Desktop <span>58%</span>
            </div>
            <div class="device-legend-item">
              <span style="width:7px; height:7px; border-radius:50%; background:#f59e0b;"></span>
              Mobile <span>32%</span>
            </div>
            <div class="device-legend-item">
              <span style="width:7px; height:7px; border-radius:50%; background:#eab308;"></span>
              Tablet <span>8%</span>
            </div>
            <div class="device-legend-item">
              <span style="width:7px; height:7px; border-radius:50%; background:#8b5cf6;"></span>
              Other <span>2%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  container.innerHTML = html;

  // Render User Activity Trend multi-spline SVG
  renderActivityTrend(container.querySelector('#activity-trend-svg-mount'));

  // Render Device Distribution Donut
  const donutMount = container.querySelector('#device-donut-mount');
  if (donutMount) {
    renderDonutChart(donutMount, [
      { label: "Desktop", percent: 58, color: "#3b82f6" },
      { label: "Mobile", percent: 32, color: "#f59e0b" },
      { label: "Tablet", percent: 8, color: "#eab308" },
      { label: "Other", percent: 2, color: "#8b5cf6" }
    ], {
      totalText: "12.5K",
      subText: "Users",
      size: 140,
      strokeWidth: 18
    });
  }

  // Hook change on dropdown
  container.querySelector('#activity-trend-range')?.addEventListener('change', (e) => {
    showToast(`Updated Activity Trend view: ${e.target.value}`, 'info');
  });
}

function renderActivityTrend(container) {
  if (!container) return;
  const dates = ["Sep 10", "Sep 13", "Sep 16", "Sep 19", "Sep 22", "Sep 25", "Sep 28", "Oct 1", "Oct 4", "Oct 7", "Oct 10"];
  const series = [
    { color: "#3b82f6", values: [42, 68, 89, 74, 96, 118, 134, 120, 145, 130, 155] },
    { color: "#f59e0b", values: [24, 39, 48, 56, 64, 78, 89, 84, 95, 92, 110] },
    { color: "#8b5cf6", values: [15, 22, 31, 35, 42, 48, 55, 50, 62, 58, 70] }
  ];

  const w = 1000;
  const h = 180;
  const padX = 40;
  const padY = 24;
  const maxVal = 170;

  function getX(i) {
    return padX + (i / (dates.length - 1)) * (w - padX * 2);
  }

  function getY(val) {
    return (h - padY) - (val / maxVal) * (h - padY * 2);
  }

  // Generate smooth cubic bezier curves
  function buildPath(vals) {
    const pts = vals.map((v, i) => ({ x: getX(i), y: getY(v) }));
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const cx = (pts[i].x + pts[i + 1].x) / 2;
      d += ` C ${cx} ${pts[i].y}, ${cx} ${pts[i + 1].y}, ${pts[i + 1].x} ${pts[i + 1].y}`;
    }
    return d;
  }

  // Grid lines
  const gridLines = [30, 60, 90, 120, 150].map(v => {
    const y = getY(v);
    return `<line x1="${padX}" y1="${y}" x2="${w - padX}" y2="${y}" stroke="rgba(255,255,255,0.05)" stroke-dasharray="3 3"/>`;
  }).join('');

  // X-axis labels
  const xLabels = dates.map((d, i) => `
    <text x="${getX(i)}" y="${h - 4}" fill="#64748b" font-size="11" text-anchor="middle" font-family="Inter, sans-serif">${d}</text>
  `).join('');

  // Primary area fill for blue curve
  const areaPath = `${buildPath(series[0].values)} L ${getX(dates.length - 1)} ${h - padY} L ${getX(0)} ${h - padY} Z`;

  const paths = series.map(s => `
    <path d="${buildPath(s.values)}" fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linecap="round" />
  `).join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width: 100%; height: 100%; display: block;">
      <defs>
        <linearGradient id="blueAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#3b82f6" stop-opacity="0.0"/>
        </linearGradient>
      </defs>
      ${gridLines}
      <path d="${areaPath}" fill="url(#blueAreaGrad)"/>
      ${paths}
      ${series[0].values.map((v, i) => `
        <circle cx="${getX(i)}" cy="${getY(v)}" r="3" fill="#0b101c" stroke="#3b82f6" stroke-width="2" />
      `).join('')}
      ${xLabels}
    </svg>
  `;
}
