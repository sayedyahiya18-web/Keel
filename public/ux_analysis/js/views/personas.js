/**
 * KEEL UX Analyst - 4. User Personas View
 * Exact visual replication of Screen 4 in reference image.
 */

import { state } from '../state.js';
import { renderUsagePatternBars, renderDeviceDonut } from '../components/charts.js';

export function renderPersonas(container) {
  const p = state.personas;
  const currentPersona = p.details[p.activePersonaId] || p.details['P-1'];

  container.innerHTML = `
    <!-- Top Header Strip -->
    <div class="view-header-row">
      <div class="view-header-titles">
        <h1 class="view-title">User Personas</h1>
        <p class="view-subtitle">AI-generated user personas based on your research data.</p>
      </div>
    </div>

    <!-- Personas Layout -->
    <div class="personas-layout">
      <!-- Left Persona List Sidebar -->
      <div class="personas-sidebar-list">
        ${p.list.map(item => `
          <div class="persona-sidebar-card ${p.activePersonaId === item.id ? 'active' : ''}" data-id="${item.id}">
            <div style="display: flex; align-items: center; gap: 8px;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="${p.activePersonaId === item.id ? '#38bdf8' : '#94a3b8'}" stroke-width="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
              </svg>
              <div>
                <div class="persona-card-name">${item.name}</div>
                <div class="persona-card-share">${item.share}</div>
              </div>
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Right Detail Panel -->
      <div class="dashboard-panel">
        <!-- Hero Header -->
        <div class="persona-hero-header">
          <div class="persona-hero-avatar">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
            </svg>
          </div>

          <div class="persona-hero-info">
            <div class="persona-title-row">
              <div class="persona-hero-name">${currentPersona.name}</div>
              <div class="persona-hero-share-badge">${currentPersona.shareText}</div>
            </div>
            <div class="persona-quote-text">${currentPersona.quote}</div>
            <div class="persona-tags-row">
              ${currentPersona.tags.map(t => `<span class="persona-demo-tag">${t}</span>`).join('')}
            </div>
          </div>
        </div>

        <!-- 3 Columns Grid: Goals, Pain Points, Key Behaviours -->
        <div class="persona-3col-grid">
          <!-- Goals -->
          <div class="persona-bullet-card">
            <div class="persona-bullet-title">Goals</div>
            <ul class="persona-bullet-list">
              ${currentPersona.goals.map(g => `<li>${g}</li>`).join('')}
            </ul>
          </div>

          <!-- Pain Points -->
          <div class="persona-bullet-card">
            <div class="persona-bullet-title">Pain Points</div>
            <ul class="persona-bullet-list">
              ${currentPersona.painPoints.map(pt => `<li>${pt}</li>`).join('')}
            </ul>
          </div>

          <!-- Key Behaviours -->
          <div class="persona-bullet-card">
            <div class="persona-bullet-title">Key Behaviours</div>
            <ul class="persona-bullet-list">
              ${currentPersona.behaviours.map(b => `<li>${b}</li>`).join('')}
            </ul>
          </div>
        </div>

        <!-- Sub Navigation Tabs -->
        <div class="persona-subnav-row">
          <button class="persona-subnav-pill active">Behaviour</button>
          <button class="persona-subnav-pill">Top Issues</button>
          <button class="persona-subnav-pill">Journey Map</button>
          <button class="persona-subnav-pill">Quotes</button>
        </div>

        <!-- 3 Analytics Widgets Row -->
        <div class="persona-analytics-grid">
          <!-- 1. Usage Pattern -->
          <div class="persona-bullet-card">
            <div class="persona-bullet-title">Usage Pattern</div>
            <div id="personaUsageChartBox"></div>
          </div>

          <!-- 2. Device Preference -->
          <div class="persona-bullet-card">
            <div class="persona-bullet-title">Device Preference</div>
            <div id="personaDeviceChartBox"></div>
          </div>

          <!-- 3. Top Features Used -->
          <div class="persona-bullet-card">
            <div class="persona-bullet-title">Top Features Used</div>
            <div style="display: flex; flex-direction: column; gap: 7px; margin-top: 4px;">
              ${currentPersona.featuresUsed.map(f => `
                <div>
                  <div style="display: flex; justify-content: space-between; font-size: 11px; margin-bottom: 2px;">
                    <span style="color: #cbd5e1;">${f.name}</span>
                    <span style="color: #64748b; font-weight: 600;">${f.pct}%</span>
                  </div>
                  <div style="width: 100%; height: 5px; background: rgba(255,255,255,0.06); border-radius: 3px; overflow: hidden;">
                    <div style="width: ${f.pct}%; height: 100%; background: #2563eb; border-radius: 3px;"></div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Render SVG sub-charts
  renderUsagePatternBars(container.querySelector('#personaUsageChartBox'));
  renderDeviceDonut(container.querySelector('#personaDeviceChartBox'));

  // Switch persona
  container.querySelectorAll('.persona-sidebar-card').forEach(card => {
    card.addEventListener('click', () => {
      p.activePersonaId = card.dataset.id;
      renderPersonas(container);
    });
  });

  // Switch persona sub-tab
  container.querySelectorAll('.persona-subnav-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.persona-subnav-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });
}
