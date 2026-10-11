/**
 * High performance SVG chart renderer for dark themes with warm orange accents
 */

export function renderMultiSplineChart(container, options) {
  if (!container) return;
  const { dates = [], series = [], height = 240, showArea = true, yUnit = "" } = options;

  container.innerHTML = '';
  const containerWidth = container.clientWidth || 600;
  const padding = { top: 20, right: 30, bottom: 35, left: 45 };
  const width = Math.max(300, containerWidth);
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  // Find max value across series
  let maxVal = 100;
  series.forEach(s => {
    s.values.forEach(v => {
      if (v !== null && v !== undefined && v > maxVal) maxVal = v;
    });
  });
  maxVal = Math.ceil(maxVal * 1.15);

  const numPoints = dates.length;
  const getX = (idx) => padding.left + (idx / Math.max(1, numPoints - 1)) * chartW;
  const getY = (val) => padding.top + chartH - (val / maxVal) * chartH;

  // Generate grid lines
  const gridTicks = 4;
  let gridLinesSvg = '';
  for (let i = 0; i <= gridTicks; i++) {
    const yVal = Math.round((maxVal / gridTicks) * i);
    const yPos = getY(yVal);
    gridLinesSvg += `
      <line x1="${padding.left}" y1="${yPos}" x2="${width - padding.right}" y2="${yPos}" class="chart-grid-line" />
      <text x="${padding.left - 8}" y="${yPos + 4}" text-anchor="end" class="chart-axis-text">
        ${yVal >= 1000 ? (yVal / 1000).toFixed(0) + 'K' : yVal}${yUnit}
      </text>
    `;
  }

  // Generate X-axis labels
  let xLabelsSvg = '';
  dates.forEach((date, idx) => {
    const xPos = getX(idx);
    xLabelsSvg += `
      <text x="${xPos}" y="${height - 10}" text-anchor="middle" class="chart-axis-text">${date}</text>
    `;
  });

  // Generate paths for series
  let seriesPathsSvg = '';
  let defsSvg = '';

  series.forEach((s, sIdx) => {
    const points = s.values.map((v, i) => ({ x: getX(i), y: getY(v !== null ? v : 0) }));
    if (points.length < 2) return;

    // Bezier curve generation
    let linePath = `M ${points[0].x},${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cpx1 = p0.x + (p1.x - p0.x) / 2;
      const cpx2 = cpx1;
      linePath += ` C ${cpx1},${p0.y} ${cpx2},${p1.y} ${p1.x},${p1.y}`;
    }

    const gradId = `areaGrad_${sIdx}_${Math.floor(Math.random() * 1000)}`;
    defsSvg += `
      <linearGradient id="${gradId}" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${s.color}" stop-opacity="0.32" />
        <stop offset="90%" stop-color="${s.color}" stop-opacity="0.0" />
      </linearGradient>
    `;

    const areaPath = `${linePath} L ${points[points.length - 1].x},${padding.top + chartH} L ${points[0].x},${padding.top + chartH} Z`;

    seriesPathsSvg += `
      ${showArea ? `<path d="${areaPath}" fill="url(#${gradId})" />` : ''}
      <path d="${linePath}" fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
      ${points.map((p, pIdx) => `
        <circle cx="${p.x}" cy="${p.y}" r="4" fill="${s.color}" stroke="#141720" stroke-width="2" class="chart-point" data-series="${s.name}" data-val="${s.values[pIdx]}" data-date="${dates[pIdx]}" />
      `).join('')}
    `;
  });

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("class", "chart-svg");
  svg.innerHTML = `
    <defs>${defsSvg}</defs>
    ${gridLinesSvg}
    ${seriesPathsSvg}
    ${xLabelsSvg}
  `;

  container.appendChild(svg);

  // Tooltip interaction
  const tooltip = document.createElement('div');
  tooltip.className = 'chart-tooltip';
  container.appendChild(tooltip);

  svg.querySelectorAll('.chart-point').forEach(pt => {
    pt.addEventListener('mouseenter', (e) => {
      const sName = pt.getAttribute('data-series');
      const val = pt.getAttribute('data-val');
      const date = pt.getAttribute('data-date');
      const cx = parseFloat(pt.getAttribute('cx'));
      const cy = parseFloat(pt.getAttribute('cy'));

      tooltip.innerHTML = `<strong>${date}</strong><br/><span style="color:var(--primary)">${sName}</span>: ${val}${yUnit}`;
      tooltip.style.left = `${(cx / width) * 100}%`;
      tooltip.style.top = `${cy}px`;
      tooltip.style.display = 'block';
    });
    pt.addEventListener('mouseleave', () => {
      tooltip.style.display = 'none';
    });
  });
}

export function renderDonutChart(container, options) {
  if (!container) return;
  const { totalText = "", subText = "Users", slices = [], size = 180 } = options;

  container.innerHTML = '';
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;

  let currentOffset = 0;
  let pathsSvg = '';

  slices.forEach((slice, idx) => {
    const dashLength = (slice.percent / 100) * circumference;
    const dashOffset = -currentOffset;
    currentOffset += dashLength;

    pathsSvg += `
      <circle
        cx="${center}"
        cy="${center}"
        r="${radius}"
        fill="none"
        stroke="${slice.color}"
        stroke-width="${strokeWidth}"
        stroke-dasharray="${dashLength} ${circumference - dashLength}"
        stroke-dashoffset="${dashOffset}"
        style="transform-origin: center; transform: rotate(-90deg); transition: stroke-width 0.2s;"
      />
    `;
  });

  const wrapper = document.createElement('div');
  wrapper.className = 'donut-wrapper';

  const svgHtml = `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <!-- Background track -->
      <circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="${strokeWidth}" />
      ${pathsSvg}
      <!-- Center Callout -->
      <g class="donut-center-text">
        <text x="${center}" y="${center - 6}" class="donut-center-value">${totalText}</text>
        <text x="${center}" y="${center + 14}" class="donut-center-label">${subText}</text>
      </g>
    </svg>
  `;

  let legendHtml = '<div class="donut-legend-list">';
  slices.forEach(s => {
    legendHtml += `
      <div class="donut-legend-row">
        <div style="display:flex;align-items:center;gap:6px;">
          <span style="width:8px;height:8px;border-radius:50%;background:${s.color};display:inline-block;"></span>
          <span style="color:var(--text-secondary);">${s.label}</span>
        </div>
        <strong style="color:#fff;">${s.percent}%</strong>
      </div>
    `;
  });
  legendHtml += '</div>';

  wrapper.innerHTML = svgHtml + legendHtml;
  container.appendChild(wrapper);
}
