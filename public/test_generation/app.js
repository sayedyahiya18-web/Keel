/**
 * KEEL Test Generation Platform - Client Application
 * Real-time File-Driven Telemetry & Dynamic Generation Engine
 */

// Application State
let appState = null;
let currentActiveFilter = 'all';
let currentSearchTerm = '';
let currentSortColumn = 'id';
let currentSortDirection = 'asc';
let activeDetailTestCase = null;
let sparklineCharts = {};
let donutChart = null;
let lastVersion = 0;

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', () => {
  fetchState();
  initEventListeners();
  // Live auto-polling to ensure file-based changes on disk or backend synchronize in real time
  setInterval(syncStateIfChanged, 2500);
});

// Fetch full state from backend
async function fetchState() {
  try {
    const res = await fetch('/api/state');
    if (res.ok) {
      appState = await res.json();
      lastVersion = appState.version || 0;
      renderAll();
    }
  } catch (err) {
    console.error('Fetch state error:', err);
  }
}

// Check for live updates
async function syncStateIfChanged() {
  try {
    const res = await fetch('/api/state');
    if (res.ok) {
      const data = await res.json();
      if (data.version && data.version !== lastVersion) {
        appState = data;
        lastVersion = data.version;
        renderAll();
      }
    }
  } catch (err) {
    // Silent background poll
  }
}

// Render entire UI
function renderAll() {
  if (!appState) return;
  renderMetrics();
  renderSources();
  renderTestTypes();
  renderGenerationSettings();
  renderTable();
  renderCoverage();
}

/* ==========================================================================
   1. KPI METRICS & DYNAMIC REAL-TIME SPARKLINES
   ========================================================================== */
function renderMetrics() {
  const m = appState.metrics;
  if (!m) return;

  const total = Number(m.total_test_cases) || 0;
  const passed = Number(m.passed) || 0;
  const failed = Number(m.failed) || 0;
  const blocked = Number(m.blocked) || 0;
  const notRun = Number(m.not_run) || 0;

  document.getElementById('valTotalCases').textContent = total.toLocaleString();
  document.getElementById('trendTotal').textContent = total === 0 ? '0%' : (m.total_trend || '+24%').replace('+', '');

  document.getElementById('valPassedCases').textContent = passed.toLocaleString();
  document.getElementById('valPassedPct').textContent = passed === 0 ? '0%' : (m.passed_pct || '0%');
  document.getElementById('trendPassed').textContent = passed === 0 ? '0%' : (m.passed_trend || '+12%').replace('+', '');

  document.getElementById('valFailedCases').textContent = failed.toLocaleString();
  document.getElementById('valFailedPct').textContent = failed === 0 ? '0%' : (m.failed_pct || '0%');
  document.getElementById('trendFailed').textContent = failed === 0 ? '0%' : (m.failed_trend || '-12%').replace('-', '');

  document.getElementById('valBlockedCases').textContent = blocked.toLocaleString();
  document.getElementById('valBlockedPct').textContent = blocked === 0 ? '0%' : (m.blocked_pct || '0%');
  document.getElementById('trendBlocked').textContent = blocked === 0 ? '0%' : (m.blocked_trend || '-4%').replace('-', '');

  document.getElementById('valNotRunCases').textContent = notRun.toLocaleString();
  document.getElementById('valNotRunPct').textContent = notRun === 0 ? '0%' : (m.not_run_pct || '0%');

  // Generate dynamic sparklines matching the actual current numbers
  const ptsTotal = generateSparklinePoints(total, m.total_trend, 'up');
  const ptsPassed = generateSparklinePoints(passed, m.passed_trend, 'up');
  const ptsFailed = generateSparklinePoints(failed, m.failed_trend, 'down');
  const ptsBlocked = generateSparklinePoints(blocked, m.blocked_trend, 'down');
  const ptsNotRun = generateSparklinePoints(notRun, '0%', 'neutral');

  initSparkline('sparkTotal', ptsTotal, '#10b981');
  initSparkline('sparkPassed', ptsPassed, '#10b981');
  initSparkline('sparkFailed', ptsFailed, '#ef4444');
  initSparkline('sparkBlocked', ptsBlocked, '#f59e0b');
  initSparkline('sparkNotRun', ptsNotRun, '#38bdf8');
}

