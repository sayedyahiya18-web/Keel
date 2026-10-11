import { appState } from '../state.js';
import { showToast } from './toast.js';

export function openModal(title, bodyContentHtml, footerButtonsHtml = '') {
  let backdrop = document.getElementById('app-modal-backdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'app-modal-backdrop';
    backdrop.className = 'modal-backdrop';
    document.body.appendChild(backdrop);
  }

  backdrop.innerHTML = `
    <div class="modal-container">
      <div class="modal-header">
        <h3 class="modal-title">${title}</h3>
        <button class="modal-close-btn" aria-label="Close modal">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="modal-body">
        ${bodyContentHtml}
      </div>
      ${footerButtonsHtml ? `<div class="modal-footer">${footerButtonsHtml}</div>` : ''}
    </div>
  `;

  backdrop.classList.add('active');

  const closeBtn = backdrop.querySelector('.modal-close-btn');
  closeBtn?.addEventListener('click', () => closeModal());

  backdrop.onclick = (e) => {
    if (e.target === backdrop) closeModal();
  };

  return backdrop;
}

export function closeModal() {
  const backdrop = document.getElementById('app-modal-backdrop');
  if (backdrop) {
    backdrop.classList.remove('active');
  }
}

/**
 * Create Event Modal (+ Create Event)
 */
export function openCreateEventModal() {
  const bodyHtml = `
    <div style="display:flex; flex-direction:column; gap:1rem;">
      <div>
        <label style="display:block; font-size:0.75rem; color:var(--text-secondary); margin-bottom:0.35rem; font-weight:500;">Event Name</label>
        <input type="text" id="new-event-name" class="search-input" placeholder="e.g. checkout_completed, prd_shared" style="width:100%;" />
      </div>

      <div>
        <label style="display:block; font-size:0.75rem; color:var(--text-secondary); margin-bottom:0.35rem; font-weight:500;">Event Type</label>
        <select class="select-control" id="new-event-type" style="width:100%;">
          <option value="Custom" selected>Custom</option>
          <option value="Autocapture">Autocapture</option>
        </select>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
        <div>
          <label style="display:block; font-size:0.75rem; color:var(--text-secondary); margin-bottom:0.35rem; font-weight:500;">Estimated Count</label>
          <input type="number" id="new-event-count" class="search-input" value="1500" style="width:100%;" />
        </div>
        <div>
          <label style="display:block; font-size:0.75rem; color:var(--text-secondary); margin-bottom:0.35rem; font-weight:500;">Unique Users</label>
          <input type="number" id="new-event-users" class="search-input" value="1200" style="width:100%;" />
        </div>
      </div>
    </div>
  `;

  const footerHtml = `
    <button class="btn btn-secondary" onclick="document.getElementById('app-modal-backdrop').classList.remove('active')">Cancel</button>
    <button class="btn btn-primary" id="submit-create-event-btn">Create Event</button>
  `;

  const backdrop = openModal("Create New Telemetry Event", bodyHtml, footerHtml);

  backdrop.querySelector('#submit-create-event-btn')?.addEventListener('click', () => {
    const nameInput = backdrop.querySelector('#new-event-name');
    const name = (nameInput.value || '').trim();
    if (!name) {
      showToast('Please enter an event name', 'warning');
      nameInput.focus();
      return;
    }

    const type = backdrop.querySelector('#new-event-type').value;
    const count = parseInt(backdrop.querySelector('#new-event-count').value) || 1000;
    const users = parseInt(backdrop.querySelector('#new-event-users').value) || 800;

    appState.addEvent({
      id: `ev_${Date.now()}`,
      name: name.toLowerCase().replace(/\s+/g, '_'),
      type: type,
      count: count.toLocaleString(),
      rawCount: count,
      uniqueUsers: users.toLocaleString(),
      rawUsers: users,
      convRate: `${Math.round((users / count) * 100)}%`,
      lastSeen: "Just now"
    });

    closeModal();
    showToast(`Created event '${name}' successfully!`, 'success');
  });
}

/**
 * Create Segment Modal
 */
