/**
 * Interactive User Journey Flow / Sankey Diagram
 */

export function renderSankeyFlow(container, data) {
  if (!container) return;
  container.innerHTML = '';

  const { steps = [], branches = [], dropoffInsights = [] } = data;

  const width = 860;
  const height = 380;

  // Node layout coordinates
  // Col 1: Landing Page
  // Col 2: Sign Up, Explore, Drop off
  // Col 3: Complete Profile, Create Project, Use Core Feature
  const nodes = [
    { id: "landing", label: "Landing Page", count: steps[0]?.count || "12.4K", x: 40, y: 130, w: 140, h: 70, color: "#f97316" },
    { id: "signup", label: "Sign Up", count: "7.6K (61%)", x: 320, y: 40, w: 150, h: 64, color: "#f97316" },
    { id: "explore", label: "Explore", count: "4.2K (34%)", x: 320, y: 150, w: 150, h: 60, color: "#f59e0b" },
    { id: "dropoff", label: "Drop off", count: "600 (5%)", x: 320, y: 260, w: 150, h: 54, color: "#ef4444" },
    { id: "profile", label: "Complete Profile", count: "5.1K (67%)", x: 620, y: 30, w: 160, h: 60, color: "#f97316" },
    { id: "project", label: "Create Project", count: "3.4K (38%)", x: 620, y: 130, w: 160, h: 60, color: "#06b6d4" },
    { id: "core", label: "Use Core Feature", count: "2.8K (31%)", x: 620, y: 230, w: 160, h: 60, color: "#10b981" }
  ];

  const nodeMap = {};
  nodes.forEach(n => { nodeMap[n.id] = n; });

  const links = [
    { from: "landing", to: "signup", width: 28, color: "#f97316", opacity: 0.45 },
    { from: "landing", to: "explore", width: 16, color: "#f59e0b", opacity: 0.35 },
    { from: "landing", to: "dropoff", width: 6, color: "#ef4444", opacity: 0.3 },
    { from: "signup", to: "profile", width: 20, color: "#f97316", opacity: 0.45 },
    { from: "signup", to: "project", width: 14, color: "#06b6d4", opacity: 0.35 },
    { from: "signup", to: "core", width: 10, color: "#10b981", opacity: 0.35 }
  ];

  let linksSvg = '';
  links.forEach(l => {
    const src = nodeMap[l.from];
    const tgt = nodeMap[l.to];
    if (!src || !tgt) return;

    const x0 = src.x + src.w;
    const y0 = src.y + src.h / 2;
    const x1 = tgt.x;
    const y1 = tgt.y + tgt.h / 2;
    const cx1 = x0 + (x1 - x0) * 0.5;
    const cx2 = cx1;

    const pathD = `M ${x0},${y0} C ${cx1},${y0} ${cx2},${y1} ${x1},${y1}`;

    linksSvg += `
      <path
        d="${pathD}"
        class="flow-link-path"
        stroke="${l.color}"
        stroke-width="${l.width}"
        stroke-opacity="${l.opacity}"
        data-from="${src.label}"
        data-to="${tgt.label}"
      />
    `;
  });

  let nodesSvg = '';
  nodes.forEach(n => {
    nodesSvg += `
      <g class="flow-node-group" transform="translate(${n.x}, ${n.y})" data-node-id="${n.id}">
        <!-- Card Background -->
        <rect
          width="${n.w}"
          height="${n.h}"
          rx="10"
          ry="10"
          fill="#161821"
          stroke="${n.color}"
          stroke-width="1.5"
          stroke-opacity="0.6"
          class="flow-node-rect"
        />
        <!-- Node Text -->
        <text x="14" y="24" fill="#ffffff" font-size="12" font-weight="600" font-family="var(--font-sans)">
          ${n.label}
        </text>
        <text x="14" y="44" fill="var(--text-secondary)" font-size="11" font-weight="500" font-family="var(--font-mono)">
          ${n.count}
        </text>
      </g>
    `;
  });

  const svgWrapper = document.createElement('div');
  svgWrapper.className = 'flow-diagram-wrapper';
  svgWrapper.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" class="flow-svg">
      <defs>
        <filter id="flowGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      ${linksSvg}
      ${nodesSvg}
    </svg>
  `;

  container.appendChild(svgWrapper);

  // Interactivity
  const linkPaths = svgWrapper.querySelectorAll('.flow-link-path');
  linkPaths.forEach(lp => {
    lp.addEventListener('mouseenter', () => {
      lp.setAttribute('stroke-opacity', '0.8');
    });
    lp.addEventListener('mouseleave', () => {
      lp.setAttribute('stroke-opacity', lp.getAttribute('data-original-opacity') || '0.4');
    });
  });
}
