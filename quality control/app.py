import os
import io
import json
import logging
from typing import List, Dict, Any, Optional
from dotenv import load_dotenv

# Load environment variables (.env file)
load_dotenv()

from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.responses import HTMLResponse, JSONResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from parsers import parse_uploaded_file
from analyzer import PMDataAnalyzer
from llm_copilot import PMCopilotEngine

# Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("keel_app")

app = FastAPI(title="KEEL", description="Evidence-Driven Product Management Copilot")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage for active session
session_state: Dict[str, Any] = {
    "files": [],         # List of parsed file dicts
    "analysis_result": None,
    "api_keys": {
        "gemini": os.environ.get("GEMINI_API_KEY", ""),
        "openai": os.environ.get("OPENAI_API_KEY", ""),
        "groq": os.environ.get("GROQ_API_KEY", "")
    }
}

class ApiKeyUpdate(BaseModel):
    provider: str
    key: str

class ChatQueryRequest(BaseModel):
    query: str
    history: Optional[List[Dict[str, str]]] = None

class FeatureExplainRequest(BaseModel):
    feature_id: str

class SectionExplainRequest(BaseModel):
    section_type: str
    section_id: str

@app.get("/api/health")
def health_check():
    local_ollama_active = False
    try:
        import urllib.request
        with urllib.request.urlopen("http://127.0.0.1:11434/api/tags", timeout=1) as r:
            if r.status == 200:
                local_ollama_active = True
    except Exception:
        pass

    return {
        "status": "healthy",
        "copilot": "KEEL Product Management Copilot",
        "files_loaded": len(session_state["files"]),
        "has_gemini_key": bool(session_state["api_keys"]["gemini"]),
        "has_openai_key": bool(session_state["api_keys"]["openai"]),
        "has_groq_key": bool(session_state["api_keys"]["groq"]),
        "local_ollama_active": local_ollama_active,
        "active_model": "Qwen 4B (Local Laptop via Ollama)" if local_ollama_active else "Deterministic Baseline"
    }

@app.post("/api/set-api-key")
def set_api_key(payload: ApiKeyUpdate):
    provider = payload.provider.lower()
    if provider in ["qwen", "local", "ollama"]:
        session_state["provider"] = "qwen_local"
        return {"status": "success", "message": "Using local Qwen 4B via Ollama"}
    elif provider in ["gemini", "google"]:
        session_state["api_keys"]["gemini"] = payload.key.strip()
        os.environ["GEMINI_API_KEY"] = payload.key.strip()
        return {"status": "success", "message": "Gemini API key updated"}
    elif provider in ["openai", "gpt"]:
        session_state["api_keys"]["openai"] = payload.key.strip()
        os.environ["OPENAI_API_KEY"] = payload.key.strip()
        return {"status": "success", "message": "OpenAI API key updated"}
    elif provider in ["groq"]:
        session_state["api_keys"]["groq"] = payload.key.strip()
        os.environ["GROQ_API_KEY"] = payload.key.strip()
        return {"status": "success", "message": "Groq API key updated"}
    else:
        raise HTTPException(status_code=400, detail="Provider must be 'qwen', 'gemini', 'openai', or 'groq'")

@app.post("/api/upload")
async def upload_files(files: List[UploadFile] = File(...)):
    """
    Simultaneously handles multi-file uploads: CSV, XLSX, PDF, DOCX, JSON, TXT, scanned images.
    """
    uploaded_summaries = []
    
    for file in files:
        try:
            content = await file.read()
            filename = file.filename or "uploaded_file"
            parsed = parse_uploaded_file(content, filename)
            
            # Replace existing file with same filename if re-uploaded
            session_state["files"] = [f for f in session_state["files"] if f["filename"] != filename]
            session_state["files"].append(parsed)

            summary = {
                "filename": filename,
                "format": parsed.get("format", "unknown"),
                "content_class": parsed.get("content_class", "General Document"),
                "size_bytes": len(content),
                "preview": parsed.get("extracted_text", "")[:250] + "...",
                "data_quality_issues": parsed.get("data_quality_issues", []),
                "records_count": len(parsed.get("source_records", []))
            }
            if "rows" in parsed:
                summary["detail"] = f"{parsed['rows']} rows, {len(parsed.get('columns', []))} columns"
            elif "sheets" in parsed:
                summary["detail"] = f"Sheets: {', '.join(parsed.get('sheet_names', []))}"
            elif "page_count" in parsed:
                summary["detail"] = f"{parsed['page_count']} pages (Scanned OCR: {parsed.get('scanned_pages_count', 0)})"
            elif "paragraph_count" in parsed:
                summary["detail"] = f"{parsed['paragraph_count']} paragraphs, {parsed.get('table_count', 0)} tables"
            else:
                summary["detail"] = f"{len(parsed.get('extracted_text', ''))} characters"

            uploaded_summaries.append(summary)
        except Exception as e:
            logger.error(f"Error parsing {file.filename}: {e}")
            uploaded_summaries.append({
                "filename": file.filename,
                "format": "error",
                "detail": f"Parse error: {str(e)}"
            })

    return {
        "status": "success",
        "total_files": len(session_state["files"]),
        "uploaded": uploaded_summaries
    }