export function openCreateSegmentModal() {
  const bodyHtml = `
    <div style="display:flex; flex-direction:column; gap:1rem;">
      <div>
        <label style="display:block; font-size:0.75rem; color:var(--text-secondary); margin-bottom:0.35rem; font-weight:500;">Segment Name</label>
        <input type="text" id="new-segment-name" class="search-input" placeholder="e.g. Enterprise Trial Users" style="width:100%;" />
      </div>

      <div>
        <label style="display:block; font-size:0.75rem; color:var(--text-secondary); margin-bottom:0.35rem; font-weight:500;">Description</label>
        <textarea id="new-segment-desc" class="search-input" placeholder="Describe the behavioral characteristics of this group..." style="width:100%; height:70px; resize:none;"></textarea>
      </div>

      <div>
        <label style="display:block; font-size:0.75rem; color:var(--text-secondary); margin-bottom:0.35rem; font-weight:500;">Initial Rule Condition</label>
        <div style="display:flex; gap:0.5rem;">
          <select class="select-control" id="new-segment-field" style="flex:1;">
            <option value="Event performed">Event performed</option>
            <option value="Time since signup">Time since signup</option>
            <option value="Device type">Device type</option>
          </select>
          <select class="select-control" id="new-segment-val" style="flex:1;">
            <option value="Create Project">Create Project</option>
            <option value="Upload File">Upload File</option>
            <option value="Generate PRD">Generate PRD</option>
          </select>
        </div>
      </div>
    </div>
  `;

  const footerHtml = `
    <button class="btn btn-secondary" onclick="document.getElementById('app-modal-backdrop').classList.remove('active')">Cancel</button>
    <button class="btn btn-primary" id="submit-create-segment-btn">Create Segment</button>
  `;

  const backdrop = openModal("Create Behavioural Segment", bodyHtml, footerHtml);

  backdrop.querySelector('#submit-create-segment-btn')?.addEventListener('click', () => {
    const nameInput = backdrop.querySelector('#new-segment-name');
    const name = (nameInput.value || '').trim();
    if (!name) {
      showToast('Please enter a segment name', 'warning');
      nameInput.focus();
      return;
    }

    const desc = (backdrop.querySelector('#new-segment-desc').value || '').trim();
    const field = backdrop.querySelector('#new-segment-field').value;
    const val = backdrop.querySelector('#new-segment-val').value;

    const count = Math.floor(Math.random() * 2000) + 500;

    appState.createSegment({
      id: `seg_${Date.now()}`,
      name: name,
      count: count.toLocaleString(),
      rawCount: count,
      pct: Math.round((count / 12482) * 100),
      description: desc || "Custom user behavioral segment.",
      avgSession: "4m 10s",
      adoption: "78%",
      updatedTime: "Just now",
      conditions: [
        { prefix: "IF", field: field, operator: "is", value: val, freq: "at least once" }
      ]
    });

    closeModal();
    showToast(`Created segment '${name}'!`, 'success');
  });
}

/**
 * Edit Funnel Modal
 */
export function openEditFunnelModal(steps) {
  const bodyHtml = `
    <div>
      <p style="font-size:0.8rem; color:var(--text-secondary); margin-bottom:1rem;">
        Modify and reorder steps for conversion analysis:
      </p>
      <div style="display:flex; flex-direction:column; gap:0.6rem;">
        ${steps.map((s, i) => `
          <div style="display:flex; align-items:center; gap:0.5rem; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08); padding:0.6rem 0.85rem; border-radius:6px;">
            <span style="font-weight:700; color:var(--primary-light);">${i + 1}.</span>
            <input type="text" class="search-input funnel-step-input" value="${s.name}" style="flex:1;" />
            <span style="font-size:0.75rem; color:var(--text-secondary); font-family:var(--font-mono);">${s.users}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  const footerHtml = `
    <button class="btn btn-secondary" onclick="document.getElementById('app-modal-backdrop').classList.remove('active')">Cancel</button>
    <button class="btn btn-primary" id="save-funnel-steps-btn">Save Changes</button>
  `;

  const backdrop = openModal("Edit Funnel Steps", bodyHtml, footerHtml);

  backdrop.querySelector('#save-funnel-steps-btn')?.addEventListener('click', () => {
    const inputs = backdrop.querySelectorAll('.funnel-step-input');
    inputs.forEach((inp, idx) => {
      if (steps[idx]) steps[idx].name = inp.value;
    });
    closeModal();
    appState.notify();
    showToast('Updated funnel steps', 'success');
  });
}

/**
 * Filter Modal (+ Add Filter)
 */
