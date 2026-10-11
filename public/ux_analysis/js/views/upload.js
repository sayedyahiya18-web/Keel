/**
 * KEEL UX Analyst - 2. Upload & Sources View
 * Exact visual replication of Screen 2 in reference image.
 */

import { state, addNewUploadedFile } from '../state.js';
import { runRealtimeFileAnalysis } from '../components/analysis-overlay.js';
import { showToast } from '../components/toast.js';

export function renderUpload(container) {
  const u = state.upload;

  container.innerHTML = `
    <!-- Top Header Strip -->
    <div class="view-header-row">
      <div class="view-header-titles">
        <h1 class="view-title">Upload & Sources</h1>
        <p class="view-subtitle">Upload research files, connect data sources, and manage your datasets.</p>
      </div>
    </div>

    <!-- Main Sidebar + Content Layout -->
    <div class="sidebar-main-layout">
      <!-- Left Vertical Sub-Navigation -->
      <div class="vertical-subnav">
        <button class="vert-nav-item active" data-sub="upload">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
          </svg>
          <span>Upload Files</span>
        </button>

        <button class="vert-nav-item" data-sub="connected">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
          </svg>
          <span>Connected Sources</span>
        </button>

        <button class="vert-nav-item" data-sub="recent">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
          </svg>
          <span>Recent Uploads</span>
        </button>

        <button class="vert-nav-item" data-sub="processing">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 7h10v10H7z"/>
          </svg>
          <span>Data Processing</span>
        </button>
      </div>

      <!-- Right Main Content -->
      <div style="display: flex; flex-direction: column; gap: 16px;">
        <!-- Dropzone Panel -->
        <div class="dashboard-panel">
          <div class="sources-dropzone" id="uploadDropzone">
            <input type="file" id="realFileInput" multiple style="display: none;" />
            <div class="dropzone-cloud-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M12 12v9"/><path d="m8 16 4-4 4 4"/>
              </svg>
            </div>
            <div class="dropzone-title">Drag & drop files here <span style="font-weight: 400; color: #94a3b8;">or click to upload</span></div>
            <div class="dropzone-sub">Support: PDF, DOCX, CSV, XLSX, TXT, MP4, JSON</div>
            <button class="btn btn-primary btn-pill btn-sm" id="btnUploadFilesAction">Upload Files</button>
          </div>

          <!-- Connected Sources Row -->
          <div class="integrations-label">Or connect a data source</div>
          <div class="integrations-cards-grid">
            <!-- Figma -->
            <div class="integration-card">
              <div class="integration-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="2"><path d="M5 5.5A3.5 3.5 0 0 1 8.5 2H12v7H8.5A3.5 3.5 0 0 1 5 5.5z"/><path d="M12 2h3.5a3.5 3.5 0 1 1 0 7H12V2z"/><path d="M12 12.5a3.5 3.5 0 1 1 7 0 3.5 3.5 0 1 1-7 0z"/><path d="M5 19.5A3.5 3.5 0 0 1 8.5 16H12v3.5a3.5 3.5 0 1 1-7 0z"/><path d="M5 12.5A3.5 3.5 0 0 1 8.5 9H12v7H8.5A3.5 3.5 0 0 1 5 12.5z"/></svg>
              </div>
              <div class="integration-name">Figma</div>
              <button class="integration-btn" data-integ="Figma">Connect</button>
            </div>

            <!-- Google Analytics -->
            <div class="integration-card">
              <div class="integration-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2"><rect x="3" y="12" width="4" height="8" rx="1"/><rect x="10" y="8" width="4" height="12" rx="1"/><rect x="17" y="4" width="4" height="16" rx="1"/></svg>
              </div>
              <div class="integration-name">Google Analytics</div>
              <button class="integration-btn" data-integ="Google Analytics">Connect</button>
            </div>

            <!-- Mixpanel -->
            <div class="integration-card">
              <div class="integration-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><line x1="12" y1="3" x2="12" y2="7"/></svg>
              </div>
              <div class="integration-name">Mixpanel</div>
              <button class="integration-btn connected" data-integ="Mixpanel">Connected</button>
            </div>

            <!-- Amplitude -->
            <div class="integration-card">
              <div class="integration-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="m2 12 5-9 5 9 5-9 5 9"/></svg>
              </div>
              <div class="integration-name">Amplitude</div>
              <button class="integration-btn" data-integ="Amplitude">Connect</button>
            </div>

            <!-- Hotjar -->
            <div class="integration-card">
              <div class="integration-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>
              </div>
              <div class="integration-name">Hotjar</div>
              <button class="integration-btn" data-integ="Hotjar">Connect</button>
            </div>

            <!-- CSV / Excel -->
            <div class="integration-card">
              <div class="integration-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/></svg>
              </div>
              <div class="integration-name">CSV / Excel</div>
              <button class="integration-btn" id="uploadCsvQuickBtn">Upload</button>
            </div>
          </div>
        </div>

        <!-- Recent Uploads Table Panel -->
        <div class="dashboard-panel">
          <div class="panel-header">
            <div class="panel-title">Recent Uploads</div>
            <div style="position: relative; display: flex; align-items: center;">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2" style="position: absolute; left: 10px;">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
              </svg>
              <input type="text" class="header-filter-search" id="filesSearchInput" placeholder="Search files..." />
            </div>
          </div>

          <table class="clean-data-table" id="recentUploadsTable">
            <thead>
              <tr>
                <th>File Name</th>
                <th>Type</th>
                <th>Size</th>
                <th>Uploaded By</th>
                <th>Status</th>
                <th>Processed</th>
                <th width="40" class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${u.recentFiles.map(file => `
                <tr>
                  <td>
                    <span style="display: flex; align-items: center; gap: 8px;">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
                      </svg>
                      <span class="table-issue-name">${file.name}</span>
                    </span>
                  </td>
                  <td><span style="font-size: 11px; color: #94a3b8;">${file.type}</span></td>
                  <td><span style="font-size: 11px; color: #94a3b8;">${file.size}</span></td>
                  <td><span style="font-size: 11px; color: #cbd5e1;">${file.uploadedBy}</span></td>
                  <td>
                    ${file.status === 'Completed' 
                      ? `<span class="badge-status-completed">Completed</span>`
                      : `<div>
                           <span class="badge-status-processing">Processing</span>
                           <div style="width: 80px; height: 3px; background: rgba(255,255,255,0.08); border-radius: 2px; margin-top: 4px; overflow: hidden;">
                             <div style="width: ${file.progress || 56}%; height: 100%; background: #f59e0b;"></div>
                           </div>
                         </div>`
                    }
                  </td>
                  <td><span style="font-size: 11px; color: #64748b;">${file.processed}</span></td>
                  <td class="text-right">
                    <button style="background: none; border: none; color: #64748b; cursor: pointer; padding: 2px 6px;" title="Options">•••</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  // Setup functional file uploads
  const fileInput = container.querySelector('#realFileInput');
  const dropzone = container.querySelector('#uploadDropzone');

  container.querySelector('#btnUploadFilesAction')?.addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput?.click();
  });

  dropzone?.addEventListener('click', () => {
    fileInput?.click();
  });

  dropzone?.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });

  dropzone?.addEventListener('dragleave', () => {
    dropzone.classList.remove('dragover');
  });

  dropzone?.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer.files?.length) {
      handleFiles(e.dataTransfer.files);
    }
  });

  fileInput?.addEventListener('change', (e) => {
    if (e.target.files?.length) {
      handleFiles(e.target.files);
    }
  });

  function handleFiles(files) {
    Array.from(files).forEach(file => {
      runRealtimeFileAnalysis(file);
    });
  }

  // Connect Buttons
  container.querySelectorAll('.integration-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const name = btn.dataset.integ;
      if (btn.classList.contains('connected')) {
        showToast(`${name} is actively connected and syncing research telemetry.`, 'info');
      } else {
        btn.textContent = 'Connected';
        btn.classList.add('connected');
        showToast(`Successfully connected ${name} data stream.`, 'success');
      }
    });
  });

  // Filter Search
  container.querySelector('#filesSearchInput')?.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    container.querySelectorAll('#recentUploadsTable tbody tr').forEach(row => {
      const text = row.textContent.toLowerCase();
      row.style.display = text.includes(q) ? '' : 'none';
    });
  });
}
