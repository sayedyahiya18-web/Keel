# KEEL UX Analyst

A standalone, modular AI-powered UX research and product experience analytics module designed to seamlessly integrate into the main **KEEL** product management platform.

![KEEL UX Analyst Theme](https://img.shields.io/badge/Theme-Dark%20Luminous%20Glassmorphism-38bdf8)
![WCAG Compliance](https://img.shields.io/badge/WCAG-2.1%20AA%20Compliant-10b981)
![Module Architecture](https://img.shields.io/badge/Architecture-Modular%20ES6%20Component-3b82f6)

---

## 🌟 Highlights & Key Capabilities

- **Faithful Aesthetic Reproduction**: Built with deep black backgrounds (`#06090e`), layered radial ambient blue/indigo glows, glass-like cards with subtle border highlights, glowing gradients, and smooth micro-animations.
- **Single Horizontal Navigation Bar**: Houses all 9 UX Analyst subfeatures cleanly without sidebars or clutter:
  1. **Overview**: Executive dashboard with 4 metric cards (Files Analysed, User Feedback, UX Health Score 78/100 gauge, Usability Issues), User Sentiment Over Time spline chart, Issue Categories donut, Top UX Issues, and Key Opportunities.
  2. **Upload & Sources**: Research repository pipeline with drag-and-drop ingestion (PDF, DOCX, CSV, XLSX, FIG, JSON, PNG, SVG), real-time client-side parsing telemetry, and uploaded sources table with replace & delete capabilities.
  3. **UX Findings**: Usability issues directory with 5 KPI summary cards (Total, Critical, Major, Minor, Low), interactive table, Issue Breakdown donut, and Sentiment by Issue Type bar chart. Click any finding to inspect verbatim quotes and heuristics.
  4. **User Personas**: Research archetypes (Student User, Working Professional, First-time User, Power User) with percentage shares, verbatim quotes, goals, pain points, preferred features, and JSON export.
  5. **User Journeys**: Overall User Journey Flow Sankey diagram, Drop-off Insights ranking, and 5 Journey Stage Metrics cards (Landing Page, Sign Up, Complete Profile, Create Project, Core Feature).
  6. **Visual Design Analysis**: Design System Compliance gauge (82% Consistent), Color Contrast Issues cards with swatches, UI Components Analysis grouped bar chart, and Design Suggestions.
  7. **Accessibility Analysis**: WCAG Compliance gauge (68% Compliant), Issues by Category horizontal bars, Top Accessibility Issues list with severity pills, and WCAG Guidelines Progress bars.
  8. **Behavioural Segments**: 5 segment KPI cards (New Users, Active Users, At Risk Users, Power Users, Churned Users), Activity Trend by Segment multi-line spline chart, and Segment Insights list.
  9. **Insights & Recommendations**: Top Recommendations prioritization table (Impact vs. Effort), Supporting Evidence sidebar cards, and 1-click Push to KEEL Backlog.

---

## 🛠️ Architecture & Modularity

The application is structured to be mounted into any host container:

```
d:/UX_analysis/
├── index.html                   # Entry point with mount container <div id="keel-ux-analyst-root">
├── README.md                    # Documentation & integration guide
├── css/
│   ├── tokens.css               # Design tokens (colors, gradients, glows, radius, typography)
│   ├── main.css                 # Topbar, search with ⌘K, horizontal nav pills
│   ├── components.css           # Glass cards, metric blocks, badges, buttons, modals, toasts, telemetry
│   └── views.css                # Styles for all 9 subfeature views & responsive breakpoints
└── js/
    ├── app.js                   # Application controller, 9-tab router, search & keyboard shortcuts
    ├── state.js                 # Central reactive store, real-time recalculateAll(), remove/replace
    ├── services/
    │   └── file-analyzer.js     # Real-time multi-format parser (PDF, DOCX, CSV, JSON, FIG, images)
    ├── components/
    │   ├── charts.js            # Pure SVG Health Gauge, Spline, Donuts, Sankey Flow, Bars
    │   ├── modal.js             # Issue details inspection modal with heuristic violation
    │   ├── analysis-overlay.js  # Live parsing telemetry progress overlay
    │   └── toast.js             # Glowing notification toast system
    └── views/
        ├── overview.js          # 1. Overview dashboard
        ├── upload.js            # 2. Upload & Sources with drag-and-drop & replace/delete
        ├── findings.js          # 3. UX Findings with verified vs AI badges
        ├── personas.js          # 4. User Personas with archetype cards & JSON export
        ├── journeys.js          # 5. User Journeys Sankey flow & stage metrics
        ├── visual.js            # 6. Visual Design analysis & contrast tokens
        ├── accessibility.js     # 7. Accessibility WCAG compliance audit
        ├── segments.js          # 8. Behavioural Segments & activity spline
        └── recommendations.js   # 9. Insights & Recommendations with backlog sync
```

---

## 🚀 Running Locally

You can serve the static directory using any local web server:

```powershell
# Using Python
python -m http.server 3000

# Or using Node http-server
npx http-server -p 3000
```

Open `http://localhost:3000` in any modern browser.

---

## ⌨️ Keyboard Shortcuts

- **`⌘K` / `Ctrl + K`**: Focus and activate global search across files, findings, and personas.
- **`1` - `9`**: Instant switch between the 9 horizontal navigation tabs.
- **`Esc`**: Dismiss any open modal dialog or telemetry overlay.

---

## 🔌 Integration into KEEL Host Platform

When ready to embed into the main KEEL application:
1. Include the stylesheet links (`tokens.css`, `main.css`, `components.css`, `views.css`) or bundle them into your build pipeline.
2. Provide a container element: `<div id="keel-ux-analyst-root"></div>`.
3. Import `KeelUxAnalystApp` from `./js/app.js` and instantiate it:
   ```javascript
   import { KeelUxAnalystApp } from './keel-ux-analyst/js/app.js';
   const app = new KeelUxAnalystApp(document.getElementById('keel-ux-analyst-root'));
   ```
4. Connect the reactive store in `js/state.js` to KEEL's backend REST / GraphQL APIs.