export function openFilterModal() {
  const bodyHtml = `
    <div style="display:flex; flex-direction:column; gap:1rem;">
      <div>
        <label style="display:block; font-size:0.75rem; color:var(--text-secondary); margin-bottom:0.35rem;">Filter Property</label>
        <select class="select-control" id="filter-property" style="width:100%;">
          <option value="device">Device Type</option>
          <option value="country">User Country</option>
          <option value="browser">Browser</option>
          <option value="status">Account Status</option>
        </select>
      </div>

      <div>
        <label style="display:block; font-size:0.75rem; color:var(--text-secondary); margin-bottom:0.35rem;">Operator</label>
        <select class="select-control" id="filter-operator" style="width:100%;">
          <option value="equals">equals</option>
          <option value="not_equals">does not equal</option>
          <option value="contains">contains</option>
        </select>
      </div>

      <div>
        <label style="display:block; font-size:0.75rem; color:var(--text-secondary); margin-bottom:0.35rem;">Value</label>
        <input type="text" id="filter-value" class="search-input" value="Desktop" style="width:100%;" />
      </div>
    </div>
  `;

  const footerHtml = `
    <button class="btn btn-secondary" onclick="document.getElementById('app-modal-backdrop').classList.remove('active')">Cancel</button>
    <button class="btn btn-primary" id="apply-filter-btn">Apply Filter</button>
  `;

  const backdrop = openModal("Add Telemetry Filter", bodyHtml, footerHtml);

  backdrop.querySelector('#apply-filter-btn')?.addEventListener('click', () => {
    const prop = backdrop.querySelector('#filter-property').value;
    const val = backdrop.querySelector('#filter-value').value;
    closeModal();
    showToast(`Applied filter: ${prop} = '${val}'`, 'success');
  });
}

/**
 * User Details Profile Modal
 */
export function openUserDetailsModal(user) {
  const bodyHtml = `
    <div style="display:flex; flex-direction:column; gap:1.25rem;">
      <div style="display:flex; align-items:center; gap:0.85rem; padding-bottom:1rem; border-bottom:1px solid rgba(255,255,255,0.06);">
        <div class="user-avatar-circle ${user.avatarClass || 'avatar-blue'}" style="width:44px; height:44px; font-size:1rem;">
          ${user.initials}
        </div>
        <div>
          <h4 style="font-size:1.1rem; color:#fff; font-weight:700;">${user.name}</h4>
          <span style="font-size:0.8rem; color:var(--text-secondary);">${user.email}</span>
        </div>
        <span class="badge ${user.status === 'Active' ? 'badge-success' : 'badge-gray'}" style="margin-left:auto;">
          ${user.status}
        </span>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.85rem; font-size:0.8rem;">
        <div style="background:rgba(255,255,255,0.02); padding:0.75rem; border-radius:6px; border:1px solid rgba(255,255,255,0.06);">
          <span style="color:var(--text-muted); display:block; font-size:0.7rem;">Signup Date</span>
          <strong style="color:#fff;">${user.signupDate}</strong>
        </div>
        <div style="background:rgba(255,255,255,0.02); padding:0.75rem; border-radius:6px; border:1px solid rgba(255,255,255,0.06);">
          <span style="color:var(--text-muted); display:block; font-size:0.7rem;">Last Active</span>
          <strong style="color:#60a5fa;">${user.lastActive}</strong>
        </div>
        <div style="background:rgba(255,255,255,0.02); padding:0.75rem; border-radius:6px; border:1px solid rgba(255,255,255,0.06);">
          <span style="color:var(--text-muted); display:block; font-size:0.7rem;">Active Devices</span>
          <strong style="color:#fff;">${(user.devices || []).join(', ')}</strong>
        </div>
        <div style="background:rgba(255,255,255,0.02); padding:0.75rem; border-radius:6px; border:1px solid rgba(255,255,255,0.06);">
          <span style="color:var(--text-muted); display:block; font-size:0.7rem;">User Segment</span>
          <strong style="color:var(--primary-light);">High Intent</strong>
        </div>
      </div>

      <div>
        <span style="font-size:0.8rem; font-weight:600; color:#fff; display:block; margin-bottom:0.5rem;">Recent Activity Timeline</span>
        <div style="display:flex; flex-direction:column; gap:0.4rem; font-size:0.78rem;">
          <div style="display:flex; justify-content:space-between; padding:0.4rem; background:rgba(255,255,255,0.02); border-radius:4px;">
            <span>Project Created &bull; 'Fintech Hub'</span>
            <span style="color:var(--text-muted);">${user.lastActive}</span>
          </div>
          <div style="display:flex; justify-content:space-between; padding:0.4rem; background:rgba(255,255,255,0.02); border-radius:4px;">
            <span>Generated PRD &bull; 'Auth Module'</span>
            <span style="color:var(--text-muted);">1 hour ago</span>
          </div>
        </div>
      </div>
    </div>
  `;

  const footerHtml = `
    <button class="btn btn-secondary" onclick="document.getElementById('app-modal-backdrop').classList.remove('active')">Close</button>
    <button class="btn btn-primary" id="view-user-session-btn">Watch Session</button>
  `;

  const backdrop = openModal(`User Telemetry &bull; ${user.name}`, bodyHtml, footerHtml);

  backdrop.querySelector('#view-user-session-btn')?.addEventListener('click', () => {
    closeModal();
    appState.switchTab('replay');
    showToast(`Loading session replay for ${user.name}`, 'info');
  });
}