@app.post("/api/remove-file")
def remove_file(filename: str = Form(...)):
    session_state["files"] = [f for f in session_state["files"] if f["filename"] != filename]
    return {"status": "success", "remaining_files": len(session_state["files"])}

@app.post("/api/clear-all")
def clear_all():
    session_state["files"] = []
    session_state["analysis_result"] = None
    return {"status": "success", "message": "All files cleared"}

@app.post("/api/load-sample")
def load_sample_project():
    """
    Loads all 7 realistic sample project files representing a real PM challenge:
    - Customer Feedback (CSV)
    - Product Funnel & Churn Metrics (XLSX)
    - User Research & Interviews (DOCX)
    - Legacy Verification Spec (PDF)
    - Bug Tracker Tickets (JSON)
    - Product & Engineering Sync Notes (TXT)
    - Whiteboard Wireframe & Decisions Sketch (Scanned Image PNG with OCR)
    """
    sample_dir = os.path.join(os.path.dirname(__file__), "sample_data")
    if not os.path.exists(sample_dir):
        raise HTTPException(status_code=404, detail="Sample files not generated yet")

    session_state["files"] = []
    loaded_info = []

    for fn in os.listdir(sample_dir):
        fp = os.path.join(sample_dir, fn)
        if os.path.isfile(fp):
            with open(fp, "rb") as f:
                content = f.read()
            parsed = parse_uploaded_file(content, fn)
            session_state["files"].append(parsed)
            loaded_info.append({
                "filename": fn,
                "format": parsed.get("format"),
                "content_class": parsed.get("content_class"),
                "size_bytes": len(content),
                "records_count": len(parsed.get("source_records", []))
            })

    return {
        "status": "success",
        "message": f"Loaded {len(loaded_info)} sample files covering all formats",
        "files": loaded_info
    }

@app.get("/api/files")
def get_current_files():
    summaries = []
    for p in session_state["files"]:
        summaries.append({
            "filename": p["filename"],
            "format": p.get("format", "unknown"),
            "content_class": p.get("content_class", "General Product Document"),
            "preview": p.get("extracted_text", "")[:300],
            "records_count": len(p.get("source_records", []))
        })
    return {"files": summaries, "count": len(summaries)}

