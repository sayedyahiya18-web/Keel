# PM Copilot

A minimal, modern Product Manager Copilot that analyzes multi-format project evidence simultaneously, discovers cross-file contradictions, connects user feedback with metrics and bugs, and drafts grounded PRDs, user stories, and prioritized feature backlogs.

---

## Key Capabilities

1. **Simultaneous Multi-File Ingestion**:
   - **CSV**: Parsed with `pandas` for headers, row samples, and metric summaries.
   - **XLSX / XLS**: Parsed with `openpyxl` & `pandas` across multiple sheets.
   - **PDF**: Parsed with `PyMuPDF` (`fitz`) with automatic page OCR fallback.
   - **DOCX**: Parsed with `python-docx` for headings, paragraphs, and tables.
   - **JSON**: Parsed for structured issue trackers, ticket logs, and feedback lists.
   - **TXT / MD**: Parsed for interview transcripts and team sync notes.
   - **Scanned Documents & Whiteboard Notes (PNG, JPG, TIFF)**: Dual OCR engine using `pytesseract` and native `RapidOCR`.

2. **Cross-File Synthesis & Evidence Grounding**:
   - **Cross-File Connections**: Correlates customer quotes in CSV/DOCX to bugs in JSON and drop-off metrics in XLSX.
   - **Contradiction Detection**: Flags conflicts across documents (e.g., legacy specification mandating a 6-step flow vs. customer feedback and funnel data showing 45% abandonment at Step 4).
   - **Missing Information / Blind Spots**: Highlights absent SLA targets, pricing tiers, or compliance constraints before engineering starts.

3. **PRD, User Stories & Prioritized Backlog**:
   - **PRD**: Problem statement, target personas, KPIs, functional and non-functional requirements, and risks.
   - **User Stories**: Persona-driven stories with testable Acceptance Criteria (Given/When/Then checklists) linked to source citations.
   - **Prioritized Backlog**: Ranked using Business Impact, User Value, Urgency, and Implementation Effort, with plain-language rationale.

4. **Design Philosophy**:
   - **Minimalist & Modern**: Clean neutral palette (soft off-white, crisp slate borders, zero neon, zero glowing gradients).
   - **No Overtext**: Clear cards, scannable tables, and tabbed organization.
   - **Plain Language**: Simple, everyday product management terms instead of artificial jargon.

---

## Quick Start

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Start the Server
```bash
python app.py
```
Open your browser at `http://localhost:2000`.

### 3. One-Click Sample Project
Click **"Load Sample Project (7 Formats)"** on the top navigation bar to test all 7 supported formats simultaneously (`customer_feedback.csv`, `product_metrics_q3.xlsx`, `user_research_interviews.docx`, `legacy_product_spec.pdf`, `bug_tracker_export.json`, `team_sync_notes.txt`, and `whiteboard_wireframe.png`).