/**
 * AI Generated Report Modal
 */
export function openAIReportModal(insightsData) {
  const bodyHtml = `
    <div style="display:flex; flex-direction:column; gap:1.25rem;">
      <div style="background:rgba(37,99,235,0.12); border:1px solid rgba(59,130,246,0.3); border-radius:8px; padding:1rem;">
        <h4 style="color:#60a5fa; font-weight:700; margin-bottom:0.35rem;">Executive Summary</h4>
        <p style="font-size:0.8125rem; color:#e2e8f0; line-height:1.5;">
          ${insightsData.aiSummary}
        </p>
      </div>

      <div>
        <h5 style="font-size:0.85rem; color:#fff; font-weight:600; margin-bottom:0.5rem;">Key Recommended Actions</h5>
        <ul style="font-size:0.8rem; color:var(--text-secondary); line-height:1.6; padding-left:1.25rem;">
          <li>Implement frictionless single-sign-on on profile setup to reduce the 38% drop-off.</li>
          <li>Optimize mobile performance for core canvas interactions where mobile engagement is 2.3x higher.</li>
          <li>Promote PRD generator feature through onboarding tips.</li>
        </ul>
      </div>
    </div>
  `;

  const footerHtml = `
    <button class="btn btn-secondary" onclick="document.getElementById('app-modal-backdrop').classList.remove('active')">Close</button>
    <button class="btn btn-primary" id="download-ai-report-btn">Download PDF</button>
  `;

  const backdrop = openModal("AI Product Intelligence Report", bodyHtml, footerHtml);

  backdrop.querySelector('#download-ai-report-btn')?.addEventListener('click', () => {
    closeModal();
    showToast('Downloaded AI Intelligence Report summary', 'success');
  });
}

/**
 * Search Modal
 */
export function openSearchModal() {
  const bodyHtml = `
    <div>
      <input type="text" id="global-search-input" class="search-input" placeholder="Search events, users, features, segments..." style="width:100%; font-size:0.9rem; padding:0.6rem 1rem;" autofocus />
      <div id="search-results-box" style="margin-top:1rem; display:flex; flex-direction:column; gap:0.5rem; max-height:220px; overflow-y:auto;">
        <div style="font-size:0.75rem; color:var(--text-muted); text-transform:uppercase;">Quick Links</div>
        <div class="search-result-item" data-tab="events" style="padding:0.5rem; background:rgba(255,255,255,0.03); border-radius:4px; cursor:pointer;">⚡ Events Telemetry</div>
        <div class="search-result-item" data-tab="users" style="padding:0.5rem; background:rgba(255,255,255,0.03); border-radius:4px; cursor:pointer;">👥 User Directory</div>
        <div class="search-result-item" data-tab="features" style="padding:0.5rem; background:rgba(255,255,255,0.03); border-radius:4px; cursor:pointer;">⭐ Feature Adoption</div>
        <div class="search-result-item" data-tab="funnels" style="padding:0.5rem; background:rgba(255,255,255,0.03); border-radius:4px; cursor:pointer;">🔽 Funnel Drop-offs</div>
      </div>
    </div>
  `;

  const backdrop = openModal("Quick Navigator", bodyHtml);

  backdrop.querySelectorAll('.search-result-item').forEach(item => {
    item.addEventListener('click', () => {
      const tab = item.getAttribute('data-tab');
      closeModal();
      appState.switchTab(tab);
    });
  });
}

/**
 * Upload Dataset Modal
 */
