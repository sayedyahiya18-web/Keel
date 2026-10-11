import { appState } from '../state.js';
import { openCreateEventModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';

export function renderEventAnalysisView(container) {
  const events = [
    { name: "page_view", type: "Autocapture", count: "12,420", unique: "8,210", conv: "100%", avgVal: "-", lastSeen: "2 sec ago" },
    { name: "Sign_Up", type: "Custom", count: "3,320", unique: "3,610", conv: "62%", avgVal: "-", lastSeen: "5 min ago" },
    { name: "project_created", type: "Custom", count: "2,160", unique: "1,960", conv: "34%", avgVal: "-", lastSeen: "8 min ago" },
    { name: "file_uploaded", type: "Custom", count: "1,920", unique: "1,600", conv: "28%", avgVal: "-", lastSeen: "12 min ago" },
    { name: "feature_used", type: "Custom", count: "1,480", unique: "1,240", conv: "22%", avgVal: "-", lastSeen: "15 min ago" }
  ];

  const html = `
    <!-- Screen 2: Events Header -->
    <div class="view-header">
      <div class="view-titles">
        <h1 class="view-title">Events</h1>
        <p class="view-subtitle">Track and analyze every user interaction with your product.</p>
      </div>

      <div class="view-controls">
        <select class="select-control" id="events-filter-type">
          <option value="All Events" selected>All Events</option>
          <option value="Autocapture">Autocapture</option>
          <option value="Custom">Custom</option>
        </select>
        <select class="select-control" id="events-filter-users">
          <option value="All Users" selected>All Users</option>
          <option value="Active">Active Users</option>
          <option value="New">New Users</option>
        </select>
        <select class="select-control" id="events-filter-devices">
          <option value="All Devices" selected>All Devices</option>
          <option value="Desktop">Desktop</option>
          <option value="Mobile">Mobile</option>
        </select>
        <select class="select-control" id="events-filter-value">
          <option value="Event Value" selected>Event Value</option>
          <option value="High">&gt; 100</option>
          <option value="Low">&lt; 100</option>
        </select>
        <select class="select-control" id="events-filter-date">
          <option value="Last 30 days" selected>Last 30 days</option>
          <option value="Last 7 days">Last 7 days</option>
          <option value="Last 90 days">Last 90 days</option>
        </select>
        <button class="btn btn-primary" id="btn-create-event">
          + Create Event
        </button>
      </div>
    </div>

    <!-- Chart: Events Over Time -->
    <div class="dash-card" style="margin-bottom: 0.85rem; position: relative;">
      <div class="dash-card-header">
        <span class="dash-card-title">Events Over Time</span>
        <div style="display:flex; align-items:center; gap:1.25rem; font-size:0.72rem; color:#cbd5e1;">
          <div style="display:flex; align-items:center; gap:5px;">
            <span style="width:7px; height:7px; border-radius:50%; background:#2563eb;"></span>
            <span>Total Events</span>
          </div>
          <div style="display:flex; align-items:center; gap:5px;">
            <span style="width:7px; height:7px; border-radius:50%; background:#06b6d4;"></span>
            <span>Unique Users</span>
          </div>
          <div style="display:flex; align-items:center; gap:5px;">
            <span style="width:7px; height:7px; border-radius:50%; background:#f59e0b;"></span>
            <span>Event Value</span>
          </div>
        </div>
      </div>

      <div id="events-barchart-mount" style="width: 100%; height: 180px; position: relative;"></div>
    </div>

    <!-- Filter Bar + Table -->
    <div class="dash-card">
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 0.65rem; gap: 0.75rem;">
        <div class="search-input-box">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" id="search-events-input" placeholder="Search events..." />
        </div>

        <div style="display:flex; align-items:center; gap:0.45rem;">
          <select class="select-control" id="table-event-type-filter">
            <option value="Event Type" selected>Event Type</option>
            <option value="Autocapture">Autocapture</option>
            <option value="Custom">Custom</option>
          </select>
          <button class="btn btn-secondary" id="btn-add-filter-events">
            + Add Filter
          </button>
        </div>
      </div>

      <div class="data-table-container">
        <table class="app-table">
          <thead>
            <tr>
              <th>Event Name</th>
              <th>Event Type</th>
              <th>Count</th>
              <th>Unique Users</th>
              <th>Conversion Rate</th>
              <th>Avg. Value</th>
              <th>Last Seen</th>
            </tr>
          </thead>
          <tbody id="events-table-body">
            ${events.map(ev => `
              <tr>
                <td style="font-weight:600; color:#fff;">${ev.name}</td>
                <td><span class="badge-pill ${ev.type.toLowerCase()}">${ev.type}</span></td>
                <td style="font-family:var(--font-mono);">${ev.count}</td>
                <td style="font-family:var(--font-mono);">${ev.unique}</td>
                <td style="font-family:var(--font-mono); color:#60a5fa;">${ev.conv}</td>
                <td>${ev.avgVal}</td>
                <td style="color:#94a3b8;">${ev.lastSeen}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.innerHTML = html;

  // Render Bar Chart with the tooltip on Sep 28 matching Screen 2
  renderEventsBarChart(container.querySelector('#events-barchart-mount'));

  // Hook button
  container.querySelector('#btn-create-event')?.addEventListener('click', () => {
    openCreateEventModal();
  });

  container.querySelector('#btn-add-filter-events')?.addEventListener('click', () => {
    showToast('Event filter query panel active', 'info');
  });

  // Filter input
  const searchInput = container.querySelector('#search-events-input');
  searchInput?.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    const rows = container.querySelectorAll('#events-table-body tr');
    rows.forEach(r => {
      const txt = r.textContent.toLowerCase();
      r.style.display = txt.includes(q) ? '' : 'none';
    });
  });
}