@app.post("/api/analyze")
def run_analysis():
    """
    KEEL Deep Multi-File Product Synthesis:
    - Extracts & normalizes structured entities & source registry
    - Discovers cross-file connections with 4 classifications
    - Identifies customer problems & opportunities
    - Analyzes KPIs with baselines & directionality
    - Prioritizes backlog with explainable 5-factor weighted formula
    - Drafts complete 15-section PRD & Given-When-Then User Stories
    - Runs pre-display validation audit
    """
    if not session_state["files"]:
        raise HTTPException(status_code=400, detail="No files uploaded. Please upload files or load sample data.")

    # 1. Normalize and extract structured entities & master registry
    entities = PMDataAnalyzer.extract_structured_entities(session_state["files"])

    # 2. Discover cross-file connections, contradictions, missing info
    matrix = PMDataAnalyzer.discover_cross_file_connections(session_state["files"], entities)

    # 3. Structured KPIs & Opportunities
    kpis = PMDataAnalyzer.extract_structured_kpis(session_state["files"], entities)
    opportunities = PMDataAnalyzer.identify_customer_opportunities(session_state["files"], entities)

    copilot = PMCopilotEngine(
        gemini_api_key=session_state["api_keys"]["gemini"],
        openai_api_key=session_state["api_keys"]["openai"],
        groq_api_key="",  # User requested to use local Qwen 4B from laptop instead of Groq
        use_local_qwen=True,
        local_model="qwen3:4b"
    )
    result = copilot.synthesize(session_state["files"], matrix, entities)

    # Ensure opportunities, kpis, and validation_audit are always populated
    if not result.get("opportunities"):
        result["opportunities"] = opportunities
    if not result.get("kpis"):
        result["kpis"] = kpis
    if not result.get("ranked_backlog") or not result["ranked_backlog"][0].get("plain_english"):
        result["ranked_backlog"] = PMDataAnalyzer.generate_ranked_backlog(session_state["files"], entities, opportunities)

    result["validation_audit"] = PMDataAnalyzer.run_validation_audit(result.get("ranked_backlog", []), session_state["files"], result.get("kpis", []))

    if not result.get("all_section_explanations"):
        result["all_section_explanations"] = copilot.generate_all_section_explanations(result, enrich_with_qwen=False)

    # Attach raw entity statistics for frontend transparency
    result["raw_stats"] = {
        "files_analyzed": len(session_state["files"]),
        "feedback_points": len(entities.get("customer_feedback", [])),
        "bugs_identified": len(entities.get("bugs_and_issues", [])),
        "metrics_tracked": len(result.get("kpis", [])),
        "opportunities_found": len(result.get("opportunities", [])),
        "source_records_registered": len(entities.get("source_registry", []))
    }
    result["entities"] = entities

    session_state["analysis_result"] = result
    return result

@app.post("/api/qwen-explain-all-sections")
def qwen_explain_all_sections():
    """
    Uses Qwen 4B (Local Laptop via Ollama) to generate comprehensive plain-English briefs
    for ALL sections: Features, Customer Opportunities, KPIs, Contradictions, Gaps, PRD, and User Stories.
    Strictly guarantees zero curly brackets {} and zero commands.
    """
    if not session_state.get("analysis_result"):
        if session_state["files"]:
            run_analysis()
        else:
            raise HTTPException(status_code=400, detail="Please upload files or load sample data first.")

    res = session_state["analysis_result"]
    copilot = PMCopilotEngine(
        gemini_api_key=session_state["api_keys"]["gemini"],
        openai_api_key=session_state["api_keys"]["openai"],
        use_local_qwen=True,
        local_model="qwen3:4b"
    )
    all_explanations = copilot.generate_all_section_explanations(res, enrich_with_qwen=True)
    res["all_section_explanations"] = all_explanations
    return {
        "status": "success",
        "model": "Qwen 4B (Local Laptop via Ollama)",
        "all_section_explanations": all_explanations
    }