export function openUploadModal() {
  const bodyHtml = `
    <div style="text-align:center; padding:1.5rem;">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2" style="margin-bottom:0.75rem;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
      <h4 style="color:#fff; font-size:1.05rem; margin-bottom:0.35rem;">Upload Dataset</h4>
      <p style="font-size:0.8rem; color:var(--text-secondary); margin-bottom:1rem;">Select a CSV or JSON telemetry export to analyze.</p>
      <input type="file" id="modal-file-input" accept=".csv,.json" style="display:none;" />
      <button class="btn btn-primary" onclick="document.getElementById('modal-file-input').click()">Browse Files</button>
    </div>
  `;

  const backdrop = openModal("Import Analytics Dataset", bodyHtml);

  const fileInput = backdrop.querySelector('#modal-file-input');
  fileInput?.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) {
      try {
        await appState.loadCustomFile(file);
        closeModal();
        showToast(`Loaded ${file.name} successfully`, 'success');
      } catch (err) {
        showToast(`Error: ${err.message}`, 'danger');
      }
    }
  });
}

/**
 * AI PM Copilot Modal (Ask PM Copilot)
 */
export function openCopilotModal() {
  const bodyHtml = `
    <div class="copilot-chat-modal" style="display:flex; flex-direction:column; gap:1.25rem;">
      <div style="display:flex; align-items:center; gap:0.75rem; padding:0.75rem 1rem; background:rgba(59,130,246,0.12); border:1px solid rgba(59,130,246,0.25); border-radius:10px;">
        <div style="width:32px; height:32px; border-radius:8px; background:linear-gradient(135deg, #3b82f6, #8b5cf6); display:flex; align-items:center; justify-content:center; color:#fff; font-weight:700;">✦</div>
        <div>
          <div style="font-weight:700; color:#fff; font-size:0.85rem;">AI PM Copilot • Live Telemetry Agent</div>
          <div style="font-size:0.75rem; color:#94a3b8;">Analyzing real-time events across Jira, Figma, Linear, GitHub, GA4 & PostHog.</div>
        </div>
      </div>

      <div id="copilot-thread" style="display:flex; flex-direction:column; gap:0.85rem; max-height:280px; overflow-y:auto; padding-right:4px;">
        <div style="display:flex; gap:0.6rem; align-items:flex-start;">
          <div style="width:26px; height:26px; border-radius:50%; background:#2563eb; display:flex; align-items:center; justify-content:center; font-size:0.7rem; color:#fff; flex-shrink:0;">AI</div>
          <div style="background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.08); border-radius:8px; padding:0.7rem 0.85rem; font-size:0.82rem; color:#e2e8f0; line-height:1.45;">
            Hello! I'm your AI PM Copilot. What product decisions or behavioural telemetry insights can I uncover for you today?
          </div>
        </div>
      </div>

      <div>
        <div style="font-size:0.72rem; color:#64748b; margin-bottom:0.4rem; text-transform:uppercase; font-weight:600;">Suggested Questions:</div>
        <div style="display:flex; flex-wrap:wrap; gap:0.4rem;" id="copilot-suggestions">
          <button class="copilot-chip" style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); border-radius:9999px; padding:4px 10px; font-size:0.74rem; color:#cbd5e1; cursor:pointer;">What is causing drop-off in Onboarding funnel?</button>
          <button class="copilot-chip" style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); border-radius:9999px; padding:4px 10px; font-size:0.74rem; color:#cbd5e1; cursor:pointer;">Compare Enterprise vs SMB 30-day retention</button>
          <button class="copilot-chip" style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); border-radius:9999px; padding:4px 10px; font-size:0.74rem; color:#cbd5e1; cursor:pointer;">Summarize top feature adoption trends this week</button>
        </div>
      </div>

      <div style="display:flex; gap:0.5rem; align-items:center; border-top:1px solid rgba(255,255,255,0.08); padding-top:0.75rem;">
        <input type="text" id="copilot-query-input" class="search-input" placeholder="Ask AI Copilot about any user cohort, funnel, or ticket..." style="flex:1; padding:0.6rem 0.9rem;" />
        <button id="copilot-send-btn" class="btn btn-primary" style="padding:0.6rem 1.1rem; display:flex; align-items:center; gap:4px;">
          <span>Ask</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
        </button>
      </div>
    </div>
  `;

  const backdrop = openModal("AI PM Copilot", bodyHtml);
  const thread = backdrop.querySelector('#copilot-thread');
  const input = backdrop.querySelector('#copilot-query-input');
  const sendBtn = backdrop.querySelector('#copilot-send-btn');

  function handleQuery(text) {
    if (!text.trim()) return;
    const userMsg = document.createElement('div');
    userMsg.style.cssText = 'display:flex; justify-content:flex-end; gap:0.6rem; align-items:flex-start;';
    userMsg.innerHTML = `
      <div style="background:#2563eb; color:#fff; border-radius:8px; padding:0.6rem 0.85rem; font-size:0.82rem; max-width:80%;">
        ${text}
      </div>
    `;
    thread.appendChild(userMsg);
    input.value = '';
    thread.scrollTop = thread.scrollHeight;

    setTimeout(() => {
      const aiReply = document.createElement('div');
      aiReply.style.cssText = 'display:flex; gap:0.6rem; align-items:flex-start;';
      aiReply.innerHTML = `
        <div style="width:26px; height:26px; border-radius:50%; background:#2563eb; display:flex; align-items:center; justify-content:center; font-size:0.7rem; color:#fff; flex-shrink:0;">AI</div>
        <div style="background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.08); border-radius:8px; padding:0.7rem 0.85rem; font-size:0.82rem; color:#e2e8f0; line-height:1.45;">
          <strong>Insight Synthesis:</strong> Based on 24,190 live events from GA4 & PostHog, Step 2 (Invite Team) experiences a <strong>24.6% friction drop</strong>. Users connecting Slack or GitHub integrations showed a <strong>+38% higher completion rate</strong>. Recommendation: move third-party OAuth earlier in the onboarding flow.
        </div>
      `;
      thread.appendChild(aiReply);
      thread.scrollTop = thread.scrollHeight;
    }, 600);
  }

  sendBtn?.addEventListener('click', () => handleQuery(input.value));
  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleQuery(input.value);
  });

  backdrop.querySelectorAll('.copilot-chip').forEach(chip => {
    chip.addEventListener('click', () => handleQuery(chip.textContent));
  });
}

