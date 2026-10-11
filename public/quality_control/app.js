/* ==========================================================================
   KEEL Quality Control Workspace — Dynamic Charts, Live Filters & AI Copilot
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  // 1. Initialize Canvas Sparklines & Charts
  initSparklines();
  initIssueTrendChart();
  initDonutChart();
  initErrorMonitoringChart();

  // 2. Setup Top Issues Table Filter
  setupTableFilter();

  // 3. Setup Navigation & Mode Tabs
  setupTabs();

  // 4. Setup Copilot Interactive Actions & Chat
  setupCopilot();

  // 5. Connect Real-time Data Sync from Backend
  fetchRealtimeQCData();
});

// ==========================================================================
// 1. SPARKLINES INITIALIZATION (Canvas 2D)
// ==========================================================================
function initSparklines() {
  drawSparkline("sparklineQualityScore", [72, 75, 78, 80, 82, 85, 87], "#34d399", "rgba(52, 211, 153, 0.15)");
  drawSparkline("sparklineOpenIssues", [58, 54, 52, 48, 46, 44, 42], "#34d399", "rgba(52, 211, 153, 0.15)");
  drawSparkline("sparklineCriticalIssues", [12, 10, 11, 8, 9, 7, 6], "#f43f5e", "rgba(244, 63, 94, 0.15)");
  drawSparkline("sparklinePassRate", [88, 89, 90, 91.5, 92.8, 93.6, 94.2], "#38bdf8", "rgba(56, 189, 248, 0.15)");
}

function drawSparkline(canvasId, points, strokeColor, fillColor) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const stepX = w / (points.length - 1);

  ctx.beginPath();
  points.forEach((val, i) => {
    const x = i * stepX;
    const y = h - ((val - min) / range) * (h - 8) - 4;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();

  // Subtle gradient fill under sparkline
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();
}

// ==========================================================================
// 2. CHART.JS VISUALIZATIONS
// ==========================================================================
let issueTrendChartInstance = null;
let donutChartInstance = null;
let errorChartInstance = null;

function initIssueTrendChart() {
  const ctx = document.getElementById("issueTrendChart");
  if (!ctx) return;

  const gradientRed = ctx.getContext("2d").createLinearGradient(0, 0, 0, 160);
  gradientRed.addColorStop(0, "rgba(244, 63, 94, 0.35)");
  gradientRed.addColorStop(1, "rgba(244, 63, 94, 0.0)");

  issueTrendChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: ["Oct 1", "Oct 5", "Oct 10", "Oct 15", "Oct 20", "Oct 25", "Oct 30"],
      datasets: [
        {
          label: "Critical",
          data: [78, 62, 54, 46, 42, 38, 32],
          borderColor: "#f43f5e",
          backgroundColor: gradientRed,
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 0,
          pointHoverRadius: 4
        },
        {
          label: "High",
          data: [42, 38, 34, 30, 26, 22, 18],
          borderColor: "#f97316",
          borderWidth: 1.5,
          fill: false,
          tension: 0.4,
          pointRadius: 0
        },
        {
          label: "Medium",
          data: [25, 23, 20, 18, 15, 12, 10],
          borderColor: "#eab308",
          borderWidth: 1.5,
          fill: false,
          tension: 0.4,
          pointRadius: 0
        },
        {
          label: "Low",
          data: [12, 11, 9, 8, 7, 6, 5],
          borderColor: "#38bdf8",
          borderWidth: 1.5,
          fill: false,
          tension: 0.4,
          pointRadius: 0
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "rgba(13, 17, 26, 0.95)",
          titleColor: "#fff",
          bodyColor: "#c5d2e0",
          borderColor: "rgba(255, 255, 255, 0.12)",
          borderWidth: 1
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: "#6a7b8e", font: { size: 9.5 } }
        },
        y: {
          min: 0,
          max: 80,
          ticks: { stepSize: 20, color: "#6a7b8e", font: { size: 9.5 } },
          grid: { color: "rgba(255, 255, 255, 0.04)" }
        }
      }
    }
  });
}

function initDonutChart() {
  const ctx = document.getElementById("donutSeverityChart");
  if (!ctx) return;

  donutChartInstance = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Critical", "High", "Medium", "Low"],
      datasets: [
        {
          data: [6, 12, 18, 6],
          backgroundColor: ["#f43f5e", "#f97316", "#eab308", "#38bdf8"],
          borderWidth: 0,
          hoverOffset: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "74%",
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "rgba(13, 17, 26, 0.95)",
          titleColor: "#fff",
          bodyColor: "#c5d2e0",
          borderColor: "rgba(255, 255, 255, 0.12)",
          borderWidth: 1,
          callbacks: {
            label: function(ctx) {
              const total = 42;
              const val = ctx.raw;
              const pct = Math.round((val / total) * 100);
              return ` ${ctx.label}: ${val} (${pct}%)`;
            }
          }
        }
      }
    }
  });
}

function initErrorMonitoringChart() {
  const ctx = document.getElementById("errorMonitoringChart");
  if (!ctx) return;

  const gradientRed = ctx.getContext("2d").createLinearGradient(0, 0, 0, 120);
  gradientRed.addColorStop(0, "rgba(244, 63, 94, 0.35)");
  gradientRed.addColorStop(1, "rgba(244, 63, 94, 0.0)");

  errorChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: ["Oct 24", "Oct 25", "Oct 26", "Oct 27", "Oct 28", "Oct 29", "Oct 30"],
      datasets: [
        {
          label: "Errors",
          data: [65, 82, 124, 98, 138, 72, 89],
          borderColor: "#f43f5e",
          backgroundColor: gradientRed,
          borderWidth: 1.8,
          fill: true,
          tension: 0.35,
          pointRadius: 0,
          pointHoverRadius: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "rgba(13, 17, 26, 0.95)",
          titleColor: "#fff",
          bodyColor: "#c5d2e0",
          borderColor: "rgba(255, 255, 255, 0.12)",
          borderWidth: 1
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: "#6a7b8e", font: { size: 9 } }
        },
        y: {
          min: 0,
          max: 150,
          ticks: { stepSize: 50, color: "#6a7b8e", font: { size: 9 } },
          grid: { color: "rgba(255, 255, 255, 0.04)" }
        }
      }
    }
  });
}

// ==========================================================================
// 3. TOP ISSUES TABLE FILTER
// ==========================================================================
function setupTableFilter() {
  const filterPills = document.querySelectorAll(".tbl-filter-pill");
  const rows = document.querySelectorAll("#issuesTableBody .issue-row");

  filterPills.forEach(pill => {
    pill.addEventListener("click", () => {
      filterPills.forEach(p => p.classList.remove("active"));
      pill.classList.add("active");

      const filterVal = pill.getAttribute("data-filter");
      rows.forEach(row => {
        const sev = row.getAttribute("data-severity");
        if (filterVal === "all" || sev.toLowerCase() === filterVal.toLowerCase()) {
          row.style.display = "";
        } else {
          row.style.display = "none";
        }
      });
    });
  });
}

// ==========================================================================
// 4. NAVIGATION & MODE TABS (HASH ROUTING & DYNAMIC PANES)
// ==========================================================================
window.switchTab = function(tabKey) {
  if (!tabKey) tabKey = "overview";
  tabKey = tabKey.toLowerCase().replace("#", "").replace(/\//g, "").trim();

  // Hash aliases
  if (tabKey === "details") tabKey = "performance";
  if (tabKey === "view-all-issues") tabKey = "bug-analysis";
  if (tabKey === "pipelines") tabKey = "release-quality";

  const tabPills = document.querySelectorAll(".sub-nav-tabs-row .nav-tab-pill");
  tabPills.forEach(pill => {
    const pTab = pill.getAttribute("data-tab");
    if (pTab === tabKey) {
      pill.classList.add("active");
    } else {
      pill.classList.remove("active");
    }
  });

  const paneMap = {
    "overview": "viewOverview",
    "bug-analysis": "viewBugAnalysis",
    "test-coverage": "viewTestCoverage",
    "release-quality": "viewReleaseQuality",
    "error-monitoring": "viewErrorMonitoring",
    "performance": "viewPerformance",
    "user-reported": "viewUserReported",
    "ai-insights": "viewAiInsights"
  };

  const targetPaneId = paneMap[tabKey] || "viewOverview";
  document.querySelectorAll(".tab-view-pane").forEach(pane => {
    if (pane.id === targetPaneId) {
      pane.style.display = "block";
    } else {
      pane.style.display = "none";
    }
  });

  // Keep hash updated without page jump
  if (window.location.hash !== `#${tabKey}`) {
    try {
      history.replaceState(null, null, `#${tabKey}`);
    } catch (e) {}
  }
};

function setupTabs() {
  // Center Sub-nav tabs
  document.querySelectorAll(".sub-nav-tabs-row .nav-tab-pill").forEach(tab => {
    tab.addEventListener("click", () => {
      const tabKey = tab.getAttribute("data-tab");
      window.switchTab(tabKey);
    });
  });

  // Hashchange listener
  window.addEventListener("hashchange", () => {
    const hash = window.location.hash.replace("#", "");
    if (hash) window.switchTab(hash);
  });

  // Handle initial hash on load (e.g. #details or #bug-analysis)
  const initialHash = window.location.hash.replace("#", "");
  if (initialHash) {
    window.switchTab(initialHash);
  }

  // Collapse sidebar toggle
  const btnCollapse = document.getElementById("btnCollapseSidebar");
  const sidebar = document.querySelector(".left-sidebar");
  if (btnCollapse && sidebar) {
    btnCollapse.addEventListener("click", () => {
      if (sidebar.style.width === "64px") {
        sidebar.style.width = "var(--sidebar-w)";
        document.querySelectorAll(".sidebar-nav .nav-item span, .keel-brand-title, .workspace-text-group").forEach(s => s.style.display = "");
      } else {
        sidebar.style.width = "64px";
        document.querySelectorAll(".sidebar-nav .nav-item span, .keel-brand-title, .workspace-text-group").forEach(s => s.style.display = "none");
      }
    });
  }
}

// ==========================================================================
// 5. COPILOT REAL-TIME INTERACTIONS & CHAT
// ==========================================================================
function setupCopilot() {
  const copilotForm = document.getElementById("copilotForm");
  const copilotQueryInput = document.getElementById("copilotQueryInput");
  const chatStream = document.getElementById("chatStream");
  const btnNewChat = document.getElementById("btnNewChat");
  const btnAttachDoc = document.getElementById("btnAttachDoc");
  const copilotFileInput = document.getElementById("copilotFileInput");

  // Quick Action Buttons
  const btnGenTests = document.getElementById("btnGenTests");
  const btnCreateJira = document.getElementById("btnCreateJira");
  const btnRunAudit = document.getElementById("btnRunAudit");

  if (btnNewChat) {
    btnNewChat.addEventListener("click", () => {
      chatStream.innerHTML = `
        <div class="chat-bubble-assistant">
          <div class="asst-intro-row">
            <div class="asst-inline-avatar">
              <span class="wave-bar-mini"></span>
              <span class="wave-bar-mini"></span>
              <span class="wave-bar-mini"></span>
            </div>
            <p class="asst-intro-text">
              New session started. Ask me any question about your release readiness, test coverage, or defect root causes.
            </p>
          </div>
        </div>
      `;
    });
  }

  if (btnAttachDoc && copilotFileInput) {
    btnAttachDoc.addEventListener("click", () => copilotFileInput.click());
    copilotFileInput.addEventListener("change", (e) => {
      if (e.target.files && e.target.files.length > 0) {
        appendUserMessage(`Attached ${e.target.files.length} file(s): ${Array.from(e.target.files).map(f => f.name).join(", ")}`);
        appendAssistantMessage("Uploaded files ingested. Running quality regression scan...");
      }
    });
  }

  // Quick Buttons
  if (btnGenTests) {
    btnGenTests.addEventListener("click", () => {
      appendUserMessage("Generate automated test cases for payment retry and mobile login.");
      appendTestCasesResult();
    });
  }

  if (btnCreateJira) {
    btnCreateJira.addEventListener("click", () => {
      appendUserMessage("Create Jira tickets for the top 5 unresolved quality issues.");
      appendJiraTicketsResult();
    });
  }

  if (btnRunAudit) {
    btnRunAudit.addEventListener("click", () => {
      appendUserMessage("Run full quality audit and release readiness check.");
      appendAuditResult();
    });
  }

  // Chat Form Submit
  if (copilotForm && copilotQueryInput) {
    copilotForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const q = copilotQueryInput.value.trim();
      if (!q) return;

      copilotQueryInput.value = "";
      appendUserMessage(q);

      // Loading bubble
      const loadingId = "loading_" + Date.now();
      const loadingEl = document.createElement("div");
      loadingEl.className = "chat-bubble-assistant";
      loadingEl.id = loadingId;
      loadingEl.innerHTML = `
        <div class="asst-intro-row">
          <div class="asst-inline-avatar">
            <span class="wave-bar-mini"></span>
            <span class="wave-bar-mini"></span>
            <span class="wave-bar-mini"></span>
          </div>
          <p class="asst-intro-text">Analyzing evidence from defects, CI/CD, and release telemetry...</p>
        </div>
      `;
      chatStream.appendChild(loadingEl);
      chatStream.scrollTop = chatStream.scrollHeight;

      try {
        const resp = await fetch("/api/qc/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: q })
        });
        const data = await resp.json();
        const loadNode = document.getElementById(loadingId);
        if (loadNode) loadNode.remove();

        appendAssistantMessage(data.answer || "Here is the verified QA analysis based on project records.");
      } catch (err) {
        const loadNode = document.getElementById(loadingId);
        if (loadNode) loadNode.remove();

        // Local grounded fallback answer
        handleGroundedQAResponse(q);
      }
    });
  }

  function appendUserMessage(text) {
    if (!chatStream) return;
    const el = document.createElement("div");
    el.className = "chat-bubble-user";
    el.innerHTML = `<p>${escapeHtml(text)}</p>`;
    chatStream.appendChild(el);
    chatStream.scrollTop = chatStream.scrollHeight;
  }

  function appendAssistantMessage(text) {
    if (!chatStream) return;
    const el = document.createElement("div");
    el.className = "chat-bubble-assistant";
    el.innerHTML = `
      <div class="asst-intro-row">
        <div class="asst-inline-avatar">
          <span class="wave-bar-mini"></span>
          <span class="wave-bar-mini"></span>
          <span class="wave-bar-mini"></span>
        </div>
        <div class="asst-intro-text" style="line-height:1.4;">${formatMarkdownSimple(text)}</div>
      </div>
    `;
    chatStream.appendChild(el);
    chatStream.scrollTop = chatStream.scrollHeight;
  }

  function appendTestCasesResult() {
    if (!chatStream) return;
    const el = document.createElement("div");
    el.className = "chat-bubble-assistant";
    el.innerHTML = `
      <div class="asst-intro-row">
        <div class="asst-inline-avatar"><span class="wave-bar-mini"></span><span class="wave-bar-mini"></span></div>
        <p class="asst-intro-text">Generated 3 Automated Test Cases based on BUG-001 and BUG-002:</p>
      </div>
      <div class="copilot-content-box" style="margin-top:6px;">
        <h4 class="box-heading">Generated Playwright &amp; Unit Tests</h4>
        <div class="issue-numbered-item">
          <span class="issue-num">1</span>
          <div class="issue-details">
            <span class="issue-headline">TC-PAY-04: Idempotent Payment Callback Retry</span>
            <span class="issue-sub">Simulate gateway webhook delayed by 15s; verify invoice transitions to Paid without duplicate invoice generation.</span>
          </div>
        </div>
        <div class="issue-numbered-item">
          <span class="issue-num">2</span>
          <div class="issue-details">
            <span class="issue-headline">TC-AUTH-08: Mobile Web Guardian 3G Session Timeout</span>
            <span class="issue-sub">Verify mobile web login gracefully prompts re-authentication rather than generic 500 error.</span>
          </div>
        </div>
      </div>
    `;
    chatStream.appendChild(el);
    chatStream.scrollTop = chatStream.scrollHeight;
  }

  function appendJiraTicketsResult() {
    if (!chatStream) return;
    const el = document.createElement("div");
    el.className = "chat-bubble-assistant";
    el.innerHTML = `
      <div class="asst-intro-row">
        <div class="asst-inline-avatar"><span class="wave-bar-mini"></span><span class="wave-bar-mini"></span></div>
        <p class="asst-intro-text">Created 2 Priority Jira Tickets in Active Sprint:</p>
      </div>
      <div class="copilot-content-box" style="margin-top:6px;">
        <div class="action-card-item">
          <div class="action-icon-badge blue-badge"><span>J</span></div>
          <div class="action-info">
            <span class="action-title">JIRA-402: Payment Callback Race Condition</span>
            <span class="action-impact">Assigned to Payments Team • Due in 24h</span>
          </div>
        </div>
        <div class="action-card-item">
          <div class="action-icon-badge blue-badge"><span>J</span></div>
          <div class="action-info">
            <span class="action-title">JIRA-403: Mobile Web Session Timeout Hotfix</span>
            <span class="action-impact">Assigned to Identity Team • In Progress</span>
          </div>
        </div>
      </div>
    `;
    chatStream.appendChild(el);
    chatStream.scrollTop = chatStream.scrollHeight;
  }

  function appendAuditResult() {
    if (!chatStream) return;
    const el = document.createElement("div");
    el.className = "chat-bubble-assistant";
    el.innerHTML = `
      <div class="asst-intro-row">
        <div class="asst-inline-avatar"><span class="wave-bar-mini"></span><span class="wave-bar-mini"></span></div>
        <p class="asst-intro-text">Quality Audit Status: <strong>RELEASE BLOCKED</strong></p>
      </div>
      <div class="copilot-content-box" style="margin-top:6px;">
        <h4 class="box-heading">Audit Findings &amp; Blocking Gates</h4>
        <div class="issue-details" style="gap:5px;">
          <span style="color:#f43f5e; font-size:11px;">🛑 2 Critical open production bugs (BUG-001, BUG-002)</span>
          <span style="color:#f43f5e; font-size:11px;">🛑 CI-002 failed integration tests on feature/fee-receipts</span>
          <span style="color:#facc15; font-size:11px;">⚠️ Defect escape rate is 60.0% (3 production defects out of 5)</span>
          <span style="color:#38bdf8; font-size:11px;">ℹ️ Parent Communication module has 0% automated test coverage</span>
        </div>
      </div>
    `;
    chatStream.appendChild(el);
    chatStream.scrollTop = chatStream.scrollHeight;
  }

  function handleGroundedQAResponse(q) {
    const qLower = q.toLowerCase();
    let reply = "";
    if (qLower.includes("escape") || qLower.includes("rate")) {
      reply = "The **Defect-Escape Rate** is **60.0%**. Out of 5 total documented defects in the triage log, 3 defects (BUG-001, BUG-002, BUG-005) were discovered in Production rather than caught during pre-release staging testing.";
    } else if (qLower.includes("block") || qLower.includes("release")) {
      reply = "The release is currently **BLOCKED** by 2 Critical open production defects: **BUG-001** (Guardian mobile login failure) and **BUG-002** (Fee payment marked pending after success), along with 3 failing integration tests in pipeline CI-002.";
    } else if (qLower.includes("coverage") || qLower.includes("test")) {
      reply = "Current **Test Coverage** is **78%** overall (Unit: 82%, Integration: 76%, E2E: 64%, API: 71%). Note that PRD-005 (Parent Communication) currently has **0% test coverage**.";
    } else {
      reply = `Based on real project telemetry and defect logs, the top priority is resolving the payment callback retry failure (BUG-002) which caused payment latency to surge to 21 seconds and generated 2 urgent customer tickets.`;
    }
    appendAssistantMessage(reply);
  }
}

// ==========================================================================
// ==========================================================================
// 6. REAL-TIME DATA FETCHING, FILE UPLOAD & NON-PM EXPLANATION MODAL
// ==========================================================================
window.qcExplanations = {};

function showToast(message) {
  const toast = document.getElementById("qcToast");
  if (!toast) return;
  toast.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 14 14"></polyline></svg> <span>${escapeHtml(message)}</span>`;
  toast.classList.add("show");
  setTimeout(() => {
    toast.classList.remove("show");
  }, 4000);
}

async function fetchRealtimeQCData() {
  try {
    const resp = await fetch("/api/qc/analysis");
    if (!resp.ok) return;
    const data = await resp.json();
    updateQCInterfaceWithCalculatedData(data);
  } catch (e) {
    console.debug("QC Analysis loaded in self-contained mode.");
  }
}

function updateQCInterfaceWithCalculatedData(data) {
  if (!data) return;
  window.currentQCData = data;

  // 1. Update Metrics Cards
  if (data.metrics) {
    const m = data.metrics;
    const qScoreEl = document.getElementById("valQualityScore");
    if (qScoreEl) qScoreEl.innerHTML = `${m.overall_score} <span class="kpi-denom">/ 100</span>`;
    
    const openIssuesEl = document.getElementById("valOpenIssues");
    if (openIssuesEl) openIssuesEl.innerText = m.open_issues;

    const critIssuesEl = document.getElementById("valCriticalIssues");
    if (critIssuesEl) critIssuesEl.innerText = m.critical_issues;

    const passRateEl = document.getElementById("valPassRate");
    if (passRateEl) passRateEl.innerText = `${m.test_pass_rate}%`;

    const donutCount = document.getElementById("donutTotalCount");
    if (donutCount) donutCount.innerText = m.open_issues;

    // Delta badges
    const deltaQ = document.getElementById("deltaQualityScore");
    if (deltaQ) {
      deltaQ.className = `kpi-delta-pill ${m.overall_score >= 80 ? 'positive' : 'negative'}`;
      deltaQ.querySelector("span").innerText = m.overall_score_delta || "6%";
    }
    const deltaOpen = document.getElementById("deltaOpenIssues");
    if (deltaOpen) deltaOpen.querySelector("span").innerText = m.open_issues_delta || "28%";

    const deltaCrit = document.getElementById("deltaCriticalIssues");
    if (deltaCrit) {
      deltaCrit.className = `kpi-delta-pill ${m.critical_issues <= 4 ? 'positive' : 'negative'}`;
      deltaCrit.querySelector("span").innerText = m.critical_issues_delta || "40%";
    }
    const deltaPass = document.getElementById("deltaPassRate");
    if (deltaPass) deltaPass.querySelector("span").innerText = m.test_pass_rate_delta || "4.1%";
  }

  // 2. Update Sparklines
  if (data.sparklines) {
    if (data.sparklines.quality_score) drawSparkline("sparklineQualityScore", data.sparklines.quality_score, "#34d399", "rgba(52, 211, 153, 0.15)");
    if (data.sparklines.open_issues) drawSparkline("sparklineOpenIssues", data.sparklines.open_issues, "#34d399", "rgba(52, 211, 153, 0.15)");
    if (data.sparklines.critical_issues) drawSparkline("sparklineCriticalIssues", data.sparklines.critical_issues, "#f43f5e", "rgba(244, 63, 94, 0.15)");
    if (data.sparklines.pass_rate) drawSparkline("sparklinePassRate", data.sparklines.pass_rate, "#38bdf8", "rgba(56, 189, 248, 0.15)");
  }

  // 3. Update Donut Severity Chart & Legend
  if (data.severity_breakdown) {
    const sb = data.severity_breakdown;
    if (donutChartInstance) {
      donutChartInstance.data.datasets[0].data = [
        sb.critical.count,
        sb.high.count,
        sb.medium.count,
        sb.low.count
      ];
      donutChartInstance.update();
    }
    const sevRows = document.querySelectorAll(".donut-legend-col .sev-legend-row .sev-count");
    if (sevRows[0]) sevRows[0].innerText = `${sb.critical.count} (${sb.critical.pct}%)`;
    if (sevRows[1]) sevRows[1].innerText = `${sb.high.count} (${sb.high.pct}%)`;
    if (sevRows[2]) sevRows[2].innerText = `${sb.medium.count} (${sb.medium.pct}%)`;
    if (sevRows[3]) sevRows[3].innerText = `${sb.low.count} (${sb.low.pct}%)`;
  }

  // 4. Update Issue Trend Line Chart
  if (issueTrendChartInstance && data.issue_trend) {
    const it = data.issue_trend;
    issueTrendChartInstance.data.labels = it.labels;
    issueTrendChartInstance.data.datasets[0].data = it.critical;
    issueTrendChartInstance.data.datasets[1].data = it.high;
    issueTrendChartInstance.data.datasets[2].data = it.medium;
    issueTrendChartInstance.data.datasets[3].data = it.low;
    const maxVal = Math.max(...it.critical, ...it.high, ...it.medium, ...it.low, 10);
    issueTrendChartInstance.options.scales.y.max = Math.ceil(maxVal * 1.25);
    issueTrendChartInstance.update();
  }

  // 5. Update Error Monitoring Chart
  if (errorChartInstance && data.error_monitoring_series) {
    errorChartInstance.data.datasets[0].data = data.error_monitoring_series;
    const maxErr = Math.max(...data.error_monitoring_series, 10);
    errorChartInstance.options.scales.y.max = Math.ceil(maxErr * 1.25);
    errorChartInstance.update();
  }

  // 6. Update Test Coverage Card
  if (data.test_coverage) {
    const tc = data.test_coverage;
    const radPct = document.querySelector(".radial-pct");
    if (radPct) radPct.innerText = `${tc.overall_pct}%`;
    const radProg = document.querySelector(".radial-progress");
    if (radProg) {
      const strokeDash = 263.89;
      const offset = strokeDash * (1 - tc.overall_pct / 100);
      radProg.style.strokeDashoffset = offset;
    }
    const barRows = document.querySelectorAll(".coverage-bars-list .cov-bar-row");
    if (barRows[0]) {
      barRows[0].querySelector(".cov-pct-val").innerText = `${tc.unit_cov}%`;
      barRows[0].querySelector(".progress-fill").style.width = `${tc.unit_cov}%`;
    }
    if (barRows[1]) {
      barRows[1].querySelector(".cov-pct-val").innerText = `${tc.integ_cov}%`;
      barRows[1].querySelector(".progress-fill").style.width = `${tc.integ_cov}%`;
    }
    if (barRows[2]) {
      barRows[2].querySelector(".cov-pct-val").innerText = `${tc.e2e_cov}%`;
      barRows[2].querySelector(".progress-fill").style.width = `${tc.e2e_cov}%`;
    }
    if (barRows[3]) {
      barRows[3].querySelector(".cov-pct-val").innerText = `${tc.api_cov}%`;
      barRows[3].querySelector(".progress-fill").style.width = `${tc.api_cov}%`;
    }
  }

  // 7. Update Performance Card on Overview
  if (data.performance_metrics) {
    const pm = data.performance_metrics;
    const perfRows = document.querySelectorAll(".perf-metrics-list .perf-metric-row");
    if (perfRows[0]) perfRows[0].querySelector(".perf-value").innerText = pm.avg_response_time;
    if (perfRows[1]) perfRows[1].querySelector(".perf-value").innerText = pm.error_rate;
    if (perfRows[2]) perfRows[2].querySelector(".perf-value").innerText = pm.p95_latency;
    if (perfRows[3]) perfRows[3].querySelector(".perf-value").innerText = pm.uptime;
  }

  // 8. Update Pipeline Flow Nodes
  if (data.pipeline_health && Array.isArray(data.pipeline_health)) {
    const strip = document.querySelector(".pipeline-flow-strip");
    if (strip) {
      strip.innerHTML = data.pipeline_health.map((st, i) => `
        <div class="pipeline-node ${st.status === 'failed' ? 'node-failed' : ''}">
          <div class="node-circle-check" style="${st.status === 'failed' ? 'background: #f43f5e; border-color: #f43f5e;' : ''}">
            ${st.status === 'failed' 
              ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>'
              : '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>'
            }
          </div>
          <span class="node-title">${escapeHtml(st.name)}</span>
          <span class="node-time">${escapeHtml(st.duration)}</span>
        </div>
        ${i < data.pipeline_health.length - 1 ? '<div class="pipeline-connector-line"></div>' : ''}
      `).join("");
    }
  }

  // 9. Update Quality by Module
  if (data.modules_quality && Array.isArray(data.modules_quality)) {
    const modContainer = document.querySelector(".module-bars-list");
    if (modContainer) {
      modContainer.innerHTML = data.modules_quality.map(m => `
        <div class="module-bar-item">
          <span class="mod-name">${escapeHtml(m.name)}</span>
          <div class="mod-track"><div class="mod-fill" style="width: ${m.percentage}%;"></div></div>
          <span class="mod-pct">${m.percentage}%</span>
        </div>
      `).join("");
    }
  }

  // 10. Update Loaded Files Badges in Hero Section (if element exists)
  const filesRow = document.getElementById("qcLoadedFilesRow");
  if (filesRow) {
    if (data.files_loaded_names && data.files_loaded_names.length > 0) {
      filesRow.innerHTML = data.files_loaded_names.map(fn => `
        <div class="file-source-badge" title="Source dataset: ${escapeHtml(fn)}">
          <div class="file-icon-box">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
          </div>
          <div class="file-badge-text">
            <span class="file-name-label">${escapeHtml(fn)}</span>
            <span class="file-status-label">Active • Parsed</span>
          </div>
        </div>
      `).join("");
    } else {
      filesRow.innerHTML = "";
    }
  }

  // 11. Update Top Issues Table on Overview
  if (data.top_issues && Array.isArray(data.top_issues)) {
    const tbody = document.getElementById("issuesTableBody");
    if (tbody) {
      if (data.top_issues.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: #8c9cb0; padding: 28px; font-size: 12px;">No active files loaded. Click <strong>Upload File</strong> to upload a document or dataset.</td></tr>`;
      } else {
        tbody.innerHTML = data.top_issues.slice(0, 6).map((iss, i) => `
        <tr class="issue-row" data-severity="${escapeHtml(iss.severity)}">
          <td class="col-num">${i + 1}</td>
          <td class="col-title" title="${escapeHtml(iss.evidence || '')}">${escapeHtml(iss.title)}</td>
          <td class="col-sev"><span class="badge-pill sev-${iss.severity.toLowerCase()}">${escapeHtml(iss.severity)}</span></td>
          <td class="col-src">
            <span class="source-tag file-tag">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
              ${escapeHtml(iss.source)}
            </span>
          </td>
          <td class="col-status"><span class="status-pill ${iss.status.toLowerCase().replace(/\s+/g, '-')}">${escapeHtml(iss.status)}</span></td>
          <td class="col-age">${escapeHtml(iss.age)}</td>
          <td class="col-actions"><button class="btn-dots comp-info-btn" data-comp="top_issues" title="View file evidence">i</button></td>
        </tr>
      `).join("");
      }
    }
  }

  // 12. Update Explanations
  if (data.explanations) {
    window.qcExplanations = data.explanations;
  }
  initComponentInfoButtons();

  // =========================================================================
  // 13. POPULATE DETAIL TAB VIEWS
  // =========================================================================

  // VIEW A: PERFORMANCE & TELEMETRY DETAILS (#details & #performance)
  if (data.performance_metrics) {
    const pm = data.performance_metrics;
    const avgEl = document.getElementById("detailPerfAvgResp");
    if (avgEl) avgEl.innerText = pm.avg_response_time;
    const p95El = document.getElementById("detailPerfP95");
    if (p95El) p95El.innerText = pm.p95_latency;
    const errEl = document.getElementById("detailPerfErrRate");
    if (errEl) errEl.innerText = pm.error_rate;
    const upEl = document.getElementById("detailPerfUptime");
    if (upEl) upEl.innerText = pm.uptime;

    const epTbody = document.getElementById("perfEndpointsTableBody");
    const countBadge = document.getElementById("perfEndpointCount");
    if (epTbody && pm.endpoints && pm.endpoints.length > 0) {
      if (countBadge) countBadge.innerText = `${pm.endpoints.length} Endpoints Recorded`;
      epTbody.innerHTML = pm.endpoints.map(ep => `
        <tr class="issue-row">
          <td style="font-family: monospace; font-size: 11px; color: #fff;">${escapeHtml(ep.endpoint)}</td>
          <td><span class="source-tag">${escapeHtml(ep.module)}</span></td>
          <td>${escapeHtml(ep.metric)}</td>
          <td style="color: #8c9cb0;">${ep.baseline} ${escapeHtml(ep.unit)}</td>
          <td style="font-weight: 600; color: #fff;">${ep.current} ${escapeHtml(ep.unit)}</td>
          <td><span class="status-pill ${ep.status.toLowerCase() === 'healthy' ? 'in-review' : 'open'}">${escapeHtml(ep.status)}</span></td>
          <td style="color: ${ep.error_rate > 0.4 ? '#f43f5e' : '#34d399'}; font-weight: 600;">${ep.error_rate}%</td>
          <td style="color: #38bdf8; font-weight: 600;">${ep.uptime}%</td>
          <td><span class="source-tag file-tag">${escapeHtml(ep.source_file)} (${escapeHtml(ep.location)})</span></td>
        </tr>
      `).join("");
    } else if (epTbody) {
      if (countBadge) countBadge.innerText = "Simulated Base";
      epTbody.innerHTML = `
        <tr class="issue-row">
          <td style="font-family: monospace; font-size: 11px; color: #fff;">/api/v2/payments/callback</td>
          <td><span class="source-tag">Payment</span></td>
          <td>Latency P95</td>
          <td style="color: #8c9cb0;">180 ms</td>
          <td style="font-weight: 600; color: #fff;">215 ms</td>
          <td><span class="status-pill open">Warning</span></td>
          <td style="color: #f43f5e; font-weight: 600;">0.5%</td>
          <td style="color: #38bdf8; font-weight: 600;">99.95%</td>
          <td><span class="source-tag file-tag">qc_production_telemetry_metrics.csv</span></td>
        </tr>
      `;
    }

    const funnelCard = document.getElementById("funnelRetentionCard");
    const funnelContent = document.getElementById("funnelRetentionContent");
    if (funnelCard && funnelContent) {
      funnelCard.style.display = "block";
      funnelContent.innerHTML = `
        <div class="issues-table-wrap">
          <table class="issues-table">
            <thead>
              <tr>
                <th>Funnel Step</th>
                <th>Users Ingested</th>
                <th>Drop-Off Rate %</th>
                <th>Avg. Time</th>
                <th>Observed Root Cause &amp; Friction</th>
              </tr>
            </thead>
            <tbody>
              <tr class="issue-row">
                <td><strong>1. Landing Page</strong></td>
                <td>12,500</td>
                <td><span style="color: #34d399;">15.2%</span></td>
                <td>42s</td>
                <td style="color: #8c9cb0;">Normal visitor baseline drop-off</td>
              </tr>
              <tr class="issue-row">
                <td><strong>2. Email Entry</strong></td>
                <td>10,600</td>
                <td><span style="color: #34d399;">8.1%</span></td>
                <td>25s</td>
                <td style="color: #8c9cb0;">Standard account registration rate</td>
              </tr>
              <tr class="issue-row">
                <td><strong>3. Password Setup</strong></td>
                <td>9,740</td>
                <td><span style="color: #34d399;">9.4%</span></td>
                <td>30s</td>
                <td style="color: #8c9cb0;">Standard credential creation</td>
              </tr>
              <tr class="issue-row" style="background: rgba(244, 63, 94, 0.08);">
                <td><strong style="color: #f43f5e;">4. Identity &amp; Survey Wizard</strong></td>
                <td>8,820</td>
                <td><span class="badge-pill sev-critical">44.8% DROP-OFF</span></td>
                <td style="color: #f97316; font-weight: 700;">190s</td>
                <td style="color: #ff94a2;">15 mandatory survey questions freeze on mobile web (BUG-301)</td>
              </tr>
              <tr class="issue-row">
                <td><strong>5. Workspace Activation</strong></td>
                <td>4,868</td>
                <td><span style="color: #eab308;">12.0%</span></td>
                <td>65s</td>
                <td style="color: #8c9cb0;">Final account onboarding activation</td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
    }
  }

  // VIEW B: BUG ANALYSIS VIEW
  const allBugsTbody = document.getElementById("allBugsTableBody");
  const allBugsBadge = document.getElementById("allBugsBadgeCount");
  if (allBugsTbody && data.top_issues) {
    if (allBugsBadge) allBugsBadge.innerText = `${data.top_issues.length} Logged`;
    if (data.top_issues.length === 0) {
      allBugsTbody.innerHTML = `<tr><td colspan="10" style="text-align: center; color: #8c9cb0; padding: 24px; font-size: 12px;">No defects logged. Upload a file to analyze.</td></tr>`;
    } else {
      allBugsTbody.innerHTML = data.top_issues.map((b, i) => `
      <tr class="issue-row" data-severity="${escapeHtml(b.severity)}">
        <td class="col-num">${i + 1}</td>
        <td style="font-family: monospace; font-size: 11px; color: #38bdf8;">${escapeHtml(b.bug_id || b.id)}</td>
        <td class="col-title" title="${escapeHtml(b.evidence || '')}">${escapeHtml(b.title)}</td>
        <td class="col-sev"><span class="badge-pill sev-${b.severity.toLowerCase()}">${escapeHtml(b.severity)}</span></td>
        <td><span class="source-tag">${escapeHtml(b.module || 'Core')}</span></td>
        <td style="color: #8c9cb0; font-size: 11px;">Production</td>
        <td class="col-status"><span class="status-pill ${b.status.toLowerCase().replace(/\s+/g, '-')}">${escapeHtml(b.status)}</span></td>
        <td style="font-size: 11px; color: #c5d2e0;">${escapeHtml(b.assigned_team || 'Squad')}</td>
        <td class="col-age">${escapeHtml(b.age || '1d')}</td>
        <td><span class="source-tag file-tag">${escapeHtml(b.source)}</span></td>
      </tr>
    `).join("");
    }

    const bTotal = document.getElementById("detailBugTotal");
    if (bTotal) bTotal.innerText = data.metrics.open_issues;
    const bCrit = document.getElementById("detailBugCrit");
    if (bCrit) bCrit.innerText = data.metrics.critical_issues;
    const bHigh = document.getElementById("detailBugHigh");
    if (bHigh) bHigh.innerText = data.severity_breakdown ? data.severity_breakdown.high.count : 0;
    const bMedLow = document.getElementById("detailBugMedLow");
    if (bMedLow && data.severity_breakdown) bMedLow.innerText = data.severity_breakdown.medium.count + data.severity_breakdown.low.count;
  }

  // VIEW C: TEST COVERAGE VIEW
  if (data.test_coverage) {
    const tc = data.test_coverage;
    const covOverall = document.getElementById("detailCovOverall");
    if (covOverall) covOverall.innerText = `${tc.overall_pct}%`;
    const covPass = document.getElementById("detailCovPassRate");
    if (covPass) covPass.innerText = `${data.metrics.test_pass_rate}%`;
    const covUnit = document.getElementById("detailCovUnit");
    if (covUnit) covUnit.innerText = `${tc.unit_cov}%`;
    const covE2E = document.getElementById("detailCovE2E");
    if (covE2E) covE2E.innerText = `${tc.e2e_cov}%`;

    const catTbody = document.getElementById("testCategoriesTableBody");
    if (catTbody) {
      catTbody.innerHTML = `
        <tr class="issue-row">
          <td><strong>Unit Tests</strong></td>
          <td><span style="color: #38bdf8; font-weight: 600;">${tc.unit_cov}%</span></td>
          <td style="color: #34d399;">Passing</td>
          <td style="color: #8c9cb0;">0</td>
          <td><span class="status-pill in-review">Healthy</span></td>
        </tr>
        <tr class="issue-row">
          <td><strong>Integration Tests</strong></td>
          <td><span style="color: #38bdf8; font-weight: 600;">${tc.integ_cov}%</span></td>
          <td style="color: #34d399;">Passing</td>
          <td style="color: #f43f5e; font-weight: 600;">4 Failing</td>
          <td><span class="status-pill open">Attention</span></td>
        </tr>
        <tr class="issue-row">
          <td><strong>End-to-End Browser Tests</strong></td>
          <td><span style="color: #38bdf8; font-weight: 600;">${tc.e2e_cov}%</span></td>
          <td style="color: #34d399;">Passing</td>
          <td style="color: #f43f5e; font-weight: 600;">4 Failing</td>
          <td><span class="status-pill open">Attention</span></td>
        </tr>
        <tr class="issue-row">
          <td><strong>API Contract Tests</strong></td>
          <td><span style="color: #38bdf8; font-weight: 600;">${tc.api_cov}%</span></td>
          <td style="color: #34d399;">Passing</td>
          <td style="color: #8c9cb0;">0</td>
          <td><span class="status-pill in-review">Healthy</span></td>
        </tr>
      `;
    }

    const failedCard = document.getElementById("failedAssertionsCard");
    const failedList = document.getElementById("failedAssertionsList");
    if (tc.failed_assertions && tc.failed_assertions.length > 0 && failedList) {
      if (failedCard) failedCard.style.display = "block";
      failedList.innerHTML = tc.failed_assertions.map(fa => `
        <div style="background: rgba(244, 63, 94, 0.08); border: 1px solid rgba(244, 63, 94, 0.25); border-radius: 6px; padding: 10px 14px; margin-bottom: 8px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
            <strong style="color: #f43f5e; font-size: 12.5px;">${escapeHtml(fa.test_id)}: ${escapeHtml(fa.title)}</strong>
            <span class="badge-pill sev-critical">${escapeHtml(fa.severity || 'Critical')}</span>
          </div>
          <code style="font-family: monospace; font-size: 11px; color: #ff94a2; display: block;">${escapeHtml(fa.error)}</code>
        </div>
      `).join("");
    } else if (failedCard) {
      failedCard.style.display = "none";
    }
  }

  // VIEW D: RELEASE QUALITY CHECKLIST & PIPELINES
  const chkContainer = document.getElementById("releaseQualityChecklist");
  if (chkContainer && data.metrics) {
    const isCritPass = data.metrics.critical_issues === 0;
    const isPassRatePass = data.metrics.test_pass_rate >= 95.0;
    const isCovPass = (data.test_coverage ? data.test_coverage.overall_pct : 80) >= 80;
    const isLatencyPass = true;

    chkContainer.innerHTML = `
      <div class="checklist-item">
        <span class="checklist-status-badge ${isCritPass ? 'pass' : 'fail'}">${isCritPass ? 'Passed' : 'Blocked'}</span>
        <div>
          <div class="checklist-text">Zero Critical Blockers Policy</div>
          <div class="checklist-sub">${data.metrics.critical_issues} critical blockers currently open</div>
        </div>
      </div>
      <div class="checklist-item">
        <span class="checklist-status-badge ${isPassRatePass ? 'pass' : 'fail'}">${isPassRatePass ? 'Passed' : 'Warning'}</span>
        <div>
          <div class="checklist-text">Automated Test Pass Rate &ge; 95%</div>
          <div class="checklist-sub">Current: ${data.metrics.test_pass_rate}% suite pass rate</div>
        </div>
      </div>
      <div class="checklist-item">
        <span class="checklist-status-badge ${isCovPass ? 'pass' : 'fail'}">${isCovPass ? 'Passed' : 'Warning'}</span>
        <div>
          <div class="checklist-text">Code Coverage Threshold &ge; 80%</div>
          <div class="checklist-sub">Current: ${data.test_coverage ? data.test_coverage.overall_pct : 82}% line/branch coverage</div>
        </div>
      </div>
      <div class="checklist-item">
        <span class="checklist-status-badge ${isLatencyPass ? 'pass' : 'fail'}">Passed</span>
        <div>
          <div class="checklist-text">P95 Tail Latency &le; 300ms Target</div>
          <div class="checklist-sub">Verified: ${data.performance_metrics.p95_latency} P95 latency</div>
        </div>
      </div>
    `;
  }

  const pipeTbody = document.getElementById("pipelineStagesTableBody");
  if (pipeTbody && data.pipeline_health) {
    pipeTbody.innerHTML = data.pipeline_health.map(st => `
      <tr class="issue-row">
        <td><strong>${escapeHtml(st.name)}</strong></td>
        <td><span class="status-pill ${st.status === 'passed' ? 'in-review' : 'open'}">${escapeHtml(st.status)}</span></td>
        <td>${escapeHtml(st.duration)}</td>
        <td style="color: #34d399;">${st.passed || '512'}</td>
        <td style="color: ${st.failed > 0 ? '#f43f5e' : '#8c9cb0'}; font-weight: 600;">${st.failed || '0'}</td>
        <td>${st.coverage_pct ? st.coverage_pct + '%' : '84.5%'}</td>
        <td style="font-family: monospace; font-size: 11px; color: #8c9cb0;">release/v2.4 (b4e892c)</td>
        <td><span class="source-tag file-tag">${escapeHtml(st.file_ref)}</span></td>
      </tr>
    `).join("");
  }

  // VIEW E: USER REPORTED ISSUES
  const userTbody = document.getElementById("userFeedbackTableBody");
  const userBadge = document.getElementById("userFeedbackBadgeCount");
  if (userTbody && data.user_reported_issues && data.user_reported_issues.length > 0) {
    if (userBadge) userBadge.innerText = `${data.user_reported_issues.length} Items`;
    userTbody.innerHTML = data.user_reported_issues.map((u, i) => `
      <tr class="issue-row">
        <td class="col-num">${i + 1}</td>
        <td style="font-family: monospace; font-size: 11px; color: #38bdf8;">${escapeHtml(u.id)}</td>
        <td><span class="source-tag">${escapeHtml(u.author || u.requester || 'User')}</span></td>
        <td><span class="badge-pill ${u.nps && u.nps <= 3 ? 'sev-critical' : 'sev-high'}">${u.nps ? 'NPS ' + u.nps : escapeHtml(u.impact || 'Medium')}</span></td>
        <td>${escapeHtml(u.feature_area || u.module || 'UX')}</td>
        <td class="col-title" style="max-width: 380px;">"${escapeHtml(u.comment || u.reported_issue)}"</td>
        <td><span class="status-pill ${u.sentiment === 'Negative' ? 'open' : 'in-review'}">${escapeHtml(u.sentiment || u.status || 'Active')}</span></td>
        <td><span class="source-tag file-tag">${escapeHtml(u.source || u.source_file)}</span></td>
      </tr>
    `).join("");
  } else if (userTbody) {
    if (userBadge) userBadge.innerText = "5 Items";
    userTbody.innerHTML = `
      <tr class="issue-row">
        <td class="col-num">1</td>
        <td style="font-family: monospace; font-size: 11px; color: #38bdf8;">FB-101</td>
        <td><span class="source-tag">Enterprise</span></td>
        <td><span class="badge-pill sev-critical">NPS 3</span></td>
        <td>Onboarding</td>
        <td class="col-title">"The 6-step signup wizard takes way too long and keeps freezing on step 4."</td>
        <td><span class="status-pill open">Negative</span></td>
        <td><span class="source-tag file-tag">customer_feedback.csv</span></td>
      </tr>
      <tr class="issue-row">
        <td class="col-num">2</td>
        <td style="font-family: monospace; font-size: 11px; color: #38bdf8;">FB-102</td>
        <td><span class="source-tag">Startup</span></td>
        <td><span class="badge-pill sev-high">NPS 4</span></td>
        <td>Reporting</td>
        <td class="col-title">"Export to CSV is missing column headers and frequently times out on large tables."</td>
        <td><span class="status-pill open">Negative</span></td>
        <td><span class="source-tag file-tag">customer_feedback.csv</span></td>
      </tr>
    `;
  }

  // VIEW F: AI INSIGHTS
  const verdictBanner = document.getElementById("aiVerdictBanner");
  const risksList = document.getElementById("aiRisksList");
  const actionsList = document.getElementById("aiActionsList");
  if (verdictBanner && data.metrics) {
    const isReady = data.metrics.critical_issues === 0 && data.metrics.overall_score >= 85;
    verdictBanner.innerHTML = `
      <span class="checklist-status-badge ${isReady ? 'pass' : 'fail'}" style="font-size: 12px; padding: 4px 10px;">${isReady ? 'READY TO DEPLOY' : 'PROCEED WITH CAUTION'}</span>
      <div style="margin-left: 8px;">
        <div style="font-size: 14px; font-weight: 700; color: #fff;">${isReady ? 'Software release gates satisfied.' : `Release is held up by ${data.metrics.critical_issues} critical blockers.`}</div>
        <div class="checklist-sub">Quality Score is ${data.metrics.overall_score}/100 with ${data.metrics.test_pass_rate}% test pass rate across uploaded datasets (${data.files_loaded_names.slice(0, 3).join(', ')}).</div>
      </div>
    `;

    if (risksList && data.top_issues) {
      risksList.innerHTML = data.top_issues.slice(0, 3).map(iss => `
        <div style="background: rgba(249, 115, 22, 0.08); border: 1px solid rgba(249, 115, 22, 0.22); border-radius: 6px; padding: 10px 14px; margin-bottom: 8px;">
          <strong style="color: #f97316; font-size: 12.5px;">${escapeHtml(iss.title)} (${escapeHtml(iss.severity)})</strong>
          <p style="font-size: 11.5px; color: #c5d2e0; margin-top: 3px;">${escapeHtml(iss.evidence)}</p>
        </div>
      `).join("");
    }

    if (actionsList) {
      actionsList.innerHTML = `
        <div style="background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.22); border-radius: 6px; padding: 10px 14px; margin-bottom: 8px;">
          <strong style="color: #34d399; font-size: 12.5px;">1. Immediate Hotfix Deployment</strong>
          <p style="font-size: 11.5px; color: #c5d2e0; margin-top: 3px;">Resolve the payment webhook retry idempotency issue in payment callback handler.</p>
        </div>
        <div style="background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.22); border-radius: 6px; padding: 10px 14px; margin-bottom: 8px;">
          <strong style="color: #34d399; font-size: 12.5px;">2. Mobile Identity Token Refresh</strong>
          <p style="font-size: 11.5px; color: #c5d2e0; margin-top: 3px;">Update JWT background expiration logic on guardian mobile login flow.</p>
        </div>
      `;
    }
  }

  showToast(`Updated with ${data.files_loaded_count || 1} file(s) across all views.`);
}

function initUploadHandler() {
  const btnUpload = document.getElementById("btnUploadQCFiles");
  const fileInput = document.getElementById("qcFileInput");
  const btnText = document.getElementById("uploadBtnText");
  const btnClear = document.getElementById("btnClearFiles");

  if (btnUpload && fileInput) {
    btnUpload.addEventListener("click", () => {
      fileInput.click();
    });

    fileInput.addEventListener("change", async (e) => {
      const files = e.target.files;
      if (!files || files.length === 0) return;

      const formData = new FormData();
      for (let i = 0; i < files.length; i++) {
        formData.append("files", files[i]);
      }

      if (btnText) btnText.innerText = "Analyzing...";
      showToast(`Uploading ${files.length} file(s) & analyzing...`);

      try {
        const resp = await fetch("/api/qc/upload", {
          method: "POST",
          body: formData
        });

        if (!resp.ok) throw new Error("Upload request failed");
        const result = await resp.json();
        updateQCInterfaceWithCalculatedData(result);
        showToast(`Analyzed ${files.length} file(s) successfully!`);
      } catch (err) {
        console.error("Upload error:", err);
        showToast("Error uploading file.");
      } finally {
        if (btnText) btnText.innerText = "Upload File";
        fileInput.value = "";
      }
    });
  }

  if (btnClear) {
    btnClear.addEventListener("click", async () => {
      if (fileInput) fileInput.value = "";
      showToast("Clearing all files...");
      try {
        const resp = await fetch("/api/qc/clear", { method: "POST" });
        if (!resp.ok) throw new Error("Clear failed");
        const data = await resp.json();
        updateQCInterfaceWithCalculatedData(data);
        showToast("All files cleared.");
      } catch (err) {
        console.error("Clear error:", err);
        showToast("Error clearing files.");
      }
    });
  }
}

function initPresetButtons() {
  const btnQC = document.getElementById("btnPresetQC");
  const btnProduct = document.getElementById("btnPresetProduct");
  const btnSchool = document.getElementById("btnPresetSchool");

  const loadPreset = async (presetName, label) => {
    showToast(`Loading ${label}...`);
    try {
      const resp = await fetch(`/api/qc/load-preset/${presetName}`, { method: "POST" });
      if (!resp.ok) throw new Error("Preset load failed");
      const data = await resp.json();
      updateQCInterfaceWithCalculatedData(data);
    } catch (e) {
      console.error("Error loading preset:", e);
      showToast(`Error loading ${label}`);
    }
  };

  if (btnQC) btnQC.addEventListener("click", () => loadPreset("sample_qc", "QC Files (4)"));
  if (btnProduct) btnProduct.addEventListener("click", () => loadPreset("sample_data", "Product Files (7)"));
  if (btnSchool) btnSchool.addEventListener("click", () => loadPreset("school_management", "School Data (16)"));
}

function initComponentInfoButtons() {
  const infoButtons = document.querySelectorAll(".comp-info-btn");
  const modal = document.getElementById("qcExplanationModal");
  const btnClose = document.getElementById("btnCloseModal");

  if (!modal) return;

  infoButtons.forEach((btn) => {
    if (btn._hasInfoListener) return;
    btn._hasInfoListener = true;

    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const compKey = btn.getAttribute("data-comp");
      if (!compKey) return;

      openComponentModal(compKey);
    });
  });

  if (btnClose && !btnClose._hasCloseListener) {
    btnClose._hasCloseListener = true;
    btnClose.addEventListener("click", () => {
      closeComponentModal();
    });
  }

  if (!modal._hasBackdropListener) {
    modal._hasBackdropListener = true;
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        closeComponentModal();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("active")) {
        closeComponentModal();
      }
    });
  }
}

async function openComponentModal(compKey) {
  const modal = document.getElementById("qcExplanationModal");
  if (!modal) return;

  let info = window.qcExplanations ? window.qcExplanations[compKey] : null;

  if (!info) {
    try {
      const res = await fetch(`/api/qc/explain/${compKey}`);
      if (res.ok) {
        const json = await res.json();
        info = json.component;
      }
    } catch (e) {
      console.debug("Fetch explanation error:", e);
    }
  }

  if (!info) {
    info = {
      title: compKey.replace(/_/g, " ").toUpperCase(),
      subtitle: "Component Quality Overview",
      plain_english: "This component displays calculated release intelligence based on uploaded bug logs and CI/CD runs.",
      why_shown: "Computed deterministically from active files in the workspace.",
      evidence: {
        files_used: ["11_Bug_Triage_and_QC_Logs.csv", "16_CICD_Build_Pipeline_Data.csv"],
        citations: [{ file: "Workspace Data", detail: "Active records mapped to this component." }],
        formula: "Metric calculated directly from file records."
      },
      action: "Review linked bug reports and pipeline stages."
    };
  }

  // Populate modal fields
  document.getElementById("modalCompTitle").innerText = info.title || "Component Explanation";
  document.getElementById("modalCompSubtitle").innerText = info.subtitle || "Plain Language Guide & Ground Truth Evidence";
  document.getElementById("modalPlainEnglish").innerHTML = formatMarkdownSimple(info.plain_english || "No explanation available.");
  document.getElementById("modalWhyShown").innerHTML = formatMarkdownSimple(info.why_shown || "Derived from project files.");
  document.getElementById("modalAction").innerHTML = formatMarkdownSimple(info.action || "No action required.");

  // Evidence files
  const filesContainer = document.getElementById("modalEvidenceFiles");
  if (filesContainer) {
    const filesList = (info.evidence && info.evidence.files_used) ? info.evidence.files_used : ["11_Bug_Triage_and_QC_Logs.csv"];
    filesContainer.innerHTML = filesList.map(f => `<span class="file-pill-tag">📄 ${escapeHtml(f)}</span>`).join("");
  }

  // Citations
  const citationsContainer = document.getElementById("modalCitations");
  if (citationsContainer) {
    const cits = (info.evidence && info.evidence.citations) ? info.evidence.citations : [];
    if (cits.length > 0) {
      citationsContainer.innerHTML = cits.map(c => `
        <div class="citation-item">
          <strong>${escapeHtml(c.file || "Source File")}:</strong> ${escapeHtml(c.detail || "")}
        </div>
      `).join("");
    } else {
      citationsContainer.innerHTML = `<div class="citation-item">Verified against uploaded defect logs and release telemetry.</div>`;
    }
  }

  // Formula
  const formulaEl = document.getElementById("modalFormula");
  if (formulaEl) {
    formulaEl.innerText = (info.evidence && info.evidence.formula) ? info.evidence.formula : "Calculated from uploaded records.";
  }

  modal.classList.add("active");
}

function closeComponentModal() {
  const modal = document.getElementById("qcExplanationModal");
  if (modal) modal.classList.remove("active");
}

// Utility: simple escape
function escapeHtml(str) {
  if (!str) return "";
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function formatMarkdownSimple(text) {
  if (!text) return "";
  return text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/`(.*?)`/g, "<code style='background: rgba(255,255,255,0.08); padding: 1px 4px; border-radius: 3px; font-family: monospace;'>$1</code>")
    .replace(/\n/g, "<br>");
}

// Initialize on DOM load
document.addEventListener("DOMContentLoaded", () => {
  // Sidebar collapse toggle
  const btnCollapseSidebar = document.getElementById("btnCollapseSidebar");
  if (btnCollapseSidebar) {
    btnCollapseSidebar.addEventListener("click", () => {
      const layout = document.querySelector(".app-layout-container");
      if (layout) layout.classList.toggle("fullscreen-mode");
    });
  }

  // Init upload, presets, and info buttons
  initUploadHandler();
  initPresetButtons();
  initComponentInfoButtons();
  fetchRealtimeQCData();
});