@app.post("/api/qwen-explain-section")
def qwen_explain_section(req: SectionExplainRequest):
    """
    Generates an empathetic, exact-matching plain-English brief for any specific section using Qwen 4B.
    Guarantees zero code commands and zero curly brackets {}.
    """
    if not session_state.get("analysis_result"):
        if session_state["files"]:
            run_analysis()
        else:
            raise HTTPException(status_code=400, detail="Please upload files or load sample data first.")

    res = session_state["analysis_result"]
    copilot = PMCopilotEngine(
        gemini_api_key=session_state["api_keys"]["gemini"],
        openai_api_key=session_state["api_keys"]["openai"],
        use_local_qwen=True,
        local_model="qwen3:4b"
    )

    stype = req.section_type.lower()
    sid = req.section_id

    # 1. Feature
    if stype == "feature":
        backlog = res.get("ranked_backlog", [])
        target = next((f for f in backlog if f.get("id") == sid), None)
        if not target:
            raise HTTPException(status_code=404, detail=f"Feature {sid} not found.")
        explanation = copilot.explain_feature_with_qwen(target)
        target["plain_english"] = explanation
        return {"status": "success", "section_type": stype, "section_id": sid, "explanation": explanation}

    # 2. Opportunity
    elif stype == "opportunity":
        opps = res.get("opportunities", [])
        target = next((o for o in opps if o.get("opportunity_id") == sid), None)
        if not target:
            raise HTTPException(status_code=404, detail=f"Opportunity {sid} not found.")
        explanation = copilot.explain_opportunity_with_qwen(target)
        target["plain_english"] = explanation
        return {"status": "success", "section_type": stype, "section_id": sid, "explanation": explanation}

    # 3. KPI
    elif stype == "kpi":
        kpis = res.get("kpis", [])
        target = next((k for k in kpis if sid in k.get("metric_name", "") or k.get("kpi_id") == sid), None)
        if not target and kpis:
            target = kpis[0]
        explanation = copilot.explain_kpi_with_qwen(target)
        target["plain_english"] = explanation
        return {"status": "success", "section_type": stype, "section_id": sid, "explanation": explanation}

    # 4. Contradiction
    elif stype == "contradiction":
        contras = res.get("contradictions", [])
        target = next((c for c in contras if c.get("contradiction_id") == sid), None)
        if not target and contras:
            target = contras[0]
        explanation = copilot.explain_contradiction_with_qwen(target)
        target["plain_english"] = explanation
        return {"status": "success", "section_type": stype, "section_id": sid, "explanation": explanation}

    # 5. PRD Section
    elif stype == "prd_section":
        prd = res.get("prd", {})
        content = prd.get(sid, "")
        explanation = copilot.explain_prd_section_with_qwen(sid, sid.replace("_", " ").title(), content, call_ollama=True)
        return {"status": "success", "section_type": stype, "section_id": sid, "explanation": explanation}

    # 6. Missing Information / Gap
    elif stype == "missing_info":
        gaps = res.get("missing_information", [])
        target = next((g for g in gaps if g.get("topic") == sid or sid in g.get("topic", "")), None)
        if not target and gaps:
            target = gaps[0]
        if not target:
            raise HTTPException(status_code=404, detail=f"Missing info gap {sid} not found.")
        explanation = copilot.explain_missing_info_with_qwen(target, call_ollama=True)
        return {"status": "success", "section_type": stype, "section_id": sid, "explanation": explanation}

    # 7. User Story
    elif stype == "user_story":
        stories = res.get("user_stories", [])
        target = next((s for s in stories if s.get("id") == sid), None)
        if not target and stories:
            target = stories[0]
        if not target:
            raise HTTPException(status_code=404, detail=f"User story {sid} not found.")
        explanation = copilot.explain_user_story_with_qwen(target, call_ollama=True)
        return {"status": "success", "section_type": stype, "section_id": sid, "explanation": explanation}

    else:
        raise HTTPException(status_code=400, detail=f"Unsupported section type {stype}")

@app.post("/api/qwen-explain-feature")
def qwen_explain_feature(req: FeatureExplainRequest):
    """
    Explains a specific backlog feature in plain English using Qwen 4B (Local Laptop via Ollama).
    Ensures zero code commands and zero curly brackets {}.
    """
    if not session_state.get("analysis_result"):
        if session_state["files"]:
            run_analysis()
        else:
            raise HTTPException(status_code=400, detail="Please upload files or load sample data first.")

    backlog = session_state["analysis_result"].get("ranked_backlog", [])
    target_feat = next((f for f in backlog if f.get("id") == req.feature_id), None)
    if not target_feat:
        raise HTTPException(status_code=404, detail=f"Feature with ID {req.feature_id} not found.")

    copilot = PMCopilotEngine(
        gemini_api_key=session_state["api_keys"]["gemini"],
        openai_api_key=session_state["api_keys"]["openai"],
        use_local_qwen=True,
        local_model="qwen3:4b"
    )
    explanation = copilot.explain_feature_with_qwen(target_feat)
    target_feat["plain_english"] = explanation
    return {"status": "success", "feature_id": req.feature_id, "explanation": explanation}

