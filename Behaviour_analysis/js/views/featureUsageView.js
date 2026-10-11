import { appState } from '../state.js';
import { showToast } from '../components/toast.js';

export function renderFeatureUsageView(container) {
  const features = [
    { name: "Create Project", icon: "folder", users: "7,620", adoption: "62%", engagement: "84%", avgTime: "4m 32s", trend: [10, 14, 18, 22, 28, 35], color: "#10b981" },
    { name: "Upload File", icon: "upload", users: "6,840", adoption: "55%", engagement: "76%", avgTime: "3m 12s", trend: [12, 16, 20, 24, 26, 32], color: "#10b981" },
    { name: "Generate PRD", icon: "file-text", users: "5,420", adoption: "43%", engagement: "71%", avgTime: "5m 18s", trend: [28, 24, 22, 19, 17, 15], color: "#ef4444" },
    { name: "AI Chat / PM Copilot", icon: "sparkles", users: "4,580", adoption: "36%", engagement: "68%", avgTime: "6m 14s", trend: [8, 12, 19, 24, 30, 38], color: "#10b981" },
    { name: "Export Document", icon: "share", users: "3,240", adoption: "26%", engagement: "52%", avgTime: "2m 48s", trend: [24, 20, 18, 15, 14, 12], color: "#ef4444" },
    { name: "Team Collaboration", icon: "users", users: "2,980", adoption: "24%", engagement: "49%", avgTime: "3m 06s", trend: [20, 18, 15, 14, 13, 11], color: "#ef4444" }
  ];

  const html = `
    <!-- Screen 4: Feature Adoption Header -->
    <div class="view-header">
      <div class="view-titles">
        <h1 class="view-title">Feature Adoption</h1>
        <p class="view-subtitle">Track how users discover and use your product features.</p>
      </div>

      <div class="view-controls">
        <select class="select-control" id="features-range-select">
          <option value="Last 30 days" selected>Last 30 days</option>
          <option value="Last 7 days">Last 7 days</option>
          <option value="Last 90 days">Last 90 days</option>
        </select>
        <button class="btn btn-secondary" id="btn-export-features" title="Export feature telemetry">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Export
        </button>
      </div>
    </div>

    <!-- 4 KPI Cards -->
    <div class="kpi-row-4">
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
        <span class="kpi-badge">+5%</span>
      </div>

      <div class="kpi-card">
        <div class="kpi-left-group">
          <div class="kpi-icon-box">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          </div>
          <div class="kpi-meta">
            <span class="kpi-label">Avg. Time to Use</span>
            <div class="kpi-val">1d 4h</div>
          </div>
        </div>
        <span class="kpi-badge red">+12%</span>
      </div>

      <div class="kpi-card">
        <div class="kpi-left-group">
          <div class="kpi-icon-box">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
          </div>
          <div class="kpi-meta">
            <span class="kpi-label">Feature Engagement</span>
            <div class="kpi-val">78%</div>
          </div>
        </div>
        <span class="kpi-badge">+6%</span>
      </div>

      <div class="kpi-card">
        <div class="kpi-left-group">
          <div class="kpi-icon-box">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>
          </div>
          <div class="kpi-meta">
            <span class="kpi-label">Unused Features</span>
            <div class="kpi-val">3/12</div>
          </div>
        </div>
        <span class="kpi-badge red">-2%</span>
      </div>
    </div>

    <!-- Table Panel -->
    <div class="dash-card">
      <div style="margin-bottom: 0.75rem;">
        <div class="search-input-box" style="width: 220px;">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" id="features-search-input" placeholder="Search features..." style="width:100%;" />
        </div>
      </div>

      <div class="data-table-container">
        <table class="app-table">
          <thead>
            <tr>
              <th>Feature</th>
              <th>Users</th>
              <th>Adoption Rate</th>
              <th>Engagement</th>
              <th>Avg. Time Spent</th>
              <th>Trend</th>
            </tr>
          </thead>
          <tbody id="features-table-body">
            ${features.map(f => `
              <tr>
                <td>
                  <div style="display:flex; align-items:center; gap:0.55rem;">
                    <div style="width:26px; height:26px; border-radius:6px; background:rgba(255,255,255,0.06); display:flex; align-items:center; justify-content:center; color:#60a5fa;">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>
                    </div>
                    <span style="font-weight:600; color:#fff;">${f.name}</span>
                  </div>
                </td>
                <td style="font-family:var(--font-mono);">${f.users}</td>
                <td style="font-family:var(--font-mono);">${f.adoption}</td>
                <td style="font-family:var(--font-mono);">${f.engagement}</td>
                <td style="font-family:var(--font-mono);">${f.avgTime}</td>
                <td style="width:100px;">
                  ${renderMiniSparkline(f.trend, f.color)}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.innerHTML = html;

  // Search filter
  const searchInput = container.querySelector('#features-search-input');
  searchInput?.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    const rows = container.querySelectorAll('#features-table-body tr');
    rows.forEach(r => {
      const txt = r.textContent.toLowerCase();
      r.style.display = txt.includes(q) ? '' : 'none';
    });
  });

  container.querySelector('#btn-export-features')?.addEventListener('click', () => {
    showToast('Exporting Feature Adoption metrics as CSV...', 'success');
  });
}

function renderMiniSparkline(values, color) {
  const w = 70;
  const h = 20;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * w;
    const y = h - ((v - min) / (max - min || 1)) * (h - 4) - 2;
    return `${x},${y}`;
  }).join(' ');

  return `
    <svg width="${w}" height="${h}" style="display:block;">
      <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  `;
}