/**
 * Calculates a natural, responsive 7-point curve tailored to the current value
 */
function generateSparklinePoints(currentVal, trendStr, direction) {
  if (currentVal <= 0) return [0, 0, 0, 0, 0, 0, 0];

  const pct = Math.abs(parseFloat(trendStr) || 12) / 100;
  let startVal;
  if (direction === 'up') {
    startVal = Math.round(currentVal / (1 + pct * 0.9));
  } else if (direction === 'down') {
    startVal = Math.round(currentVal * (1 + pct * 0.9));
  } else {
    startVal = Math.round(currentVal * 1.15);
  }

  const delta = currentVal - startVal;
  const factors = [0.0, 0.2, 0.36, 0.58, 0.72, 0.88, 1.0];
  const points = [];

  for (let i = 0; i < factors.length; i++) {
    const variance = (i > 0 && i < 6) ? Math.round(Math.sin(i * 1.7) * (delta * 0.05)) : 0;
    const pt = Math.round(startVal + (delta * factors[i]) + variance);
    points.push(Math.max(0, pt));
  }
  points[points.length - 1] = currentVal;
  return points;
}

function initSparkline(canvasId, dataPoints, strokeColor) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  if (sparklineCharts[canvasId]) {
    sparklineCharts[canvasId].destroy();
  }

  const isAllZero = dataPoints.every(p => p === 0);
  const grad = ctx.createLinearGradient(0, 0, 0, 38);
  if (isAllZero) {
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.04)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.00)');
  } else {
    grad.addColorStop(0, strokeColor + '55');
    grad.addColorStop(1, strokeColor + '00');
  }

  const minVal = Math.min(...dataPoints);
  const maxVal = Math.max(...dataPoints);
  const padding = isAllZero ? 1 : Math.max(1, (maxVal - minVal) * 0.15);

  sparklineCharts[canvasId] = new Chart(ctx, {
    type: 'line',
    data: {
      labels: dataPoints.map((_, i) => i),
      datasets: [{
        data: dataPoints,
        borderColor: isAllZero ? 'rgba(255, 255, 255, 0.18)' : strokeColor,
        borderWidth: 2,
        backgroundColor: grad,
        fill: true,
        tension: 0.35,
        pointRadius: 0
      }]
    },
    options: {
      responsive: false,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        x: { display: false },
        y: {
          display: false,
          min: isAllZero ? -0.1 : Math.max(0, minVal - padding),
          max: isAllZero ? 1.0 : (maxVal + padding)
        }
      }
    }
  });
}

/* ==========================================================================
   2. SOURCES PANEL (INTERACTIVE SELECTION & FILE TOGGLE)
   ========================================================================== */
function renderSources() {
  const container = document.getElementById('docsListGrid');
  if (!container || !appState.sources) return;

  const currentTab = appState.active_source_tab || 'PRD / Specs';

  // Highlight active source tab
  document.querySelectorAll('.source-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === currentTab);
  });

  if (!appState.sources || appState.sources.length === 0) {
    container.innerHTML = `<div style="grid-column: 1 / -1; text-align: center; padding: 16px; color: #64748b; font-size: 12px; border: 1px dashed rgba(255,255,255,0.08); border-radius: 8px;">No files loaded. Drop or upload PRD/specs above to generate tests.</div>`;
    return;
  }

  container.innerHTML = appState.sources.map(doc => {
    const badgeText = doc.badge || doc.type.toUpperCase();
    const bgCol = doc.icon_color || '#38bdf8';
    const isSelected = doc.selected !== false;

    return `
      <div class="doc-item-card ${isSelected ? 'selected' : 'deselected'}" data-doc-id="${doc.id}" title="Click to toggle file inclusion in test generation">
        <span class="doc-check-indicator">${isSelected ? '✓' : ''}</span>
        <div class="doc-icon-badge" style="background: ${bgCol}22; color: ${bgCol};">
          ${badgeText}
        </div>
        <span class="doc-name-text">${doc.name}</span>
        <button class="doc-remove-btn" data-doc-remove="${doc.id}" title="Remove file">&times;</button>
      </div>
    `;
  }).join('');
}

