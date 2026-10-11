/**
 * Real-time Analysis Telemetry Overlay
 * Visualizes the real-time parsing, NLP sentiment scanning, and health score recalculation.
 */

import { analyzeUploadedFile } from '../services/file-analyzer.js';
import { openIssueModal } from './modal.js';
import { showToast } from './toast.js';

export function runRealtimeFileAnalysis(file, onCompleteCallback) {
  const overlay = document.createElement('div');
  overlay.className = 'analysis-modal-backdrop visible';
  overlay.id = 'keel-analysis-overlay';

  const ext = file.name.split('.').pop().toUpperCase();

  overlay.innerHTML = `
    <div class="analysis-telemetry-dialog">
      <div class="telemetry-header">
        <div class="telemetry-file-badge">
          <span class="file-ext-tag">${ext}</span>
          <div class="file-meta-col">
            <h3 class="telemetry-filename">${file.name}</h3>
            <span class="telemetry-filesize">${(file.size / 1024).toFixed(1)} KB &bull; Real-time AI Analysis Pipeline</span>
          </div>
        </div>
        <div class="telemetry-spinner-box">
          <div class="luminous-spinner"></div>
        </div>
      </div>

      <!-- Real-time Progress Bar -->
      <div class="telemetry-progress-wrapper">
        <div class="telemetry-progress-info">
          <span class="telemetry-step-text" id="telemetryStepText">Initializing stream reader...</span>
          <span class="telemetry-percent-num" id="telemetryPercentNum">0%</span>
        </div>
        <div class="telemetry-progress-bar">
          <div class="telemetry-progress-fill" id="telemetryProgressFill" style="width: 0%;"></div>
        </div>
      </div>

      <!-- Live Log Stream Console -->
      <div class="telemetry-console" id="telemetryConsole">
        <div class="console-line"><span class="c-time">[0.00s]</span> Ingesting file payload into KEEL analysis sandbox...</div>
      </div>

      <!-- Result Card Container (shown when done) -->
      <div class="telemetry-results-panel" id="telemetryResultsPanel" style="display: none;"></div>

      <div class="telemetry-action-bar" id="telemetryActionBar" style="display: none;">
        <button class="btn btn-secondary" id="telemetryCloseBtn">Close</button>
        <button class="btn btn-primary" id="telemetryInspectBtn">
          Inspect Extracted Findings &rarr;
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const stepText = overlay.querySelector('#telemetryStepText');
  const percentNum = overlay.querySelector('#telemetryPercentNum');
  const fill = overlay.querySelector('#telemetryProgressFill');
  const consoleEl = overlay.querySelector('#telemetryConsole');
  const resultsPanel = overlay.querySelector('#telemetryResultsPanel');
  const actionBar = overlay.querySelector('#telemetryActionBar');
  const spinnerBox = overlay.querySelector('.telemetry-spinner-box');

  const addLog = (msg, isSuccess = false) => {
    const line = document.createElement('div');
    line.className = `console-line ${isSuccess ? 'console-success' : ''}`;
    const timestamp = (performance.now() / 1000).toFixed(2);
    line.innerHTML = `<span class="c-time">[${timestamp}s]</span> ${msg}`;
    consoleEl.appendChild(line);
    consoleEl.scrollTop = consoleEl.scrollHeight;
  };

  // Run the analysis engine
  analyzeUploadedFile(file, (percent, msg) => {
    fill.style.width = `${percent}%`;
    percentNum.textContent = `${percent}%`;
    stepText.textContent = msg;
    addLog(msg);
  }).then((analysis) => {
    addLog(`✨ Successfully mined ${analysis.extractedFindings.length} usability findings from "${file.name}"!`, true);
    addLog(`✨ Sentiment Score: ${analysis.sentimentScore}/100 | Primary Domain: ${analysis.primaryCategory}`, true);

    spinnerBox.innerHTML = `
      <div class="check-success-badge">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
      </div>
    `;

    // Render results summary
    resultsPanel.style.display = 'block';
    resultsPanel.innerHTML = `
      <div class="analysis-summary-card">
        <div class="summary-top-row">
          <span class="summary-title">Extracted Findings (${analysis.extractedFindings.length})</span>
          <span class="sentiment-pill ${analysis.sentimentScore > 60 ? 'sent-pos' : 'sent-neg'}">
            Sentiment: ${analysis.sentimentScore}%
          </span>
        </div>
        <div class="summary-findings-list">
          ${analysis.extractedFindings.map(f => `
            <div class="summary-finding-row" data-id="${f.id}">
              <span class="severity-pill ${f.severity.toLowerCase()}">${f.severity}</span>
              <div class="summary-finding-title">${f.title}</div>
              <button class="btn-inspect-quick" data-id="${f.id}">Inspect</button>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    actionBar.style.display = 'flex';

    // Click on individual quick inspection
    resultsPanel.querySelectorAll('.btn-inspect-quick').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        const finding = analysis.extractedFindings.find(f => f.id === id);
        if (finding) {
          overlay.remove();
          openIssueModal(finding);
        }
      });
    });

    overlay.querySelector('#telemetryCloseBtn').addEventListener('click', () => {
      overlay.remove();
      if (onCompleteCallback) onCompleteCallback(analysis);
    });

    overlay.querySelector('#telemetryInspectBtn').addEventListener('click', () => {
      overlay.remove();
      import('../state.js').then(m => m.setTab('findings'));
      if (onCompleteCallback) onCompleteCallback(analysis);
    });

    showToast(`"${file.name}" analyzed in real time. UX Health Score updated!`, 'success');
  }).catch((err) => {
    console.error('File analysis error:', err);
    addLog(`Error parsing file: ${err.message}`);
    stepText.textContent = 'Analysis halted.';
    actionBar.style.display = 'flex';
  });
}