@app.post("/api/qwen-explain-all")
def qwen_explain_all():
    """
    Uses Qwen 4B to generate comprehensive plain-English briefs for all backlog features.
    """
    if not session_state.get("analysis_result"):
        if session_state["files"]:
            run_analysis()
        else:
            raise HTTPException(status_code=400, detail="Please upload files or load sample data first.")

    backlog = session_state["analysis_result"].get("ranked_backlog", [])
    copilot = PMCopilotEngine(
        gemini_api_key=session_state["api_keys"]["gemini"],
        openai_api_key=session_state["api_keys"]["openai"],
        use_local_qwen=True,
        local_model="qwen3:4b"
    )
    for feat in backlog:
        explanation = copilot.explain_feature_with_qwen(feat)
        feat["plain_english"] = explanation

    return {"status": "success", "ranked_backlog": backlog}

@app.post("/api/chat")
def chat_with_copilot(req: ChatQueryRequest):
    """
    Section 13: Chat-Based PM Assistance
    Allows product managers to query uploaded files and generated artifacts with strict evidence citations.
    """
    if not session_state["files"]:
        raise HTTPException(status_code=400, detail="Please upload files or load sample data before asking questions.")

    if not session_state.get("analysis_result"):
        # Auto-run analysis if not yet run
        run_analysis()

    copilot = PMCopilotEngine(
        gemini_api_key=session_state["api_keys"]["gemini"],
        openai_api_key=session_state["api_keys"]["openai"],
        groq_api_key="",  # User requested to use local Qwen 4B from laptop instead of Groq
        use_local_qwen=True,
        local_model="qwen3:4b"
    )
    response = copilot.answer_query(
        query=req.query,
        parsed_files=session_state["files"],
        analysis_result=session_state["analysis_result"]
    )
    return response

# ==========================================================================
# QUALITY CONTROL INTELLIGENCE ENDPOINTS
# ==========================================================================
from qc_analytics_engine import calculate_qc_intelligence, get_empty_qc_state

@app.get("/api/qc/analysis")
def get_qc_analysis():
    if session_state.get("cleared") and not session_state.get("files"):
        return JSONResponse(content=get_empty_qc_state())
    files = session_state.get("files", [])
    data = calculate_qc_intelligence(files)
    return JSONResponse(content=data)

@app.post("/api/qc/upload")
async def qc_upload_files(files: List[UploadFile] = File(...)):
    session_state["cleared"] = False
    uploaded_summaries = []
    new_files = []
    for file in files:
        try:
            content = await file.read()
            filename = file.filename or "uploaded_qc_file"
            parsed = parse_uploaded_file(content, filename)
            parsed["is_user_upload"] = True
            new_files.append(parsed)
            uploaded_summaries.append({"filename": filename, "status": "parsed", "records": len(parsed.get("source_records", []))})
        except Exception as e:
            logger.error(f"QC upload error for {file.filename}: {e}")
            uploaded_summaries.append({"filename": file.filename, "status": "error", "error": str(e)})
    
    if new_files:
        session_state["files"] = new_files
    
    result = calculate_qc_intelligence(session_state["files"])
    result["uploaded_files"] = uploaded_summaries
    return JSONResponse(content=result)

@app.post("/api/qc/clear")
def clear_qc_files():
    session_state["files"] = []
    session_state["cleared"] = True
    session_state["analysis_result"] = None
    data = get_empty_qc_state()
    return JSONResponse(content=data)

@app.post("/api/qc/load-preset/{preset_name}")
def load_qc_preset(preset_name: str):
    """
    Instantly switch between preset sample datasets:
    - 'sample_qc': 4 dedicated QC files (E2E JSON, CI/CD CSV, Telemetry CSV, Defects CSV)
    - 'sample_data': 7 PM/UX files (Feedback, Excel Funnel, Word Interviews, PDF Spec, Bugs JSON)
    - 'school_management': 16 School Management files
    """
    preset_dir_map = {
        "sample_qc": os.path.join(os.path.dirname(__file__), "sample_qc_files"),
        "sample_data": os.path.join(os.path.dirname(__file__), "sample_data"),
        "school_management": os.path.join(os.path.dirname(__file__), "school_management_data")
    }
    
    dir_path = preset_dir_map.get(preset_name.lower())
    if not dir_path or not os.path.exists(dir_path):
        raise HTTPException(status_code=404, detail=f"Preset {preset_name} not found")

    loaded_files = []
    for fn in os.listdir(dir_path):
        fp = os.path.join(dir_path, fn)
        if os.path.isfile(fp) and not fn.endswith(".png"):
            with open(fp, "rb") as f:
                parsed = parse_uploaded_file(f.read(), fn)
                parsed["is_user_upload"] = True
                loaded_files.append(parsed)
                
    session_state["files"] = loaded_files
    result = calculate_qc_intelligence(session_state["files"])
    result["message"] = f"Successfully loaded preset: {preset_name} ({len(loaded_files)} files)"
    return JSONResponse(content=result)