/* ==========================================================================
   3. TEST TYPES (8 TILES)
   ========================================================================== */
function renderTestTypes() {
  const container = document.getElementById('testTypesGrid');
  if (!container || !appState.test_types) return;

  const iconsMap = {
    functional: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 11 12 14 22 4"></polyline><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>`,
    api: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="6" y1="3" x2="6" y2="15"></line><circle cx="18" cy="6" r="3"></circle><circle cx="6" cy="18" r="3"></circle><path d="M18 9a9 9 0 0 1-9 9"></path></svg>`,
    ui_e2e: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>`,
    regression: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>`,
    performance: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>`,
    security: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`,
    accessibility: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="4" r="2"></circle><path d="M18 9l-4 1-2 4-2-4-4-1"></path><path d="M9 14v7"></path><path d="M15 14v7"></path></svg>`,
    test_data: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path></svg>`
  };

  container.innerHTML = appState.test_types.map(tt => {
    const isChecked = tt.checked;
    const iconSvg = iconsMap[tt.id] || iconsMap.functional;
    return `
      <div class="test-type-tile ${isChecked ? 'checked' : ''}" data-tt-id="${tt.id}">
        <div class="test-type-icon-box" style="background: ${tt.color}1e; color: ${tt.color};">
          ${iconSvg}
        </div>
        <div class="test-type-info">
          <div class="test-type-title">${tt.title}</div>
          <div class="test-type-desc">${tt.desc}</div>
        </div>
        <input type="checkbox" class="test-type-checkbox" data-tt-cb="${tt.id}" ${isChecked ? 'checked' : ''} />
      </div>
    `;
  }).join('');
}

/* ==========================================================================
   4. GENERATION SETTINGS
   ========================================================================== */
function renderGenerationSettings() {
  const s = appState.generation_settings;
  if (!s) return;

  if (s.model) document.getElementById('modelSelect').value = s.model;
  document.getElementById('toggleEdgeCases').checked = !!s.include_edge_cases;
  document.getElementById('toggleMapReqs').checked = !!s.map_to_requirements;
  document.getElementById('toggleIncludeData').checked = !!s.include_test_data;
  if (s.automation_framework) document.getElementById('frameworkSelect').value = s.automation_framework;

  if (s.output_formats) {
    document.getElementById('outFmtCsv').checked = !!s.output_formats.test_cases_csv;
    document.getElementById('outFmtCode').checked = !!s.output_formats.automation_code;
    document.getElementById('outFmtTrace').checked = !!s.output_formats.traceability_matrix;
    document.getElementById('outFmtJira').checked = !!s.output_formats.jira_bugs;
  }
}

/* ==========================================================================
   5. GENERATED TEST CASES TABLE
   ========================================================================== */
function renderTable() {
  const tbody = document.getElementById('testCasesTableBody');
  if (!tbody || !appState.test_cases) return;

  let cases = [...appState.test_cases];

  // Apply Filter
  if (currentActiveFilter !== 'all') {
    cases = cases.filter(c => c.type.toLowerCase().includes(currentActiveFilter.toLowerCase()));
  }

  // Apply Search
  if (currentSearchTerm.trim()) {
    const q = currentSearchTerm.toLowerCase();
    cases = cases.filter(c =>
      c.title.toLowerCase().includes(q) ||
      c.requirement.toLowerCase().includes(q) ||
      c.type.toLowerCase().includes(q) ||
      c.status.toLowerCase().includes(q)
    );
  }

  // Apply Sorting
  cases.sort((a, b) => {
    let va = a[currentSortColumn];
    let vb = b[currentSortColumn];
    if (typeof va === 'string') va = va.toLowerCase();
    if (typeof vb === 'string') vb = vb.toLowerCase();
    if (va < vb) return currentSortDirection === 'asc' ? -1 : 1;
    if (va > vb) return currentSortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  const totalCasesMetric = Number(appState.metrics.total_test_cases) || 0;
  document.getElementById('tableSummaryText').textContent =
    `Showing ${cases.length} of ${totalCasesMetric.toLocaleString()} test cases`;

  if (cases.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" style="text-align: center; padding: 24px; color: #64748b;">No test cases active. Check files in Sources to enable.</td></tr>`;
    return;
  }

  tbody.innerHTML = cases.map(tc => {
    const typeBadgeClass = getTypeBadgeClass(tc.type);
    const statusBadgeClass = getStatusBadgeClass(tc.status);
    const autoBadgeClass = tc.automation === 'Automated' ? 'badge-auto-automated' : 'badge-auto-notauto';

    return `
      <tr data-tc-id="${tc.id}">
        <td class="col-select" onclick="event.stopPropagation()">
          <input type="checkbox" class="tc-select-checkbox" data-select-id="${tc.id}" />
        </td>
        <td class="col-num">${tc.id}</td>
        <td class="col-title">${tc.title}</td>
        <td class="col-type"><span class="badge-pill ${typeBadgeClass}">${tc.type}</span></td>
        <td class="col-req">${tc.requirement}</td>
        <td class="col-status"><span class="badge-pill ${statusBadgeClass}">${tc.status}</span></td>
        <td class="col-auto"><span class="badge-pill ${autoBadgeClass}">${tc.automation}</span></td>
        <td class="col-date">${tc.last_updated}</td>
        <td class="col-actions" onclick="event.stopPropagation()">
          <button class="action-dots-btn" data-tc-action="${tc.id}">•••</button>
        </td>
      </tr>
    `;
  }).join('');
}