function renderEventsBarChart(container) {
  if (!container) return;
  const numBars = 30;
  const barData = [];
  for (let i = 0; i < numBars; i++) {
    const h = 25 + Math.sin(i * 0.4) * 15 + Math.random() * 25 + (i > 18 && i < 26 ? 35 : 10);
    barData.push(Math.round(h));
  }

  const w = 1000;
  const h = 180;
  const padX = 40;
  const padY = 25;
  const barWidth = 14;
  const gap = (w - padX * 2 - (numBars * barWidth)) / (numBars - 1);

  let barsSvg = '';
  barData.forEach((val, i) => {
    const x = padX + i * (barWidth + gap);
    const bh = (val / 110) * (h - padY * 2);
    const y = h - padY - bh;
    const isTarget = (i === 22); // Sep 28 bar
    const color = isTarget ? '#3b82f6' : 'rgba(37, 99, 235, 0.65)';
    barsSvg += `<rect x="${x}" y="${y}" width="${barWidth}" height="${bh}" rx="2" fill="${color}" style="transition:fill 0.2s; cursor:pointer;" />`;
  });

  // X Axis Dates
  const axisDates = ["Sep 10", "Sep 13", "Sep 16", "Sep 19", "Sep 22", "Sep 25", "Sep 28", "Oct 1", "Oct 4", "Oct 7", "Oct 10"];
  const xLabels = axisDates.map((d, i) => {
    const x = padX + (i / (axisDates.length - 1)) * (w - padX * 2);
    return `<text x="${x}" y="${h - 4}" fill="#64748b" font-size="11" text-anchor="middle" font-family="Inter, sans-serif">${d}</text>`;
  }).join('');

  // Tooltip coordinates at Sep 28
  const targetX = padX + 22 * (barWidth + gap);

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width: 100%; height: 100%; display: block;">
      <!-- Grid lines -->
      <line x1="${padX}" y1="${h - padY}" x2="${w - padX}" y2="${h - padY}" stroke="rgba(255,255,255,0.08)"/>
      <line x1="${padX}" y1="${(h - padY)*0.66}" x2="${w - padX}" y2="${(h - padY)*0.66}" stroke="rgba(255,255,255,0.04)" stroke-dasharray="3 3"/>
      <line x1="${padX}" y1="${(h - padY)*0.33}" x2="${w - padX}" y2="${(h - padY)*0.33}" stroke="rgba(255,255,255,0.04)" stroke-dasharray="3 3"/>

      <!-- Bars -->
      ${barsSvg}

      <!-- Axis Labels -->
      ${xLabels}
    </svg>

    <!-- Floating Interactive Tooltip matching Screen 2 -->
    <div style="position:absolute; left:calc(74% - 75px); top:20px; width:150px; background:rgba(10,14,24,0.95); border:1px solid rgba(255,255,255,0.14); border-radius:8px; padding:8px 10px; font-size:0.7rem; box-shadow:0 8px 24px rgba(0,0,0,0.7); backdrop-filter:blur(10px); pointer-events:none;">
      <div style="color:#94a3b8; font-weight:600; margin-bottom:4px; font-size:0.68rem;">Sep 28, 2026</div>
      <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
        <span style="color:#cbd5e1;">• Total Events</span>
        <strong style="color:#ffffff;">5,420</strong>
      </div>
      <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
        <span style="color:#cbd5e1;">• Unique Users</span>
        <strong style="color:#ffffff;">3,120</strong>
      </div>
      <div style="display:flex; justify-content:space-between;">
        <span style="color:#cbd5e1;">• Event Value</span>
        <strong style="color:#ffffff;">2.4K</strong>
      </div>
    </div>
  `;
}