/**
 * Watch Overview Modal
 */
export function openWatchOverviewModal() {
  const bodyHtml = `
    <div style="display:flex; flex-direction:column; gap:1.25rem;">
      <div style="position:relative; width:100%; height:260px; border-radius:14px; overflow:hidden; border:1px solid rgba(255,255,255,0.12); background-image:linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.75)), url('./assets/mountains-bg.jpg'); background-size:cover; background-position:center; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center;">
        <div style="width:58px; height:58px; border-radius:50%; background:rgba(255,255,255,0.9); display:flex; align-items:center; justify-content:center; cursor:pointer; box-shadow:0 0 24px rgba(255,255,255,0.5); transition:transform 0.2s;" onmouseover="this.style.transform='scale(1.08)'" onmouseout="this.style.transform='scale(1)'">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="#0b101c" style="margin-left:3px;"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
        </div>
        <div style="margin-top:1rem; font-weight:700; color:#fff; font-size:1.05rem; text-shadow:0 2px 8px rgba(0,0,0,0.8);">KEEL • Product Intelligence OS Overview</div>
        <div style="font-size:0.78rem; color:#cbd5e1; margin-top:0.25rem;">2 min walkthrough: Real-time telemetry, Cohorts, and Predictive AI</div>
      </div>

      <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:0.75rem;">
        <div style="padding:0.75rem; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.07); border-radius:8px;">
          <div style="font-weight:700; color:#60a5fa; font-size:0.78rem; margin-bottom:2px;">1. Telemetry Sync</div>
          <div style="font-size:0.72rem; color:#94a3b8;">Real-time event streams from Jira, GitHub, PostHog, GA4</div>
        </div>
        <div style="padding:0.75rem; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.07); border-radius:8px;">
          <div style="font-weight:700; color:#34d399; font-size:0.78rem; margin-bottom:2px;">2. User Flows</div>
          <div style="font-size:0.72rem; color:#94a3b8;">Multi-step sankey pathways and high-dropoff detection</div>
        </div>
        <div style="padding:0.75rem; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.07); border-radius:8px;">
          <div style="font-weight:700; color:#f472b6; font-size:0.78rem; margin-bottom:2px;">3. AI Copilot</div>
          <div style="font-size:0.72rem; color:#94a3b8;">Instant behavioural answers and predictive roadmapping</div>
        </div>
      </div>
    </div>
  `;

  openModal("Product Overview Walkthrough", bodyHtml, `
    <button class="btn btn-secondary" onclick="document.getElementById('app-modal-backdrop').classList.remove('active')">Close</button>
  `);
}