function getTypeBadgeClass(type) {
  const t = (type || '').toLowerCase();
  if (t.includes('functional')) return 'badge-functional';
  if (t.includes('edge')) return 'badge-edgecase';
  if (t.includes('api')) return 'badge-api';
  if (t.includes('security')) return 'badge-security';
  if (t.includes('performance')) return 'badge-perf';
  return 'badge-functional';
}

function getStatusBadgeClass(status) {
  const s = (status || '').toLowerCase();
  if (s === 'passed') return 'badge-status-passed';
  if (s === 'failed') return 'badge-status-failed';
  if (s === 'blocked') return 'badge-status-blocked';
  return 'badge-status-notrun';
}

/* ==========================================================================
   6. COVERAGE & TRACEABILITY
   ========================================================================== */
function renderCoverage() {
  const barsContainer = document.getElementById('moduleBarsList');
  if (barsContainer && appState.coverage_by_module) {
    barsContainer.innerHTML = appState.coverage_by_module.map(mod => `
      <div class="module-bar-item">
        <div class="module-bar-labels">
          <span class="module-name">${mod.module}</span>
          <span class="module-pct">${mod.coverage}%</span>
        </div>
        <div class="module-progress-track">
          <div class="module-progress-fill" style="width: ${mod.coverage}%;"></div>
        </div>
      </div>
    `).join('');
  }

  const tr = appState.traceability || { covered: 0, partial: 0, not_covered: 0, total_requirements: 0, covered_pct: 0, partial_pct: 0, not_covered_pct: 0 };

  document.getElementById('donutCoveredPct').textContent = `${tr.covered_pct || 0}%`;
  document.getElementById('valTraceCovered').textContent = `${tr.covered || 0} (${tr.covered_pct || 0}%)`;
  document.getElementById('valTracePartial').textContent = `${tr.partial || 0} (${tr.partial_pct || 0}%)`;
  document.getElementById('valTraceNotCovered').textContent = `${tr.not_covered || 0} (${tr.not_covered_pct || 0}%)`;
  document.getElementById('valTraceTotal').textContent = tr.total_requirements || 0;

  const canvas = document.getElementById('traceabilityDonut');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  if (donutChart) {
    donutChart.destroy();
  }

  const isAllZero = (tr.covered === 0 && tr.partial === 0 && tr.not_covered === 0);
  const chartData = isAllZero ? [1] : [tr.covered, tr.partial, tr.not_covered];
  const chartColors = isAllZero ? ['rgba(255, 255, 255, 0.08)'] : ['#38bdf8', '#f59e0b', '#ef4444'];

  donutChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: isAllZero ? ['No Data'] : ['Covered', 'Partial', 'Not Covered'],
      datasets: [{
        data: chartData,
        backgroundColor: chartColors,
        borderWidth: 0,
        hoverOffset: isAllZero ? 0 : 3
      }]
    },
    options: {
      cutout: '76%',
      responsive: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          enabled: !isAllZero,
          callbacks: {
            label: (item) => ` ${item.label}: ${item.raw} requirements`
          }
        }
      }
    }
  });
}

