import { appState } from '../state.js';
import { showToast } from '../components/toast.js';

export function renderSessionReplayView(container) {
  const sessions = [
    { id: "user_2947", time: "3 min ago", duration: "1m 12s", device: "Desktop", active: true },
    { id: "user_1120", time: "8 min ago", duration: "1m 46s", device: "Mobile", active: false },
    { id: "user_8721", time: "15 min ago", duration: "2m 24s", device: "Desktop", active: false },
    { id: "user_2932", time: "24 min ago", duration: "4m 10s", device: "Mobile", active: false },
    { id: "user_8810", time: "32 min ago", duration: "2m 55s", device: "Desktop", active: false },
    { id: "user_4631", time: "1 hour ago", duration: "3m 33s", device: "Mobile", active: false },
    { id: "user_7712", time: "2 hours ago", duration: "5m 41s", device: "Desktop", active: false },
    { id: "user_2291", time: "3 hours ago", duration: "1m 18s", device: "Mobile", active: false }
  ];

  const html = `
    <!-- Screen 7: Session Replay Header -->
    <div class="view-header">
      <div class="view-titles">
        <h1 class="view-title">Session Replay</h1>
        <p class="view-subtitle">Watch real user sessions to understand behavior.</p>
      </div>
    </div>

    <!-- 2 Column Split Layout -->
    <div class="two-col-layout">
      <!-- Left Column: Sessions List -->
      <div class="dash-card" style="padding: 0.75rem;">
        <div style="margin-bottom: 0.5rem;">
          <div class="search-input-box" style="width: 100%;">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" id="replay-search-input" placeholder="Search user..." style="width:100%;" />
          </div>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:0.4rem; margin-bottom: 0.65rem;">
          <select class="select-control" style="width:100%;">
            <option value="All Users">All Users</option>
            <option value="Active">Active Users</option>
          </select>
          <select class="select-control" style="width:100%;">
            <option value="All Devices">All Devices</option>
            <option value="Desktop">Desktop</option>
            <option value="Mobile">Mobile</option>
          </select>
        </div>

        <!-- Session List -->
        <div style="display:flex; flex-direction:column; gap:0.35rem; max-height:430px; overflow-y:auto;" id="session-items-list">
          ${sessions.map(s => `
            <div class="session-item-row" data-id="${s.id}" style="padding: 7px 9px; border-radius: 6px; background: ${s.active ? 'rgba(59, 130, 246, 0.14)' : 'rgba(255, 255, 255, 0.02)'}; border: 1px solid ${s.active ? 'rgba(59, 130, 246, 0.35)' : 'transparent'}; cursor: pointer; display: flex; align-items: center; justify-content: space-between; transition: all var(--transition-fast);">
              <div style="display:flex; align-items:center; gap:0.5rem;">
                <div style="width:24px; height:24px; border-radius:50%; background:rgba(255,255,255,0.06); display:flex; align-items:center; justify-content:center; color:#60a5fa; font-size:0.65rem;">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                </div>
                <div>
                  <div style="font-size:0.75rem; font-weight:600; color:#fff;">${s.id}</div>
                  <div style="font-size:0.65rem; color:#8492a6;">${s.time}</div>
                </div>
              </div>

              <div style="text-align:right;">
                <div style="font-size:0.7rem; font-family:var(--font-mono); color:#cbd5e1;">${s.duration}</div>
                <div style="font-size:0.65rem; color:#64748b;">${s.device}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Right Column: Interactive Replay Player Window -->
      <div class="dash-card" style="padding: 0.85rem; display: flex; flex-direction: column;">
        <!-- Player Tabs -->
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 0.65rem; border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom: 0.5rem;">
          <div style="display:flex; gap:0.4rem;">
            <button class="btn btn-secondary" style="background:rgba(255,255,255,0.09); color:#fff; font-weight:600;">Session Replay</button>
            <button class="btn btn-secondary" style="border:none; background:transparent;">User Journey</button>
            <button class="btn btn-secondary" style="border:none; background:transparent;">Events (16)</button>
          </div>
          <span style="font-size:0.7rem; color:#94a3b8; font-family:var(--font-mono);">Session ID: user_2947</span>
        </div>

        <!-- Simulated Screen Viewport with Animated Cursor matching Screen 7 -->
        <div id="replay-screen-viewport" style="position:relative; width:100%; height:320px; background:#070a12; border-radius:8px; border:1px solid rgba(255,255,255,0.08); overflow:hidden; display:flex;">
          <!-- Simulated Left Nav -->
          <div style="width:48px; border-right:1px solid rgba(255,255,255,0.06); background:#0a0e1a; padding:10px 0; display:flex; flex-direction:column; align-items:center; gap:12px;">
            <div style="width:20px; height:20px; border-radius:4px; background:#2563eb;"></div>
            <div style="width:16px; height:16px; border-radius:3px; background:rgba(255,255,255,0.1);"></div>
            <div style="width:16px; height:16px; border-radius:3px; background:rgba(255,255,255,0.1);"></div>
          </div>

          <!-- Simulated Content (Create Project Form) -->
          <div style="flex:1; padding:1.5rem; display:flex; flex-direction:column; align-items:center; justify-content:center;">
            <div style="width:340px; background:rgba(18,25,42,0.85); border:1px solid rgba(255,255,255,0.1); border-radius:10px; padding:1.25rem; box-shadow:0 12px 30px rgba(0,0,0,0.5);">
              <div style="font-weight:700; color:#fff; font-size:0.9rem; margin-bottom:0.75rem;">Create Project</div>
              <div style="margin-bottom:0.6rem;">
                <div style="font-size:0.68rem; color:#8492a6; margin-bottom:2px;">Project Name</div>
                <div style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.12); border-radius:5px; padding:5px 8px; font-size:0.75rem; color:#fff;" id="simulated-input-text">Behaviour Analysis</div>
              </div>
              <div style="margin-bottom:0.9rem;">
                <div style="font-size:0.68rem; color:#8492a6; margin-bottom:2px;">Description</div>
                <div style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.12); border-radius:5px; padding:5px 8px; font-size:0.72rem; color:#94a3b8;">User telemetry tracking</div>
              </div>
              <button style="width:100%; height:28px; background:#2563eb; color:#fff; font-size:0.75rem; font-weight:600; border-radius:5px; border:none;" id="simulated-submit-btn">Create Project</button>
            </div>
          </div>

          <!-- Animated Mouse Cursor Pointer -->
          <div id="simulated-cursor" style="position:absolute; left:48%; top:62%; pointer-events:none; transition: all 0.6s cubic-bezier(0.25, 1, 0.5, 1); z-index:10;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="#ffffff" stroke="#000" stroke-width="1.5">
              <path d="M3 3l7 18 3-7 7-3L3 3z"/>
            </svg>
          </div>
        </div>

        <!-- Video Player Controls Bar matching Screen 7 -->
        <div style="display:flex; align-items:center; gap:0.75rem; padding-top:0.75rem; margin-top:auto;">
          <button id="player-play-btn" style="width:28px; height:28px; border-radius:50%; background:#2563eb; color:#fff; border:none; display:flex; align-items:center; justify-content:center; cursor:pointer;">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          </button>

          <span style="font-size:0.72rem; font-family:var(--font-mono); color:#cbd5e1;" id="player-time-display">0:12 / 1:12</span>

          <!-- Scrubber Timeline with Event Tick Marks -->
          <div style="flex:1; height:6px; background:rgba(255,255,255,0.1); border-radius:3px; position:relative; cursor:pointer;" id="player-scrubber-track">
            <div style="width:17%; height:100%; background:#2563eb; border-radius:3px;" id="player-scrubber-fill"></div>
            <!-- Event Ticks -->
            <div style="position:absolute; left:12%; top:-2px; width:2px; height:10px; background:#f59e0b;" title="Event: Click Name Input"></div>
            <div style="position:absolute; left:45%; top:-2px; width:2px; height:10px; background:#06b6d4;" title="Event: Keystroke"></div>
            <div style="position:absolute; left:78%; top:-2px; width:2px; height:10px; background:#10b981;" title="Event: Submit Form"></div>
          </div>

          <select class="select-control" style="height:26px; font-size:0.7rem; width:55px;">
            <option value="1x" selected>1x</option>
            <option value="1.5x">1.5x</option>
            <option value="2x">2x</option>
          </select>

          <label style="display:flex; align-items:center; gap:4px; font-size:0.7rem; color:#94a3b8; cursor:pointer;">
            <input type="checkbox" checked /> Skip Inactivity
          </label>

          <button style="background:transparent; border:none; color:#94a3b8; cursor:pointer; padding:2px;" title="Fullscreen">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
          </button>
        </div>
      </div>
    </div>
  `;

  container.innerHTML = html;

  // Cursor movement animation simulation
  const cursor = container.querySelector('#simulated-cursor');
  let isPlaying = true;
  let animTimer = null;

  function animateCursor() {
    if (!cursor) return;
    const positions = [
      { x: '45%', y: '42%' },
      { x: '52%', y: '56%' },
      { x: '58%', y: '74%' },
      { x: '48%', y: '62%' }
    ];
    let idx = 0;
    animTimer = setInterval(() => {
      if (!isPlaying) return;
      idx = (idx + 1) % positions.length;
      cursor.style.left = positions[idx].x;
      cursor.style.top = positions[idx].y;
    }, 1800);
  }
  animateCursor();

  // Play / Pause toggle
  const playBtn = container.querySelector('#player-play-btn');
  playBtn?.addEventListener('click', () => {
    isPlaying = !isPlaying;
    playBtn.innerHTML = isPlaying
      ? `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>`
      : `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;
    showToast(isPlaying ? 'Resumed Session Replay' : 'Paused Session Replay', 'info');
  });

  // Session selector clicks
  container.querySelectorAll('.session-item-row').forEach(row => {
    row.addEventListener('click', () => {
      container.querySelectorAll('.session-item-row').forEach(r => {
        r.style.background = 'rgba(255, 255, 255, 0.02)';
        r.style.borderColor = 'transparent';
      });
      row.style.background = 'rgba(59, 130, 246, 0.14)';
      row.style.borderColor = 'rgba(59, 130, 246, 0.35)';
      const id = row.getAttribute('data-id');
      showToast(`Loaded ${id} telemetry replay track`, 'info');
    });
  });
}
