/**
 * KEEL UX Analyst - 5. User Journeys View
 * Exact visual replication of Screen 5 in reference image.
 */

import { state } from '../state.js';

export function renderJourneys(container) {
  const j = state.journeys;
  const d = j.activeDetail;

  container.innerHTML = `
    <!-- Top Header Strip -->
    <div class="view-header-row">
      <div class="view-header-titles">
        <h1 class="view-title">User Journeys</h1>
        <p class="view-subtitle">Visualize how users navigate through your product.</p>
      </div>

      <div class="view-header-controls">
        <div class="select-pill-wrapper">
          <select class="custom-select-pill">
            <option>All Users</option>
            <option>New Users</option>
            <option>Active Users</option>
          </select>
        </div>

        <div class="select-pill-wrapper">
          <select class="custom-select-pill">
            <option>All Devices</option>
            <option>Mobile</option>
            <option>Desktop</option>
          </select>
        </div>

        <div class="select-pill-wrapper">
          <select class="custom-select-pill">
            <option>Last 30 days</option>
            <option>Last 6 months</option>
            <option>Last 1 year</option>
          </select>
        </div>

        <button class="btn btn-secondary btn-sm">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/>
          </svg>
          Compare
        </button>
      </div>
    </div>

    <!-- Journeys Layout -->
    <div class="journeys-layout">
      <!-- Left Journeys List -->
      <div class="vertical-subnav">
        <div style="font-size: 11px; font-weight: 600; color: #64748b; padding: 4px 8px; text-transform: uppercase;">Journeys</div>
        ${j.list.map(item => `
          <div class="vert-nav-item ${j.activeJourneyId === item.id ? 'active' : ''}" data-id="${item.id}" style="cursor: pointer;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="${j.activeJourneyId === item.id ? '#38bdf8' : '#94a3b8'}" stroke-width="2">
                <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
              </svg>
              <div>
                <div style="font-size: 11.5px; font-weight: 500; color: #ffffff;">${item.name}</div>
                <div style="font-size: 10px; color: #64748b;">${item.share}</div>
              </div>
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Right Detail Panel -->
      <div class="dashboard-panel">
        <!-- Journey Title & Metrics Header -->
        <div class="panel-header">
          <div>
            <div style="font-size: 14px; font-weight: 700; color: #ffffff; display: flex; align-items: center; gap: 10px;">
              ${d.name}
              <span style="font-size: 11px; font-weight: 400; color: #64748b;">${d.usersShare}</span>
              <span style="font-size: 11px; font-weight: 400; color: #64748b;">Avg completion time: <strong style="color: #cbd5e1;">${d.avgTime}</strong></span>
              <span style="font-size: 11px; font-weight: 400; color: #64748b;">Drop-off rate: <strong style="color: #f43f5e;">${d.dropOff}</strong></span>
            </div>
          </div>

          <div style="display: flex; gap: 6px;">
            <button class="btn btn-primary btn-sm btn-pill" id="viewModeFlowBtn">Flow Journey</button>
            <button class="btn btn-secondary btn-sm btn-pill" id="viewModePathBtn">Path View</button>
          </div>
        </div>

        <!-- 5 Funnel Stage Cards -->
        <div class="journey-funnel-pipeline">
          <div class="journey-step-card">
            <div class="step-card-name">Landing Page</div>
            <div class="step-card-users">12,482</div>
            <div class="step-dropoff-badge" style="color: #10b981;">100%</div>
          </div>

          <div class="journey-step-card">
            <div class="step-card-name">Sign Up</div>
            <div class="step-card-users">7,620</div>
            <div class="step-dropoff-badge">-39%</div>
          </div>

          <div class="journey-step-card">
            <div class="step-card-name">Verify Email</div>
            <div class="step-card-users">5,840</div>
            <div class="step-dropoff-badge">-23%</div>
          </div>

          <div class="journey-step-card">
            <div class="step-card-name">Complete Profile</div>
            <div class="step-card-users">4,210</div>
            <div class="step-dropoff-badge">-28%</div>
          </div>

          <div class="journey-step-card">
            <div class="step-card-name">First Feature</div>
            <div class="step-card-users">3,520</div>
            <div class="step-dropoff-badge">-16%</div>
          </div>
        </div>

        <!-- Step Analysis Table -->
        <div style="font-size: 12.5px; font-weight: 600; color: #ffffff; margin: 16px 0 8px;">Step Analysis</div>
        <table class="clean-data-table">
          <thead>
            <tr>
              <th>Step</th>
              <th>Users</th>
              <th>Conversion Rate</th>
              <th>Drop-off</th>
              <th>Avg. Time</th>
              <th>Top Issues</th>
            </tr>
          </thead>
          <tbody>
            ${d.steps.map((st, i) => `
              <tr>
                <td><span class="table-issue-name">${i + 1}. ${st.name}</span></td>
                <td>${st.users}</td>
                <td><span style="color: ${st.conv === '100%' ? '#10b981' : '#cbd5e1'}; font-weight: 500;">${st.conv}</span></td>
                <td><span style="color: ${st.drop === '-' ? '#64748b' : '#f43f5e'}; font-weight: 600;">${st.drop}</span></td>
                <td>${st.time}</td>
                <td><span style="color: ${st.issues === '-' ? '#64748b' : '#f59e0b'};">${st.issues}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  // Switch Journey
  container.querySelectorAll('.vertical-subnav .vert-nav-item').forEach(item => {
    item.addEventListener('click', () => {
      j.activeJourneyId = item.dataset.id;
      renderJourneys(container);
    });
  });

  // Toggle View Mode Buttons
  const flowBtn = container.querySelector('#viewModeFlowBtn');
  const pathBtn = container.querySelector('#viewModePathBtn');

  flowBtn?.addEventListener('click', () => {
    flowBtn.className = 'btn btn-primary btn-sm btn-pill';
    pathBtn.className = 'btn btn-secondary btn-sm btn-pill';
  });

  pathBtn?.addEventListener('click', () => {
    pathBtn.className = 'btn btn-primary btn-sm btn-pill';
    flowBtn.className = 'btn btn-secondary btn-sm btn-pill';
  });
}