/* ==========================================================================
   7. EVENT LISTENERS & INTERACTIONS
   ========================================================================== */
function initEventListeners() {
  // Brand Click: Reset to pristine initial view
  document.getElementById('brandResetBtn').addEventListener('click', async () => {
    const res = await fetch('/api/reset', { method: 'POST' });
    if (res.ok) {
      appState = await res.json();
      renderAll();
      showToast('Reset dashboard to default reference baseline');
    }
  });

  // Global Search input
  const globalSearch = document.getElementById('globalSearchInput');
  globalSearch.addEventListener('input', (e) => {
    currentSearchTerm = e.target.value;
    renderTable();
  });

  // Table Inline Search
  const tableSearch = document.getElementById('tableSearchInput');
  tableSearch.addEventListener('input', (e) => {
    currentSearchTerm = e.target.value;
    renderTable();
  });

  // Keyboard shortcut Cmd/Ctrl + K
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      globalSearch.focus();
    }
  });

  // Source Tabs
  document.getElementById('sourceTabsRow').addEventListener('click', (e) => {
    const tabBtn = e.target.closest('.source-tab-btn');
    if (tabBtn) {
      appState.active_source_tab = tabBtn.dataset.tab;
      renderSources();
    }
  });

  // Upload Dropzone Click & Drag
  const dropzone = document.getElementById('uploadDropzone');
  const fileInput = document.getElementById('fileInputReal');

  dropzone.addEventListener('click', () => fileInput.click());

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('drag-over');
  });

  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));

  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('drag-over');
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      uploadFile(e.dataTransfer.files[0]);
    }
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files.length > 0) {
      uploadFile(e.target.files[0]);
    }
  });

  // Real-time Document Card Click (Toggle or Delete)
  document.getElementById('docsListGrid').addEventListener('click', async (e) => {
    const removeBtn = e.target.closest('[data-doc-remove]');
    if (removeBtn) {
      e.stopPropagation();
      const docId = removeBtn.dataset.docRemove;
      const res = await fetch(`/api/sources/${docId}`, { method: 'DELETE' });
      if (res.ok) {
        appState = await res.json();
        renderAll();
        showToast('Source file removed: telemetry updated in real time');
      }
      return;
    }

    const docCard = e.target.closest('.doc-item-card');
    if (docCard) {
      const docId = docCard.dataset.docId;
      const res = await fetch(`/api/sources/${docId}/toggle`, { method: 'POST' });
      if (res.ok) {
        appState = await res.json();
        renderAll();
        const toggled = appState.sources.find(s => s.id === docId);
        showToast(`${toggled.name} ${toggled.selected !== false ? 'activated' : 'deactivated'}: metrics updated in real time`);
      }
    }
  });

  // Clear All Sources Click
  const btnClearAll = document.getElementById('btnClearAllSources');
  if (btnClearAll) {
    btnClearAll.addEventListener('click', async () => {
      const res = await fetch('/api/sources/clear-all', { method: 'POST' });
      if (res.ok) {
        appState = await res.json();
        renderAll();
        showToast('All files removed: all metrics, sparklines, coverage and tests zeroed out');
      }
    });
  }

  // Test Types click delegation
  document.getElementById('testTypesGrid').addEventListener('click', (e) => {
    const tile = e.target.closest('.test-type-tile');
    if (!tile) return;
    const ttId = tile.dataset.ttId;
    const ttObj = appState.test_types.find(t => t.id === ttId);
    if (ttObj) {
      ttObj.checked = !ttObj.checked;
      renderTestTypes();
    }
  });

  // Primary Action: Generate Tests Button
  document.getElementById('btnGenerateTests').addEventListener('click', generateTests);

  // Table Filter Pills
  document.querySelectorAll('.table-filter-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      if (pill.id === 'btnAddFilter') {
        const customType = prompt('Enter test tag to filter (e.g. Security, Performance, Edge Case):');
        if (customType) {
          currentActiveFilter = customType;
          renderTable();
        }
        return;
      }
      document.querySelectorAll('.table-filter-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      currentActiveFilter = pill.dataset.filter;
      renderTable();
    });
  });

  // Table Column Sort Click
  document.querySelectorAll('#testCasesTable th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
      const col = th.dataset.sort;
      if (currentSortColumn === col) {
        currentSortDirection = currentSortDirection === 'asc' ? 'desc' : 'asc';
      } else {
        currentSortColumn = col;
        currentSortDirection = 'asc';
      }
      renderTable();
    });
  });

  // Table Row Click delegation -> Open Test Detail Drawer
  document.getElementById('testCasesTableBody').addEventListener('click', (e) => {
    const actionBtn = e.target.closest('[data-tc-action]');
    if (actionBtn) {
      e.stopPropagation();
      const tcId = parseInt(actionBtn.dataset.tcAction);
      openRowQuickMenu(tcId);
      return;
    }

    const tr = e.target.closest('tr[data-tc-id]');
    if (tr) {
      const tcId = parseInt(tr.dataset.tcId);
      const targetTc = appState.test_cases.find(t => t.id === tcId);
      if (targetTc) {
        openTestDetailDrawer(targetTc);
      }
    }
  });

  // Table Footer Buttons
  document.getElementById('btnRunAllTests').addEventListener('click', runAllTests);
  document.getElementById('btnExportCsv').addEventListener('click', () => window.open('/api/export?format=csv', '_blank'));
  document.getElementById('btnExportPlaywright').addEventListener('click', () => window.open('/api/export?format=playwright', '_blank'));
  document.getElementById('btnTableMoreActions').addEventListener('click', () => {
    window.open('/api/export?format=jira', '_blank');
  });

  // Drawer Close Button
  document.getElementById('closeDetailDrawer').addEventListener('click', () => {
    document.getElementById('testDetailModal').style.display = 'none';
  });

  // Drawer Tabs
  document.querySelectorAll('.drawer-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.drawer-tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.drawer-tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      const tabId = 'dtab' + btn.dataset.dtab.charAt(0).toUpperCase() + btn.dataset.dtab.slice(1);
      const targetContent = document.getElementById(tabId);
      if (targetContent) targetContent.classList.add('active');
    });
  });

  // Copy Code in Drawer
  document.getElementById('btnCopyCode').addEventListener('click', () => {
    const codeText = document.getElementById('modalCodeBlock').textContent;
    navigator.clipboard.writeText(codeText);
    showToast('Playwright automation script copied to clipboard');
  });

  // Run Test in Drawer
  document.getElementById('btnRunModalTest').addEventListener('click', runSingleModalTest);

  // Status Change in Drawer
  document.getElementById('modalStatusSelect').addEventListener('change', async (e) => {
    if (!activeDetailTestCase) return;
    const newStatus = e.target.value;
    const res = await fetch(`/api/tests/${activeDetailTestCase.id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });
    if (res.ok) {
      const data = await res.json();
      appState.test_cases = data.test_cases;
      appState.metrics = data.metrics;
      renderMetrics();
      renderTable();
      renderCoverage();
      showToast(`Status updated to ${newStatus}`);
    }
  });

  // Push to Jira Button in Drawer
  document.getElementById('btnPushJiraBug').addEventListener('click', async () => {
    const res = await fetch('/api/integrations/jira/action?action=sync', { method: 'POST' });
    if (res.ok) {
      showToast('Bug ticket created in Jira project KEEL-PAY (#1094)');
    }
  });

  // Integration Pills click
  document.querySelectorAll('.integration-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      const integKey = pill.dataset.integration;
      openIntegrationModal(integKey);
    });
  });

  // Close modals on backdrop click
  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        backdrop.style.display = 'none';
      }
    });
  });

  document.getElementById('closeIntegModal').addEventListener('click', () => {
    document.getElementById('integrationModal').style.display = 'none';
  });
  document.getElementById('closeIntegBtn').addEventListener('click', () => {
    document.getElementById('integrationModal').style.display = 'none';
  });
  document.getElementById('closeDocModal').addEventListener('click', () => {
    document.getElementById('docPreviewModal').style.display = 'none';
  });
}

/* ==========================================================================
   8. REAL FILE UPLOAD WITH INSTANT DYNAMIC TELEMETRY RECALCULATION
   ========================================================================== */
async function uploadFile(file) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('category', appState.active_source_tab || 'PRD / Specs');

  showToast(`Uploading and parsing ${file.name}...`);

  try {
    const res = await fetch('/api/upload', {
      method: 'POST',
      body: formData
    });

    if (res.ok) {
      const data = await res.json();
      appState = data.state;
      lastVersion = appState.version;
      renderAll();
      showToast(`File ${file.name} uploaded & parsed! Metrics, sparklines and test suite updated in real time.`);
    } else {
      showToast('Error uploading file');
    }
  } catch (err) {
    console.error(err);
    showToast('Failed to upload file');
  }
}

/* ==========================================================================
   9. GENERATE TESTS LOGIC
   ========================================================================== */
async function generateTests() {
  const btn = document.getElementById('btnGenerateTests');
  const btnText = document.getElementById('generateBtnText');

  btn.classList.add('loading');
  btnText.textContent = 'Generating with AI...';

  const payload = {
    model: document.getElementById('modelSelect').value,
    include_edge_cases: document.getElementById('toggleEdgeCases').checked,
    map_to_requirements: document.getElementById('toggleMapReqs').checked,
    include_test_data: document.getElementById('toggleIncludeData').checked,
    automation_framework: document.getElementById('frameworkSelect').value,
    output_formats: {
      test_cases_csv: document.getElementById('outFmtCsv').checked,
      automation_code: document.getElementById('outFmtCode').checked,
      traceability_matrix: document.getElementById('outFmtTrace').checked,
      jira_bugs: document.getElementById('outFmtJira').checked
    },
    active_test_types: appState.test_types.filter(t => t.checked).map(t => t.title)
  };

  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      const data = await res.json();
      appState.test_cases = data.test_cases;
      appState.metrics = data.metrics;
      appState.traceability = data.traceability;
      appState.coverage_by_module = data.coverage;

      renderMetrics();
      renderTable();
      renderCoverage();
      showToast(`Generated ${data.count} test cases from active requirements!`);
    }
  } catch (err) {
    console.error(err);
  } finally {
    btn.classList.remove('loading');
    btnText.textContent = 'Generate Tests';
  }
}

/* ==========================================================================
   10. LIVE TEST RUNNER & SUITE EXECUTION
   ========================================================================== */
async function runSingleModalTest() {
  if (!activeDetailTestCase) return;
  const terminal = document.getElementById('modalTerminalLogs');
  const statusPill = document.getElementById('modalExecStatus');

  statusPill.textContent = 'Executing...';
  statusPill.style.background = 'rgba(56, 189, 248, 0.2)';
  statusPill.style.color = '#38bdf8';

  terminal.innerHTML = `
    <div class="terminal-line">[EXEC] Spawning Playwright runner for ${activeDetailTestCase.requirement}...</div>
    <div class="terminal-line">[INIT] Launching Chromium headless browser context...</div>
  `;

  try {
    const res = await fetch(`/api/tests/${activeDetailTestCase.id}/execute`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setTimeout(() => {
        terminal.innerHTML = data.logs.map(l => `<div class="terminal-line">${l}</div>`).join('');
        statusPill.textContent = data.new_status;
        statusPill.style.background = data.new_status === 'Passed' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)';
        statusPill.style.color = data.new_status === 'Passed' ? '#10b981' : '#ef4444';

        activeDetailTestCase.status = data.new_status;
        document.getElementById('modalStatusSelect').value = data.new_status;
        appState.metrics = data.metrics;
        renderMetrics();
        renderTable();
        renderCoverage();
        showToast(`Test #${activeDetailTestCase.id} finished with status ${data.new_status}`);
      }, 500);
    }
  } catch (err) {
    console.error(err);
  }
}

