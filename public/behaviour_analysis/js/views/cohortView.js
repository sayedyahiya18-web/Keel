import { appState } from '../state.js';
import { showToast } from '../components/toast.js';

export function renderCohortView(container) {
  const weeks = ["Week 0", "Week 1", "Week 2", "Week 3", "Week 4", "Week 5", "Week 6", "Week 7", "Week 8", "Week 9", "Week 10", "Week 11", "Week 12"];

  const rows = [
    { cohort: "Aug 16, 2026", vals: [100, 66, 54, 48, 42, 38, 34, 32, 30, 28, 24, 24, 22] },
    { cohort: "Aug 23, 2026", vals: [100, 64, 52, 46, 40, 36, 32, 30, 28, 25, 22, 20, 18] },
    { cohort: "Aug 30, 2026", vals: [100, 60, 44, 38, 34, 30, 28, 25, 22, 20, 18, 16, null] },
    { cohort: "Sep 6, 2026",  vals: [100, 58, 48, 42, 36, 32, 28, 24, 20, 18, 16, 14, 12] },
    { cohort: "Sep 13, 2026", vals: [100, 56, 44, 38, 34, 28, 24, 20, 16, 14, 12, 10, 8] },
    { cohort: "Sep 20, 2026", vals: [100, 54, 42, 36, 30, 24, 20, 16, 12, 10, 8, null, null] }
  ];

  const html = `
    <!-- Screen 6: Cohorts Header -->
    <div class="view-header">
      <div class="view-titles">
        <h1 class="view-title">Cohorts</h1>
        <p class="view-subtitle">Analyze user retention and behavior over time.</p>
      </div>

      <div class="view-controls">
        <select class="select-control" id="cohort-type-select">
          <option value="Signup Cohort" selected>Signup Cohort</option>
          <option value="Activation Cohort">Activation Cohort</option>
          <option value="First Payment Cohort">First Payment Cohort</option>
        </select>
        <select class="select-control" id="cohort-range-select">
          <option value="Last 12 weeks" selected>Last 12 weeks</option>
          <option value="Last 8 weeks">Last 8 weeks</option>
          <option value="Last 24 weeks">Last 24 weeks</option>
        </select>
        <button class="btn btn-secondary" id="btn-export-cohorts">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Export
        </button>
      </div>
    </div>

    <!-- Cohort Retention Matrix Grid -->
    <div class="dash-card">
      <div class="data-table-container">
        <table class="cohort-matrix-table">
          <thead>
            <tr>
              <th style="min-width: 100px;">Cohort</th>
              ${weeks.map(w => `<th>${w}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${rows.map(r => `
              <tr>
                <td>${r.cohort}</td>
                ${r.vals.map(v => {
                  if (v === null) return `<td><span style="color:#475569;">-</span></td>`;
                  const opacity = (v / 100) * 0.85;
                  const bg = `rgba(37, 99, 235, ${Math.max(opacity, 0.08)})`;
                  const color = v >= 50 ? '#ffffff' : '#cbd5e1';
                  return `
                    <td>
                      <div class="cohort-cell" style="background:${bg}; color:${color}; font-family:var(--font-mono);">
                        ${v}%
                      </div>
                    </td>
                  `;
                }).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.innerHTML = html;

  container.querySelector('#btn-export-cohorts')?.addEventListener('click', () => {
    showToast('Exporting 12-week Retention Cohort matrix as CSV...', 'success');
  });
}
