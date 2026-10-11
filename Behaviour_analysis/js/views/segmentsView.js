import { appState } from '../state.js';
import { showToast } from '../components/toast.js';

export function renderSegmentsView(container) {
  const segments = [
    { id: "all", name: "All Users", count: "12,482", active: false },
    { id: "active", name: "Active Users", count: "7,620", active: false },
    { id: "new", name: "New Users", count: "4,210", active: false },
    { id: "returning", name: "Returning Users", count: "8,272", active: false },
    { id: "high_intent", name: "High Intent Users", count: "2,840", active: true },
    { id: "churn_risk", name: "Churn Risk", count: "1,120", active: false },
    { id: "power", name: "Power Users", count: "1,950", active: false },
    { id: "mobile", name: "Mobile Users", count: "5,420", active: false }
  ];

  const html = `
    <!-- Screen 8: Segments Header -->
    <div class="view-header">
      <div class="view-titles">
        <h1 class="view-title">Segments</h1>
        <p class="view-subtitle">Group users based on behavior, attributes, or events.</p>
      </div>

      <div class="view-controls">
        <button class="btn btn-primary" id="btn-top-create-segment">
          + Create Segment
        </button>
      </div>
    </div>

    <!-- 2 Column Split Layout -->
    <div class="two-col-layout" style="grid-template-columns: 260px 1fr;">
      <!-- Left Column: Segments List -->
      <div class="dash-card" style="padding: 0.75rem;">
        <div style="display:flex; flex-direction:column; gap:0.25rem;" id="segments-list-box">
          ${segments.map(s => `
            <div class="segment-nav-item" data-id="${s.id}" style="padding: 7px 10px; border-radius: 6px; background: ${s.active ? 'rgba(59, 130, 246, 0.16)' : 'transparent'}; border: 1px solid ${s.active ? 'rgba(59, 130, 246, 0.35)' : 'transparent'}; cursor: pointer; display: flex; align-items: center; justify-content: space-between; transition: all var(--transition-fast);">
              <span style="font-size:0.75rem; font-weight:${s.active ? '600' : '500'}; color:${s.active ? '#60a5fa' : '#cbd5e1'};">${s.name}</span>
              <span style="font-size:0.7rem; font-family:var(--font-mono); color:${s.active ? '#93c5fd' : '#8492a6'};">${s.count}</span>
            </div>
          `).join('')}

          <div id="btn-add-segment-link" style="padding: 7px 10px; margin-top: 4px; border: 1px dashed rgba(255, 255, 255, 0.15); border-radius: 6px; font-size: 0.72rem; color: #60a5fa; cursor: pointer; text-align: center;">
            + Add Segment
          </div>
        </div>
      </div>

      <!-- Right Column: Segment Detail & Condition Builder matching Screen 8 -->
      <div class="dash-card" style="padding: 1rem 1.25rem; display: flex; flex-direction: column;">
        <div style="display:flex; align-items:flex-start; justify-content:space-between; margin-bottom: 0.85rem;">
          <div>
            <h2 style="font-size:1.15rem; font-weight:700; color:#ffffff; margin-bottom:2px;" id="segment-title-display">High Intent Users</h2>
            <p style="font-size:0.75rem; color:#8492a6;" id="segment-desc-display">Users who created a project and used core features within 7 days.</p>
            <div style="display:flex; align-items:center; gap:0.5rem; font-size:0.7rem; color:#64748b; margin-top:4px;">
              <span style="display:inline-block; width:5px; height:5px; border-radius:50%; background:#10b981;"></span>
              <span style="color:#cbd5e1; font-weight:600;">2,840 Users</span>
              <span>•</span>
              <span>Last updated 2 hours ago</span>
            </div>
          </div>

          <div style="display:flex; align-items:center; gap:0.4rem;">
            <button class="btn btn-secondary" id="btn-edit-segment">Edit</button>
            <span class="card-actions-menu">•••</span>
          </div>
        </div>

        <!-- Tabs -->
        <div style="display:flex; gap:0.4rem; border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom: 0.6rem; margin-bottom: 0.95rem;">
          <button class="btn btn-secondary" style="background:rgba(255,255,255,0.09); color:#fff; font-weight:600;">Conditions</button>
          <button class="btn btn-secondary" style="border:none; background:transparent;">User Overview</button>
          <button class="btn btn-secondary" style="border:none; background:transparent;">Recent Activity</button>
        </div>

        <!-- Rule Builder Box matching Screen 8 -->
        <div style="background:rgba(8,12,20,0.6); border:1px solid rgba(255,255,255,0.06); border-radius:8px; padding:1rem; margin-bottom:1rem;">
          <div style="font-size:0.7rem; color:#8492a6; font-weight:600; text-transform:uppercase; margin-bottom:0.75rem;">
            ALL of the following conditions match:
          </div>

          <div style="display:flex; flex-direction:column; gap:0.6rem;" id="conditions-list-container">
            <!-- Row 1 -->
            <div style="display:flex; align-items:center; gap:0.5rem;">
              <span style="width:36px; font-size:0.7rem; color:#64748b; font-weight:700;">AND</span>
              <select class="select-control" style="width:140px;">
                <option value="Event performed" selected>Event performed</option>
                <option value="Attribute">Attribute</option>
              </select>
              <select class="select-control" style="width:150px;">
                <option value="Create Project" selected>Create Project</option>
                <option value="Sign Up">Sign Up</option>
                <option value="Upload File">Upload File</option>
              </select>
              <select class="select-control" style="width:130px;">
                <option value="at least once" selected>at least once</option>
                <option value="&gt; 3 times">&gt; 3 times</option>
              </select>
            </div>

            <!-- Row 2 -->
            <div style="display:flex; align-items:center; gap:0.5rem;">
              <span style="width:36px; font-size:0.7rem; color:#64748b; font-weight:700;">AND</span>
              <select class="select-control" style="width:140px;">
                <option value="Event performed" selected>Event performed</option>
                <option value="Attribute">Attribute</option>
              </select>
              <select class="select-control" style="width:150px;">
                <option value="Generate PRD" selected>Generate PRD</option>
                <option value="AI Chat">AI Chat</option>
              </select>
              <select class="select-control" style="width:130px;">
                <option value="at least once" selected>at least once</option>
                <option value="&gt; 2 times">&gt; 2 times</option>
              </select>
            </div>

            <!-- Row 3 -->
            <div style="display:flex; align-items:center; gap:0.5rem;">
              <span style="width:36px; font-size:0.7rem; color:#64748b; font-weight:700;">AND</span>
              <select class="select-control" style="width:140px;">
                <option value="Time since signup" selected>Time since signup</option>
                <option value="Session count">Session count</option>
              </select>
              <select class="select-control" style="width:150px;">
                <option value="less than" selected>less than</option>
                <option value="greater than">greater than</option>
              </select>
              <select class="select-control" style="width:130px;">
                <option value="7 days" selected>7 days</option>
                <option value="14 days">14 days</option>
                <option value="30 days">30 days</option>
              </select>
            </div>
          </div>

          <div style="margin-top:0.75rem;">
            <button class="btn btn-secondary" id="btn-add-condition" style="font-size:0.7rem;">
              + Add condition
            </button>
          </div>
        </div>

        <!-- Footer Action -->
        <div style="display:flex; justify-content:flex-end; margin-top:auto;">
          <button class="btn btn-primary" id="btn-save-segment" style="padding:0 18px;">
            Save Segment
          </button>
        </div>
      </div>
    </div>
  `;

  container.innerHTML = html;

  // Segment items click
  container.querySelectorAll('.segment-nav-item').forEach(item => {
    item.addEventListener('click', () => {
      container.querySelectorAll('.segment-nav-item').forEach(i => {
        i.style.background = 'transparent';
        i.style.borderColor = 'transparent';
        i.querySelector('span').style.color = '#cbd5e1';
      });
      item.style.background = 'rgba(59, 130, 246, 0.16)';
      item.style.borderColor = 'rgba(59, 130, 246, 0.35)';
      item.querySelector('span').style.color = '#60a5fa';

      const name = item.querySelector('span').textContent;
      container.querySelector('#segment-title-display').textContent = name;
      showToast(`Selected segment: ${name}`, 'info');
    });
  });

  container.querySelector('#btn-save-segment')?.addEventListener('click', () => {
    showToast('High Intent Users segment conditions saved successfully!', 'success');
  });

  container.querySelector('#btn-top-create-segment')?.addEventListener('click', () => {
    showToast('New segment creator initiated', 'info');
  });

  container.querySelector('#btn-add-condition')?.addEventListener('click', () => {
    showToast('Added condition criteria clause', 'info');
  });
}