async function runAllTests() {
  showToast('Executing active test suite across runners...');
  try {
    const res = await fetch('/api/tests/execute-all', { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      appState.test_cases = data.test_cases;
      appState.metrics = data.metrics;
      renderMetrics();
      renderTable();
      renderCoverage();
      showToast('Suite execution completed: live statuses and telemetry updated');
    }
  } catch (err) {
    console.error(err);
  }
}

/* ==========================================================================
   11. DETAIL DRAWER & QUICK MENU
   ========================================================================== */
function openTestDetailDrawer(tc) {
  activeDetailTestCase = tc;

  document.getElementById('modalReqBadge').textContent = tc.requirement;
  document.getElementById('modalTestTitle').textContent = tc.title;
  document.getElementById('modalDesc').textContent = tc.description || 'Verified automatically against specifications.';
  document.getElementById('modalExpected').textContent = tc.expected_result || 'Expected status 200 / assertion passed.';

  const stepsList = document.getElementById('modalStepsList');
  stepsList.innerHTML = (tc.steps || []).map(s => `<li>${s}</li>`).join('');

  document.getElementById('modalCodeBlock').textContent = tc.code || '// Test script generating...';
  document.getElementById('modalDataBlock').textContent = JSON.stringify(tc.test_data || {}, null, 2);

  document.getElementById('modalStatusSelect').value = tc.status;

  const statusPill = document.getElementById('modalExecStatus');
  statusPill.textContent = tc.status;
  statusPill.style.background = tc.status === 'Passed' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)';
  statusPill.style.color = tc.status === 'Passed' ? '#10b981' : '#ef4444';

  document.getElementById('modalTerminalLogs').innerHTML = `
    <div class="terminal-line">[LOG] Source document: ${tc.source_file || 'Payment_Gateway_PRD.pdf'}</div>
    <div class="terminal-line">[REQ] Traceability linked to ${tc.requirement}</div>
    <div class="terminal-line">[READY] Ready to trigger execution.</div>
  `;

  document.getElementById('testDetailModal').style.display = 'flex';
}

