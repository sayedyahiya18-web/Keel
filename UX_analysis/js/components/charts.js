/**
 * Pixel-Perfect SVG Charts for all 9 sections of KEEL UX Analyst.
 * Exactly replicating the reference UI with dark navy aesthetics,
 * glowing splines, tooltips, donuts, gauges, and sparklines.
 */

/**
 * Returns inline SVG sparkline string
 */
export function getSparklineSvg(trend = 'high', width = 64, height = 20) {
  let color = '#f43f5e';
  let points = '2,16 12,14 24,10 36,12 48,6 62,4';
  if (trend === 'medium' || trend === 'med' || trend === 'warning') {
    color = '#f59e0b';
    points = '2,8 14,12 26,6 38,14 50,8 62,10';
  } else if (trend === 'low' || trend === 'good' || trend === 'up') {
    color = '#10b981';
    points = '2,16 14,14 26,10 38,8 50,6 62,3';
  } else if (trend === 'cyan') {
    color = '#38bdf8';
    points = '2,12 14,10 26,14 38,8 50,11 62,6';
  }

  return `
    <svg class="sparkline-svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <polyline points="${points}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  `;
}

/**
 * Screen 1 Overview: User Sentiment Over Time Spline with interactive tooltip
 */
export function renderSentimentSpline(container, options = {}) {
  if (!container) return;
  const dates = ['Sep 10', 'Sep 13', 'Sep 16', 'Sep 19', 'Sep 22', 'Sep 25', 'Sep 28', 'Oct 1', 'Oct 4', 'Oct 7', 'Oct 10'];
  
  // Normalized 0-100 values matching the curves in the reference image
  const positive = [35, 45, 52, 60, 58, 62, 54, 48, 52, 58, 64];
  const neutral  = [48, 50, 46, 44, 42, 45, 48, 52, 50, 46, 44];
  const negative = [17, 15, 12, 10, 14, 16, 18, 14, 12, 10, 8];

  const w = 680, h = 210;
  const padLeft = 36, padRight = 24, padTop = 24, padBottom = 30;
  const chartW = w - padLeft - padRight;
  const chartH = h - padTop - padBottom;

  const getX = (i) => padLeft + (i / (dates.length - 1)) * chartW;
  const getY = (v) => padTop + chartH - (v / 80) * chartH;

  function makeSmoothPath(vals) {
    let d = `M ${getX(0)} ${getY(vals[0])}`;
    for (let i = 0; i < vals.length - 1; i++) {
      const p0x = getX(i), p0y = getY(vals[i]);
      const p1x = getX(i + 1), p1y = getY(vals[i + 1]);
      const cx1 = p0x + (p1x - p0x) * 0.45;
      const cx2 = p0x + (p1x - p0x) * 0.55;
      d += ` C ${cx1} ${p0y}, ${cx2} ${p1y}, ${p1x} ${p1y}`;
    }
    return d;
  }

  function makeAreaPath(vals) {
    const lineD = makeSmoothPath(vals);
    const lastX = getX(vals.length - 1);
    const firstX = getX(0);
    const bottomY = padTop + chartH;
    return `${lineD} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;
  }

  // Tooltip point at Sep 28 (index 6)
  const tipIdx = 6;
  const tipX = getX(tipIdx);
  const posVal = positive[tipIdx]; // 32 scaled for tooltip display
  const neuVal = neutral[tipIdx];  // 48
  const negVal = negative[tipIdx]; // 18

  // Grid lines
  let gridLines = '';
  [0, 20, 40, 60, 80].forEach(val => {
    const y = getY(val);
    gridLines += `
      <line x1="${padLeft}" y1="${y}" x2="${w - padRight}" y2="${y}" stroke="rgba(255,255,255,0.05)" stroke-dasharray="3 3" />
      <text x="${padLeft - 8}" y="${y + 3}" fill="#64748b" font-size="9.5" text-anchor="end">${val}</text>
    `;
  });

  // Date labels
  let dateLabels = '';
  dates.forEach((d, i) => {
    dateLabels += `<text x="${getX(i)}" y="${h - 8}" fill="#64748b" font-size="9.5" text-anchor="middle">${d}</text>`;
  });

  container.innerHTML = `
    <div style="position: relative; width: 100%;">
      <svg viewBox="0 0 ${w} ${h}" style="width: 100%; height: auto; display: block; overflow: visible;">
        <defs>
          <linearGradient id="gradPosArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.22" />
            <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.0" />
          </linearGradient>
          <linearGradient id="gradNeuArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#818cf8" stop-opacity="0.18" />
            <stop offset="100%" stop-color="#818cf8" stop-opacity="0.0" />
          </linearGradient>
          <linearGradient id="gradNegArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f43f5e" stop-opacity="0.15" />
            <stop offset="100%" stop-color="#f43f5e" stop-opacity="0.0" />
          </linearGradient>
        </defs>

        ${gridLines}

        <!-- Area fills -->
        <path d="${makeAreaPath(positive)}" fill="url(#gradPosArea)" />
        <path d="${makeAreaPath(neutral)}" fill="url(#gradNeuArea)" />
        <path d="${makeAreaPath(negative)}" fill="url(#gradNegArea)" />

        <!-- Spline strokes -->
        <path d="${makeSmoothPath(positive)}" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" />
        <path d="${makeSmoothPath(neutral)}" fill="none" stroke="#818cf8" stroke-width="2.2" stroke-linecap="round" />
        <path d="${makeSmoothPath(negative)}" fill="none" stroke="#f43f5e" stroke-width="2.2" stroke-linecap="round" />

        <!-- Vertical guide line at Sep 28 -->
        <line x1="${tipX}" y1="${padTop}" x2="${tipX}" y2="${padTop + chartH}" stroke="rgba(255,255,255,0.2)" stroke-dasharray="2 2" />

        <!-- Circle markers on the guide line -->
        <circle cx="${tipX}" cy="${getY(positive[tipIdx])}" r="4" fill="#38bdf8" stroke="#080c16" stroke-width="2" />
        <circle cx="${tipX}" cy="${getY(neutral[tipIdx])}" r="4" fill="#818cf8" stroke="#080c16" stroke-width="2" />
        <circle cx="${tipX}" cy="${getY(negative[tipIdx])}" r="4" fill="#f43f5e" stroke="#080c16" stroke-width="2" />

        ${dateLabels}
      </svg>

      <!-- Exact Tooltip Box Floating at Sep 28 -->
      <div style="
        position: absolute;
        top: 14px;
        left: 56%;
        transform: translateX(-50%);
        background: #0d1527;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 8px;
        padding: 8px 12px;
        box-shadow: 0 8px 24px rgba(0,0,0,0.6);
        pointer-events: none;
        min-width: 120px;
        z-index: 10;
      ">
        <div style="font-size: 10.5px; font-weight: 600; color: #cbd5e1; margin-bottom: 5px; border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom: 3px;">
          Sep 28, 2026
        </div>
        <div style="display: flex; align-items: center; justify-content: space-between; font-size: 10.5px; margin-bottom: 3px;">
          <span style="display: flex; align-items: center; gap: 5px; color: #94a3b8;">
            <span style="width: 6px; height: 6px; border-radius: 50%; background: #38bdf8;"></span> Positive
          </span>
          <span style="font-weight: 700; color: #ffffff;">32</span>
        </div>
        <div style="display: flex; align-items: center; justify-content: space-between; font-size: 10.5px; margin-bottom: 3px;">
          <span style="display: flex; align-items: center; gap: 5px; color: #94a3b8;">
            <span style="width: 6px; height: 6px; border-radius: 50%; background: #818cf8;"></span> Neutral
          </span>
          <span style="font-weight: 700; color: #ffffff;">48</span>
        </div>
        <div style="display: flex; align-items: center; justify-content: space-between; font-size: 10.5px;">
          <span style="display: flex; align-items: center; gap: 5px; color: #94a3b8;">
            <span style="width: 6px; height: 6px; border-radius: 50%; background: #f43f5e;"></span> Negative
          </span>
          <span style="font-weight: 700; color: #ffffff;">18</span>
        </div>
      </div>
    </div>
  `;
}

/**
 * Screen 1 Overview: Issue Categories Donut
 */
export function renderIssueCategoriesDonut(container, categories, totalIssues = 16) {
  if (!container) return;
  const size = 130;
  const stroke = 18;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;

  let offset = 0;
  let slices = '';
  categories.forEach(cat => {
    const len = (cat.percentage / 100) * circ;
    slices += `
      <circle cx="${size/2}" cy="${size/2}" r="${radius}" fill="none" stroke="${cat.color}" stroke-width="${stroke}"
        stroke-dasharray="${len} ${circ - len}" stroke-dashoffset="${-offset}"
        transform="rotate(-90 ${size/2} ${size/2})" />
    `;
    offset += len;
  });

  container.innerHTML = `
    <div style="position: relative; width: ${size}px; height: ${size}px; margin: 0 auto;">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        <circle cx="${size/2}" cy="${size/2}" r="${radius}" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="${stroke}" />
        ${slices}
      </svg>
      <div style="position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;">
        <span style="font-size: 20px; font-weight: 700; line-height: 1; color: #ffffff;">${totalIssues}</span>
        <span style="font-size: 10px; color: #64748b; margin-top: 2px;">Issues</span>
      </div>
    </div>
  `;
}

/**
 * Screen 4 Personas: Hourly Usage Bar Chart
 */
export function renderUsagePatternBars(container) {
  if (!container) return;
  const hours = [
    { label: '12am', val: 15 },
    { label: '4am', val: 8 },
    { label: '8am', val: 42 },
    { label: '12pm', val: 86 },
    { label: '4pm', val: 68 },
    { label: '8pm', val: 92 }
  ];

  const w = 240, h = 100;
  const padBottom = 20, padTop = 10;
  const chartH = h - padBottom - padTop;
  const barW = 16;
  const slotW = w / hours.length;

  let bars = '';
  hours.forEach((item, i) => {
    const x = i * slotW + (slotW - barW) / 2;
    const barHeight = (item.val / 100) * chartH;
    const y = padTop + chartH - barHeight;
    bars += `
      <rect x="${x}" y="${y}" width="${barW}" height="${barHeight}" rx="3" fill="#2563eb" opacity="0.85" />
      <text x="${x + barW / 2}" y="${h - 4}" fill="#64748b" font-size="9" text-anchor="middle">${item.label}</text>
    `;
  });

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" style="width: 100%; height: auto; display: block;">
      ${bars}
    </svg>
  `;
}

/**
 * Screen 4 Personas: Device Preference Donut
 */
export function renderDeviceDonut(container, devices = [{ name: 'Mobile', pct: 68, color: '#38bdf8' }, { name: 'Desktop', pct: 24, color: '#2563eb' }, { name: 'Tablet', pct: 8, color: '#818cf8' }]) {
  if (!container) return;
  const size = 96;
  const stroke = 14;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;

  let offset = 0;
  let slices = '';
  devices.forEach(d => {
    const len = (d.pct / 100) * circ;
    slices += `
      <circle cx="${size/2}" cy="${size/2}" r="${radius}" fill="none" stroke="${d.color}" stroke-width="${stroke}"
        stroke-dasharray="${len} ${circ - len}" stroke-dashoffset="${-offset}"
        transform="rotate(-90 ${size/2} ${size/2})" />
    `;
    offset += len;
  });

  container.innerHTML = `
    <div style="display: flex; align-items: center; gap: 14px;">
      <div style="width: ${size}px; height: ${size}px; flex-shrink: 0;">
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
          <circle cx="${size/2}" cy="${size/2}" r="${radius}" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="${stroke}" />
          ${slices}
        </svg>
      </div>
      <div style="display: flex; flex-direction: column; gap: 5px; flex: 1;">
        ${devices.map(d => `
          <div style="display: flex; align-items: center; justify-content: space-between; font-size: 11px;">
            <span style="display: flex; align-items: center; gap: 5px; color: #cbd5e1;">
              <span style="width: 6px; height: 6px; border-radius: 50%; background: ${d.color};"></span> ${d.name}
            </span>
            <span style="color: #64748b; font-weight: 600;">${d.pct}%</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

/**
 * Screen 6 Visual Design: Color Contrast Donut
 */
export function renderContrastDonut(container, items = [{ label: 'Good', pct: 68, color: '#10b981' }, { label: 'Needs Review', pct: 20, color: '#f59e0b' }, { label: 'Poor', pct: 12, color: '#f43f5e' }]) {
  if (!container) return;
  const size = 110;
  const stroke = 16;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;

  let offset = 0;
  let slices = '';
  items.forEach(d => {
    const len = (d.pct / 100) * circ;
    slices += `
      <circle cx="${size/2}" cy="${size/2}" r="${radius}" fill="none" stroke="${d.color}" stroke-width="${stroke}"
        stroke-dasharray="${len} ${circ - len}" stroke-dashoffset="${-offset}"
        transform="rotate(-90 ${size/2} ${size/2})" />
    `;
    offset += len;
  });

  container.innerHTML = `
    <div style="display: flex; align-items: center; gap: 18px;">
      <div style="position: relative; width: ${size}px; height: ${size}px; flex-shrink: 0;">
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
          <circle cx="${size/2}" cy="${size/2}" r="${radius}" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="${stroke}" />
          ${slices}
        </svg>
        <div style="position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;">
          <span style="font-size: 18px; font-weight: 700; color: #ffffff;">24</span>
          <span style="font-size: 9px; color: #64748b;">Elements</span>
        </div>
      </div>
      <div style="display: flex; flex-direction: column; gap: 6px; flex: 1;">
        ${items.map(d => `
          <div style="display: flex; align-items: center; justify-content: space-between; font-size: 11px;">
            <span style="display: flex; align-items: center; gap: 6px; color: #cbd5e1;">
              <span style="width: 7px; height: 7px; border-radius: 50%; background: ${d.color};"></span> ${d.label}
            </span>
            <span style="color: #64748b; font-weight: 600;">${d.pct}%</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

/**
 * Screen 7 Accessibility: WCAG Gauge Chart
 */
export function renderAccessibilityGauge(container, score = 82) {
  if (!container) return;
  const size = 110;
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (score / 100) * circ;

  container.innerHTML = `
    <div style="display: flex; align-items: center; gap: 18px;">
      <div style="position: relative; width: ${size}px; height: ${size}px; flex-shrink: 0;">
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
          <circle cx="${size/2}" cy="${size/2}" r="${radius}" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="${stroke}" />
          <circle cx="${size/2}" cy="${size/2}" r="${radius}" fill="none" stroke="#10b981" stroke-width="${stroke}"
            stroke-dasharray="${circ}" stroke-dashoffset="${offset}" stroke-linecap="round"
            transform="rotate(-90 ${size/2} ${size/2})" />
        </svg>
        <div style="position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;">
          <span style="font-size: 20px; font-weight: 700; color: #ffffff;">${score}</span>
          <span style="font-size: 9px; color: #64748b;">/ 100</span>
        </div>
      </div>
      <div style="display: flex; flex-direction: column; gap: 6px; flex: 1;">
        <div style="display: flex; align-items: center; justify-content: space-between; font-size: 11px;">
          <span style="display: flex; align-items: center; gap: 6px; color: #cbd5e1;">
            <span style="width: 7px; height: 7px; border-radius: 50%; background: #10b981;"></span> Passed
          </span>
          <span style="color: #64748b; font-weight: 600;">68%</span>
        </div>
        <div style="display: flex; align-items: center; justify-content: space-between; font-size: 11px;">
          <span style="display: flex; align-items: center; gap: 6px; color: #cbd5e1;">
            <span style="width: 7px; height: 7px; border-radius: 50%; background: #f59e0b;"></span> Needs Attention
          </span>
          <span style="color: #64748b; font-weight: 600;">20%</span>
        </div>
        <div style="display: flex; align-items: center; justify-content: space-between; font-size: 11px;">
          <span style="display: flex; align-items: center; gap: 6px; color: #cbd5e1;">
            <span style="width: 7px; height: 7px; border-radius: 50%; background: #f43f5e;"></span> Failed
          </span>
          <span style="color: #64748b; font-weight: 600;">12%</span>
        </div>
      </div>
    </div>
  `;
}

/**
 * Screen 8 Behavioural Segments: Engagement Spline & Device Donut
 */
export function renderSegmentEngagementChart(container) {
  if (!container) return;
  const dates = ['Sep 10', 'Sep 15', 'Sep 20', 'Sep 25', 'Sep 30', 'Oct 5', 'Oct 10'];
  const values = [2800, 3100, 3400, 3900, 3600, 4100, 4210];

  const w = 420, h = 130;
  const padLeft = 32, padRight = 16, padTop = 16, padBottom = 24;
  const chartW = w - padLeft - padRight;
  const chartH = h - padTop - padBottom;

  const minV = 2000, maxV = 4500;
  const getX = (i) => padLeft + (i / (dates.length - 1)) * chartW;
  const getY = (v) => padTop + chartH - ((v - minV) / (maxV - minV)) * chartH;

  let d = `M ${getX(0)} ${getY(values[0])}`;
  for (let i = 0; i < values.length - 1; i++) {
    const p0x = getX(i), p0y = getY(values[i]);
    const p1x = getX(i + 1), p1y = getY(values[i + 1]);
    const cx1 = p0x + (p1x - p0x) * 0.45;
    const cx2 = p0x + (p1x - p0x) * 0.55;
    d += ` C ${cx1} ${p0y}, ${cx2} ${p1y}, ${p1x} ${p1y}`;
  }

  const areaD = `${d} L ${getX(values.length - 1)} ${padTop + chartH} L ${getX(0)} ${padTop + chartH} Z`;

  let xLabels = '';
  dates.forEach((dt, i) => {
    xLabels += `<text x="${getX(i)}" y="${h - 6}" fill="#64748b" font-size="9" text-anchor="middle">${dt}</text>`;
  });

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" style="width: 100%; height: auto; display: block;">
      <defs>
        <linearGradient id="segSplineGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.25" />
          <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.0" />
        </linearGradient>
      </defs>
      <path d="${areaD}" fill="url(#segSplineGrad)" />
      <path d="${d}" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round" />
      ${values.map((v, i) => `<circle cx="${getX(i)}" cy="${getY(v)}" r="3" fill="#080c16" stroke="#38bdf8" stroke-width="1.8" />`).join('')}
      ${xLabels}
    </svg>
  `;
}
