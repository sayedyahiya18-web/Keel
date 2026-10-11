import { appState } from '../state.js';
import { showToast } from '../components/toast.js';

export function renderUsersView(container) {
  const users = [
    { name: "Yahya Khadni", email: "yahya@example.com", signup: "Sep 18, 2026", active: "2 min ago", sessions: 24, country: "India", status: "Active" },
    { name: "Aarav Mehta", email: "aarav@example.com", signup: "Sep 10, 2026", active: "12 min ago", sessions: 18, country: "India", status: "Active" },
    { name: "Priya Sharma", email: "priya@example.com", signup: "Sep 3, 2026", active: "1 hour ago", sessions: 11, country: "India", status: "Active" },
    { name: "Rohan Kulkarni", email: "rohan@example.com", signup: "Aug 28, 2026", active: "2 hours ago", sessions: 9, country: "India", status: "Active" },
    { name: "Sneha Nair", email: "sneha@example.com", signup: "Aug 25, 2026", active: "3 hours ago", sessions: 7, country: "India", status: "Inactive" }
  ];

  const html = `
    <!-- Screen 3: Users Header -->
    <div class="view-header">
      <div class="view-titles">
        <h1 class="view-title">Users</h1>
        <p class="view-subtitle">Understand your users and their behaviour.</p>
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
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
          </div>
          <div class="kpi-meta">
            <span class="kpi-label">Active Users</span>
            <div class="kpi-val">7,620</div>
          </div>
        </div>
        <span class="kpi-badge">+8%</span>
      </div>

      <div class="kpi-card">
        <div class="kpi-left-group">
          <div class="kpi-icon-box">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
          </div>
          <div class="kpi-meta">
            <span class="kpi-label">New Users</span>
            <div class="kpi-val">4,210</div>
          </div>
        </div>
        <span class="kpi-badge">+18%</span>
      </div>

      <div class="kpi-card">
        <div class="kpi-left-group">
          <div class="kpi-icon-box">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/></svg>
          </div>
          <div class="kpi-meta">
            <span class="kpi-label">Returning Users</span>
            <div class="kpi-val">8,272</div>
          </div>
        </div>
        <span class="kpi-badge">+5%</span>
      </div>
    </div>

    <!-- Filter Bar + Table Panel -->
    <div class="dash-card">
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 0.75rem; gap:0.5rem; flex-wrap:wrap;">
        <div class="search-input-box" style="width: 220px;">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" id="users-search-input" placeholder="Search Users..." style="width:100%;" />
        </div>

        <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap;">
          <select class="select-control" id="users-filter-type">
            <option value="All Users" selected>All Users</option>
            <option value="Active Users">Active Users</option>
            <option value="New Users">New Users</option>
          </select>
          <select class="select-control" id="users-filter-segments">
            <option value="All Segments" selected>All Segments</option>
            <option value="High Intent">High Intent</option>
            <option value="Power Users">Power Users</option>
          </select>
          <select class="select-control" id="users-filter-devices">
            <option value="All Devices" selected>All Devices</option>
            <option value="Desktop">Desktop</option>
            <option value="Mobile">Mobile</option>
          </select>
          <button class="btn btn-secondary" id="btn-add-filter-users">
            + Add Filter
          </button>
          <button class="btn btn-secondary" id="btn-export-users" title="Export users list">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Export
          </button>
        </div>
      </div>

      <div class="data-table-container">
        <table class="app-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Signup Date</th>
              <th>Last Active</th>
              <th>Sessions</th>
              <th>Country</th>
              <th>Status</th>
              <th style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody id="users-table-body">
            ${users.map(u => `
              <tr>
                <td>
                  <div style="display:flex; align-items:center; gap:0.55rem;">
                    <div style="width:24px; height:24px; border-radius:50%; background:rgba(59,130,246,0.18); color:#60a5fa; font-size:0.68rem; font-weight:700; display:flex; align-items:center; justify-content:center;">
                      ${u.name.charAt(0)}
                    </div>
                    <span style="font-weight:600; color:#fff;">${u.name}</span>
                  </div>
                </td>
                <td style="color:#94a3b8;">${u.email}</td>
                <td>${u.signup}</td>
                <td>${u.active}</td>
                <td style="font-family:var(--font-mono);">${u.sessions}</td>
                <td>${u.country}</td>
                <td>
                  <span class="badge-pill ${u.status.toLowerCase()}">${u.status}</span>
                </td>
                <td style="text-align:right;">
                  <span class="card-actions-menu">•••</span>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <!-- Pagination matching Screen 3 -->
      <div class="table-pagination-row">
        <div class="pagination-controls">
          <button class="pag-btn">&lt;</button>
          <button class="pag-btn active">1</button>
          <button class="pag-btn">2</button>
          <button class="pag-btn">3</button>
          <span style="color:#64748b; font-size:0.75rem; padding:0 3px;">...</span>
          <button class="pag-btn">124</button>
          <button class="pag-btn">&gt;</button>
        </div>
        <select class="select-control" style="height:26px; font-size:0.7rem;">
          <option value="10" selected>10 / page</option>
          <option value="25">25 / page</option>
          <option value="50">50 / page</option>
        </select>
      </div>
    </div>
  `;

  container.innerHTML = html;

  // Filter input
  const searchInput = container.querySelector('#users-search-input');
  searchInput?.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    const rows = container.querySelectorAll('#users-table-body tr');
    rows.forEach(r => {
      const txt = r.textContent.toLowerCase();
      r.style.display = txt.includes(q) ? '' : 'none';
    });
  });

  container.querySelector('#btn-export-users')?.addEventListener('click', () => {
    showToast('Exporting 12,482 user records as CSV...', 'success');
  });
}
