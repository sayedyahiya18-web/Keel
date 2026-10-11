/**
 * Interactive Session Replay Player Component with simulated DOM wireframe & animated playback
 */

export class SessionPlayer {
  constructor(container, sessionData, onEventClick) {
    this.container = container;
    this.session = sessionData;
    this.onEventClick = onEventClick;

    this.isPlaying = false;
    this.currentTime = 0;
    this.duration = Math.min(180, this.session.durationSec || 120); // normalized display duration
    this.speed = 1;
    this.timer = null;

    this.render();
  }

  updateSession(newSession) {
    this.pause();
    this.session = newSession;
    this.currentTime = 0;
    this.duration = Math.min(180, this.session.durationSec || 120);
    this.render();
  }

  play() {
    this.isPlaying = true;
    const playBtn = this.container.querySelector('.player-play-btn');
    if (playBtn) playBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;

    const stepMs = 100;
    this.timer = setInterval(() => {
      this.currentTime += (stepMs / 1000) * this.speed * 2.5;
      if (this.currentTime >= this.duration) {
        this.currentTime = this.duration;
        this.pause();
      }
      this.updateProgress();
    }, stepMs);
  }

  pause() {
    this.isPlaying = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    const playBtn = this.container.querySelector('.player-play-btn');
    if (playBtn) playBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>`;
  }

  seek(seconds) {
    this.currentTime = Math.max(0, Math.min(this.duration, seconds));
    this.updateProgress();
  }

  toggleSpeed() {
    if (this.speed === 1) this.speed = 1.5;
    else if (this.speed === 1.5) this.speed = 2;
    else this.speed = 1;

    const speedBtn = this.container.querySelector('.player-speed-btn');
    if (speedBtn) speedBtn.textContent = `${this.speed}x`;
  }

  updateProgress() {
    const fill = this.container.querySelector('.player-timeline-fill');
    const timeDisplay = this.container.querySelector('.player-time-display');
    const cursor = this.container.querySelector('.simulated-cursor');

    const pct = (this.currentTime / this.duration) * 100;
    if (fill) fill.style.width = `${pct}%`;

    const curM = Math.floor(this.currentTime / 60);
    const curS = Math.floor(this.currentTime % 60);
    const durM = Math.floor(this.duration / 60);
    const durS = Math.floor(this.duration % 60);

    if (timeDisplay) {
      timeDisplay.textContent = `${curM}:${String(curS).padStart(2, '0')} / ${durM}:${String(durS).padStart(2, '0')}`;
    }

    // Animate cursor position smoothly across screen based on progress
    if (cursor) {
      const x = 30 + (Math.sin(this.currentTime * 1.4) * 0.4 + 0.5) * 60; // 30% to 90%
      const y = 25 + (Math.cos(this.currentTime * 1.1) * 0.35 + 0.5) * 55; // 25% to 80%
      cursor.style.left = `${x}%`;
      cursor.style.top = `${y}%`;
    }
  }

  render() {
    if (!this.container) return;
    this.container.innerHTML = '';

    const durM = Math.floor(this.duration / 60);
    const durS = Math.floor(this.duration % 60);

    const wireframes = this.session.wireframeScreens || [
      { title: "Dashboard Canvas", subtitle: "User navigated through metrics", action: "Interacted with funnel view" }
    ];

    const currentScreen = wireframes[0];

    // Markers on timeline
    let markersHtml = '';
    (this.session.events || []).forEach(evt => {
      const posPct = Math.min(98, ((evt.timeSec || 15) / this.duration) * 100);
      const isClick = evt.type === 'Click';
      markersHtml += `
        <div
          class="timeline-event-marker ${isClick ? 'click' : ''}"
          style="left: ${posPct}%;"
          title="${evt.time} - ${evt.name}"
        ></div>
      `;
    });

    const playerHtml = `
      <div class="player-screen-wrapper">
        <!-- Browser Chrome -->
        <div class="player-browser-chrome">
          <div class="browser-dots">
            <span class="browser-dot dot-red"></span>
            <span class="browser-dot dot-yellow"></span>
            <span class="browser-dot dot-green"></span>
          </div>
          <div class="browser-url-bar">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/></svg>
            <span>app.keel.analytics/project/${this.session.userId}</span>
          </div>
          <span style="font-size:0.7rem;color:var(--text-muted);font-family:var(--font-mono);">${this.session.device} • ${this.session.browser}</span>
        </div>

        <!-- Simulated Screen Content -->
        <div class="player-viewport">
          <div class="simulated-screen">
            <!-- Simulated Cursor -->
            <div class="simulated-cursor" style="left: 45%; top: 40%;">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="#f97316" stroke="#000" stroke-width="1.5">
                <polygon points="3 3 10 21 14 14 21 10 3 3"/>
              </svg>
            </div>

            <!-- Wireframe UI Reproduction -->
            <div style="background: rgba(255,255,255,0.03); border: 1px solid var(--border-color); border-radius: 8px; padding: 1.25rem; max-width: 520px; margin: 2rem auto; text-align: left;">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem;">
                <span class="badge badge-orange" style="font-size:0.7rem;">Active View: ${currentScreen.title}</span>
                <span style="font-size:0.72rem;color:var(--text-muted);">${this.session.timestamp}</span>
              </div>
              <h4 style="font-size:1.1rem;color:#fff;margin-bottom:0.35rem;">${currentScreen.subtitle}</h4>
              <p style="font-size:0.8rem;color:var(--text-secondary);margin-bottom:1.25rem;">
                Last user action recorded: <strong style="color:var(--primary-light);">${currentScreen.action}</strong>
              </p>
              
              <div style="display:flex;gap:0.75rem;">
                <div style="flex:1;background:rgba(255,255,255,0.02);border:1px dashed rgba(255,255,255,0.1);padding:0.75rem;border-radius:6px;font-size:0.72rem;">
                  <span style="color:var(--text-muted);">Pages Visited:</span>
                  <div style="font-size:1rem;color:#fff;font-weight:600;margin-top:2px;">${this.session.pagesCount}</div>
                </div>
                <div style="flex:1;background:rgba(255,255,255,0.02);border:1px dashed rgba(255,255,255,0.1);padding:0.75rem;border-radius:6px;font-size:0.72rem;">
                  <span style="color:var(--text-muted);">Total Duration:</span>
                  <div style="font-size:1rem;color:#fff;font-weight:600;margin-top:2px;">${this.session.duration}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Controls Bar -->
        <div class="player-controls-bar">
          <div class="player-timeline-track">
            <div class="player-timeline-fill" style="width: 0%;"></div>
            ${markersHtml}
          </div>
          <div class="player-buttons-row">
            <div style="display:flex;align-items:center;gap:0.75rem;">
              <button class="btn btn-ghost btn-sm player-play-btn" style="padding:4px 8px;">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
              </button>
              <span class="player-time-display">0:00 / ${durM}:${String(durS).padStart(2, '0')}</span>
            </div>
            <div style="display:flex;align-items:center;gap:0.5rem;">
              <button class="btn btn-secondary btn-sm player-speed-btn" style="padding:2px 8px;font-size:0.72rem;">1x</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.container.innerHTML = playerHtml;

    // Attach control events
    const playBtn = this.container.querySelector('.player-play-btn');
    playBtn.addEventListener('click', () => {
      if (this.isPlaying) this.pause();
      else this.play();
    });

    const speedBtn = this.container.querySelector('.player-speed-btn');
    speedBtn.addEventListener('click', () => this.toggleSpeed());

    const track = this.container.querySelector('.player-timeline-track');
    track.addEventListener('click', (e) => {
      const rect = track.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const targetPct = Math.max(0, Math.min(1, clickX / rect.width));
      this.seek(targetPct * this.duration);
    });
  }
}