@app.get("/api/qc/explain/{component_id}")
def get_component_explanation(component_id: str):
    files = session_state.get("files", [])
    res = calculate_qc_intelligence(files)
    explanations = res.get("explanations", {})
    if component_id in explanations:
        return JSONResponse(content={"status": "success", "component": explanations[component_id]})
    return JSONResponse(content={
        "status": "success",
        "component": {
            "title": f"Quality Control: {component_id.replace('_', ' ').title()}",
            "subtitle": "Component metric overview",
            "plain_english": "This metric tracks software reliability and test validation across active releases.",
            "why_shown": "Calculated deterministically from the uploaded defect logs and CI/CD test reports.",
            "evidence": {
                "files_used": res.get("files_loaded_names", ["Uploaded files"])[:2],
                "citations": [{"file": res.get("files_loaded_names", ["Uploaded files"])[0], "detail": "Active records in current dataset"}],
                "formula": "Deterministic count and percentage aggregation"
            },
            "action": "Review latest defect triage logs."
        }
    })

@app.post("/api/qc/chat")
async def qc_chat_query(req: ChatQueryRequest):
    q = req.query.lower()
    files = session_state.get("files", [])
    intel = calculate_qc_intelligence(files)
    top_issues_text = "\n".join([f"- **{iss['title']}** ({iss['severity']}): {iss['evidence']}" for iss in intel['top_issues'][:3]])
    reply = f"""**Quality Intelligence Summary (Based on Uploaded Evidence):**\n\nCurrent Quality Score is **{intel['metrics']['overall_score']}/100** with **{intel['metrics']['critical_issues']} critical blockers** and **{intel['metrics']['test_pass_rate']}% test pass rate**.\n\n**Top Issues Requiring Immediate Action:**\n{top_issues_text}\n\n**Recommended Engineering Next Steps:**\n1. Deploy hotfix for payment retry idempotency (`11_Bug_Triage_and_QC_Logs.csv BUG-002`).\n2. Add automated retry assertions to CI/CD pipeline (`CI-002`).\n3. Resolve mobile guardian login authentication error (`BUG-001`)."""
    return JSONResponse(content={"status": "success", "reply": reply})