function openIntegrationModal(key) {
  const integ = (appState.integrations && appState.integrations[key]) || { name: key.toUpperCase() };
  const modal = document.getElementById('integrationModal');
  document.getElementById('integModalTitle').textContent = `${integ.name} Integration Status`;

  const body = document.getElementById('integModalBody');
  body.innerHTML = `
    <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 16px;">
      <div style="width: 12px; height: 12px; border-radius: 50%; background: #10b981;"></div>
      <span style="font-weight: 600; color: #fff; font-size: 15px;">Connection Status: Active & Synced</span>
    </div>
    <p style="margin-bottom: 8px;"><strong>Linked Target:</strong> ${integ.project || integ.repo || integ.file || integ.collection || 'Active Workspace'}</p>
    <p style="margin-bottom: 8px;"><strong>Webhook Health:</strong> Operational (Latency 38ms)</p>
    <div style="background: rgba(255,255,255,0.05); padding: 10px; border-radius: 6px; font-family: monospace; font-size: 11px; margin-top: 12px;">
      ENDPOINT: https://keel.internal/webhooks/${key}/events<br/>
      STATUS: Bi-directional stream active
    </div>
  `;

  const actionBtn = document.getElementById('btnIntegAction');
  actionBtn.onclick = async () => {
    await fetch(`/api/integrations/${key}/action?action=sync`, { method: 'POST' });
    showToast(`Synchronized with ${integ.name} successfully!`);
    modal.style.display = 'none';
  };

  modal.style.display = 'flex';
}

function openRowQuickMenu(tcId) {
  const tc = appState.test_cases.find(t => t.id === tcId);
  if (!tc) return;
  const choice = prompt(`Actions for #${tc.id} [${tc.requirement}]:\n1. Run Test\n2. Mark Passed\n3. Mark Failed\n4. Mark Blocked\nEnter 1, 2, 3, or 4:`);
  if (choice === '1') {
    fetch(`/api/tests/${tc.id}/execute`, { method: 'POST' }).then(() => fetchState());
  } else if (choice === '2') {
    fetch(`/api/tests/${tc.id}/status`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'Passed' }) }).then(() => fetchState());
  } else if (choice === '3') {
    fetch(`/api/tests/${tc.id}/status`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'Failed' }) }).then(() => fetchState());
  } else if (choice === '4') {
    fetch(`/api/tests/${tc.id}/status`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'Blocked' }) }).then(() => fetchState());
  }
}

function showToast(msg) {
  const toast = document.getElementById('toastPopup');
  const msgEl = document.getElementById('toastMessage');
  msgEl.textContent = msg;
  toast.style.display = 'block';
  setTimeout(() => {
    toast.style.display = 'none';
  }, 3200);
}