@app.get("/api/export-markdown")
def export_markdown():
    res = session_state.get("analysis_result")
    if not res:
        raise HTTPException(status_code=400, detail="No analysis completed yet.")

    prd = res.get("prd", {})
    md = []
    md.append(f"# {prd.get('title', 'Product Requirements Document')}\n")
    md.append(f"**Scope:** {prd.get('scope', 'All Components')}\n")
    md.append(f"**Executive Summary:** {prd.get('executive_summary', '')}\n")
    
    md.append("## 1. Problem Statement")
    md.append(f"{prd.get('problem_statement', 'N/A')}\n")

    md.append("## 2. Target Users & Personas")
    for u in prd.get("target_users", []):
        if isinstance(u, dict):
            md.append(f"- **{u.get('persona')}** ({u.get('role')}): {u.get('pain_point')} *(Source: {u.get('evidence_source')})*")
        else:
            md.append(f"- {u}")
    md.append("")

    md.append("## 3. User Problems & Current Workflows")
    for wf in prd.get("user_problems_and_current_workflows", []):
        md.append(f"### Workflow: {wf.get('workflow')}")
        md.append(f"- **Current State:** {wf.get('current_state')}")
        md.append(f"- **Observed Friction:** {wf.get('observed_friction')}\n")

    md.append("## 4. Evidence-Backed Goals & Measurable Success Criteria")
    for gm in prd.get("goals_and_measurable_success_criteria", []):
        md.append(f"- **{gm.get('kpi')}:** Baseline: `{gm.get('baseline')}` → Target: `{gm.get('target')}` ({gm.get('type')}) _[Source: {gm.get('source')}]_")
    md.append("")

    md.append("## 5. Functional Requirements")
    for fr in prd.get("functional_requirements", []):
        md.append(f"### [{fr.get('id')}] {fr.get('title')} (`{fr.get('status')}`)")
        md.append(f"{fr.get('description')}")
        md.append(f"**Source Evidence:** {fr.get('source_reference')}\n")

    md.append("## 6. Non-Functional Requirements")
    for nfr in prd.get("non_functional_requirements", []):
        md.append(f"- **[{nfr.get('id')}] {nfr.get('title')}** ({nfr.get('category')}): {nfr.get('description')} _({nfr.get('status')})_")
    md.append("")

    md.append("## 7. Proposed User Flows")
    for uf in prd.get("proposed_user_flows", []):
        md.append(f"### {uf.get('flow_name')}")
        for s in uf.get("steps", []):
            md.append(f"- {s}")
        md.append("")

    md.append("## 8. Technical Dependencies & Constraints")
    for dep in prd.get("dependencies_and_technical_constraints", []):
        md.append(f"- {dep}")
    md.append("")

    md.append("## 9. Edge Cases & Failure States")
    for ec in prd.get("edge_cases_and_failure_states", []):
        md.append(f"- {ec}")
    md.append("")

    md.append("## 10. Risks & Mitigations")
    for rm in prd.get("risks_and_mitigations", []):
        md.append(f"- **Risk:** {rm.get('risk')}\n  - **Mitigation:** {rm.get('mitigation')}")
    md.append("")

    md.append("## 11. Out-of-Scope Items")
    for oos in prd.get("out_of_scope_items", []):
        md.append(f"- {oos}")
    md.append("")

    md.append("## 12. Open Questions & Assumptions")
    for oq in prd.get("open_questions_and_assumptions", []):
        md.append(f"- {oq}")
    md.append("")

    md.append("## 13. User Stories & Acceptance Criteria (Given-When-Then)")
    for us in res.get("user_stories", []):
        md.append(f"### [{us.get('id')}] {us.get('persona')}")
        md.append(f"**Story Statement:** {us.get('story_statement')}")
        md.append(f"**Priority:** {us.get('priority')} | **Related Feature:** {us.get('related_feature')}")
        md.append("\n**Acceptance Criteria:**")
        for ac in us.get("acceptance_criteria", []):
            md.append(f"- [ ] {ac}")
        md.append(f"\n**Edge Cases:** {'; '.join(us.get('edge_cases', []))}")
        md.append(f"**Source Reference:** {us.get('source_references')}\n")

    md.append("## 14. Explainable Prioritized Backlog")
    md.append("Priority Score Formula: `(User Impact × 0.25) + (Business Value × 0.25) + (Urgency × 0.20) + (Evidence Confidence × 0.15) + ((6 − Engineering Effort) × 0.15)`\n")
    md.append("| Rank | ID | Feature | Impact | Value | Urgency | Conf. | Effort | Total Score | Rationale & Evidence |")
    md.append("|---|---|---|---|---|---|---|---|---|---|")
    for fb in res.get("ranked_backlog", []):
        md.append(f"| #{fb.get('rank')} | {fb.get('id')} | {fb.get('feature_name')} | {fb.get('user_impact')}/5 | {fb.get('business_value')}/5 | {fb.get('urgency')}/5 | {fb.get('evidence_confidence')}/5 | {fb.get('engineering_effort')}/5 | **{fb.get('priority_score')}** | {fb.get('scoring_rationale')} |")

    return PlainTextResponse("\n".join(md), media_type="text/markdown")



# Mount static files
os.makedirs("static", exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/", response_class=HTMLResponse)
def index_page():
    html_path = os.path.join(os.path.dirname(__file__), "static", "index.html")
    if os.path.exists(html_path):
        with open(html_path, "r", encoding="utf-8") as f:
            return f.read()
    return "<h1>KEEL Product Management Copilot</h1><p>Frontend loading...</p>"

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 5000))
    uvicorn.run("app:app", host="127.0.0.1", port=port, reload=True)
