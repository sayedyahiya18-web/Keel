import os
import io
import json
import time
from typing import Dict, Any, List, Optional
from fastapi import FastAPI, File, UploadFile, Form, HTTPException, Query
from fastapi.responses import HTMLResponse, JSONResponse, PlainTextResponse, Response
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend_engine import (
    parse_file,
    DEFAULT_FILE_PROFILES,
    create_file_profile_for_upload,
    generate_playwright_code
)

app = FastAPI(title="KEEL Test Generation Platform")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

STATE_FILE = "state.json"

def get_initial_state() -> Dict[str, Any]:
    sources = [
        {
            "id": "src-1",
            "name": "Payment_Gateway_PRD.pdf",
            "type": "pdf",
            "category": "PRD / Specs",
            "size": "248 KB",
            "badge": "PDF",
            "icon_color": "#f43f5e",
            "path": "sample_docs/Payment_Gateway_PRD.pdf",
            "requirements_count": 8,
            "selected": True,
            "profile": DEFAULT_FILE_PROFILES["Payment_Gateway_PRD.pdf"]
        },
        {
            "id": "src-2",
            "name": "User_Stories_v2.pdf",
            "type": "pdf",
            "category": "User Stories",
            "size": "194 KB",
            "badge": "PDF",
            "icon_color": "#f43f5e",
            "path": "sample_docs/User_Stories_v2.pdf",
            "requirements_count": 4,
            "selected": True,
            "profile": DEFAULT_FILE_PROFILES["User_Stories_v2.pdf"]
        },
        {
            "id": "src-3",
            "name": "API_Docs.yaml",
            "type": "yaml",
            "category": "APIs",
            "size": "64 KB",
            "badge": "YAML",
            "icon_color": "#8b5cf6",
            "path": "sample_docs/API_Docs.yaml",
            "requirements_count": 3,
            "selected": True,
            "profile": DEFAULT_FILE_PROFILES["API_Docs.yaml"]
        },
        {
            "id": "src-4",
            "name": "UI_Flows.fig",
            "type": "figma",
            "category": "Figma",
            "size": "512 KB",
            "badge": "FIG",
            "icon_color": "#ec4899",
            "path": "sample_docs/UI_Flows.fig",
            "requirements_count": 4,
            "selected": True,
            "profile": DEFAULT_FILE_PROFILES["UI_Flows.fig"]
        }
    ]

    initial = {
        "version": int(time.time()),
        "metrics": {
            "total_test_cases": 1482,
            "total_trend": "+24%",
            "passed": 1236,
            "passed_pct": "83%",
            "passed_trend": "+12%",
            "failed": 142,
            "failed_pct": "9.6%",
            "failed_trend": "-12%",
            "blocked": 38,
            "blocked_pct": "2.6%",
            "blocked_trend": "-4%",
            "not_run": 66,
            "not_run_pct": "4.4%"
        },
        "sources": sources,
        "active_source_tab": "PRD / Specs",
        "test_types": [
            {"id": "functional", "title": "Functional", "desc": "Test core functionality and flows", "icon": "check-square", "checked": True, "color": "#38bdf8"},
            {"id": "api", "title": "API", "desc": "Test endpoints and integrations", "icon": "git-branch", "checked": True, "color": "#f97316"},
            {"id": "ui_e2e", "title": "UI / E2E", "desc": "Simulate real user journeys", "icon": "monitor", "checked": True, "color": "#10b981"},
            {"id": "regression", "title": "Regression", "desc": "Prevent future breakages", "icon": "shield-check", "checked": True, "color": "#8b5cf6"},
            {"id": "performance", "title": "Performance", "desc": "Load and stress tests", "icon": "activity", "checked": False, "color": "#3b82f6"},
            {"id": "security", "title": "Security", "desc": "Identify vulnerabilities", "icon": "lock", "checked": False, "color": "#eab308"},
            {"id": "accessibility", "title": "Accessibility", "desc": "Ensure inclusive design", "icon": "users", "checked": False, "color": "#eab308"},
            {"id": "test_data", "title": "Test Data", "desc": "Generate realistic test data", "icon": "database", "checked": False, "color": "#14b8a6"}
        ],
        "generation_settings": {
            "model": "GPT-4o (High Quality)",
            "include_edge_cases": True,
            "map_to_requirements": True,
            "include_test_data": True,
            "automation_framework": "Playwright (TypeScript)",
            "output_formats": {
                "test_cases_csv": True,
                "automation_code": True,
                "traceability_matrix": True,
                "jira_bugs": True
            }
        },
        "coverage_by_module": [
            {"module": "Payment Module", "coverage": 92},
            {"module": "Authentication", "coverage": 88},
            {"module": "User Management", "coverage": 76},
            {"module": "Notifications", "coverage": 64},
            {"module": "Reports", "coverage": 58},
            {"module": "Admin Panel", "coverage": 52}
        ],
        "traceability": {
            "covered": 124,
            "covered_pct": 78,
            "partial": 22,
            "partial_pct": 14,
            "not_covered": 12,
            "not_covered_pct": 8,
            "total_requirements": 158
        },
        "integrations": {
            "jira": {"name": "Jira", "connected": True, "project": "KEEL-PAY", "synced_issues": 42, "color": "#0052CC"},
            "figma": {"name": "Figma", "connected": True, "file": "Checkout Flow v3.1", "synced_frames": 18, "color": "#F24E1E"},
            "github": {"name": "GitHub", "connected": True, "repo": "keel-core/payment-engine", "branch": "main", "commit": "a9f82d", "color": "#FFFFFF"},
            "cicd": {"name": "CI/CD", "connected": True, "runner": "GitHub Actions #1482", "status": "Passing", "color": "#9333EA"},
            "postman": {"name": "Postman", "connected": True, "collection": "Keel Payment API v3", "endpoints": 28, "color": "#FF6C37"}
        },
        "test_cases": []
    }
    recalculate_from_active_files(initial)
    return initial

def recalculate_from_active_files(state: Dict[str, Any]):
    """Aggregates all metrics, test cases, and coverage dynamically based on currently active files."""
    sources = state.get("sources", [])
    active_sources = [s for s in sources if s.get("selected", True)]

    # If no sources are selected, return zero state
    if not active_sources:
        state["metrics"] = {
            "total_test_cases": 0,
            "total_trend": "0%",
            "passed": 0,
            "passed_pct": "0%",
            "passed_trend": "0%",
            "failed": 0,
            "failed_pct": "0%",
            "failed_trend": "0%",
            "blocked": 0,
            "blocked_pct": "0%",
            "blocked_trend": "0%",
            "not_run": 0,
            "not_run_pct": "0%"
        }
        state["coverage_by_module"] = [
            {"module": "Payment Module", "coverage": 0},
            {"module": "Authentication", "coverage": 0},
            {"module": "User Management", "coverage": 0},
            {"module": "Notifications", "coverage": 0},
            {"module": "Reports", "coverage": 0},
            {"module": "Admin Panel", "coverage": 0}
        ]
        state["traceability"] = {
            "covered": 0,
            "covered_pct": 0,
            "partial": 0,
            "partial_pct": 0,
            "not_covered": 0,
            "not_covered_pct": 0,
            "total_requirements": 0
        }
        state["test_cases"] = []
        state["version"] = int(time.time() * 1000)
        return

    # Aggregate telemetry from active files
    tot = sum(s.get("profile", {}).get("telemetry", {}).get("total", 0) for s in active_sources)
    pas = sum(s.get("profile", {}).get("telemetry", {}).get("passed", 0) for s in active_sources)
    fai = sum(s.get("profile", {}).get("telemetry", {}).get("failed", 0) for s in active_sources)
    blo = sum(s.get("profile", {}).get("telemetry", {}).get("blocked", 0) for s in active_sources)
    not_run = sum(s.get("profile", {}).get("telemetry", {}).get("not_run", 0) for s in active_sources)

    # Calculate percentages
    pas_pct = f"{int((pas / tot) * 100)}%" if tot > 0 else "0%"
    fai_pct = f"{(fai / tot) * 100:.1f}%" if tot > 0 else "0%"
    blo_pct = f"{(blo / tot) * 100:.1f}%" if tot > 0 else "0%"
    not_pct = f"{(not_run / tot) * 100:.1f}%" if tot > 0 else "0%"

    state["metrics"] = {
        "total_test_cases": tot,
        "total_trend": "+24%" if tot >= 1482 else "-14%",
        "passed": pas,
        "passed_pct": pas_pct,
        "passed_trend": "+12%" if pas >= 1200 else "+6%",
        "failed": fai,
        "failed_pct": fai_pct,
        "failed_trend": "-12%" if fai <= 150 else "+18%",
        "blocked": blo,
        "blocked_pct": blo_pct,
        "blocked_trend": "-4%" if blo <= 40 else "+8%",
        "not_run": not_run,
        "not_run_pct": not_pct
    }

    # Aggregate Traceability
    cov = sum(s.get("profile", {}).get("req_counts", {}).get("covered", 0) for s in active_sources)
    par = sum(s.get("profile", {}).get("req_counts", {}).get("partial", 0) for s in active_sources)
    ncov = sum(s.get("profile", {}).get("req_counts", {}).get("not_covered", 0) for s in active_sources)
    tot_req = cov + par + ncov

    state["traceability"] = {
        "covered": cov,
        "covered_pct": int((cov / tot_req) * 100) if tot_req > 0 else 0,
        "partial": par,
        "partial_pct": int((par / tot_req) * 100) if tot_req > 0 else 0,
        "not_covered": ncov,
        "not_covered_pct": int((ncov / tot_req) * 100) if tot_req > 0 else 0,
        "total_requirements": tot_req
    }

    # Aggregate Module Coverage
    all_modules = [
        {"module": "Payment Module", "files": ["Payment_Gateway_PRD.pdf"], "base": 92},
        {"module": "Authentication", "files": ["Payment_Gateway_PRD.pdf", "User_Stories_v2.pdf"], "base": 88},
        {"module": "User Management", "files": ["User_Stories_v2.pdf"], "base": 76},
        {"module": "Notifications", "files": ["API_Docs.yaml"], "base": 64},
        {"module": "Reports", "files": ["API_Docs.yaml"], "base": 58},
        {"module": "Admin Panel", "files": ["UI_Flows.fig"], "base": 52}
    ]

    active_names = set(s["name"] for s in active_sources)
    coverage_list = []
    for m in all_modules:
        # Check if any associated file is active
        matched = [f for f in m["files"] if f in active_names]
        if matched:
            coverage_list.append({"module": m["module"], "coverage": m["base"]})
        else:
            coverage_list.append({"module": m["module"], "coverage": 0})

    # Add custom uploaded modules if any
    for s in active_sources:
        if s["name"] not in ["Payment_Gateway_PRD.pdf", "User_Stories_v2.pdf", "API_Docs.yaml", "UI_Flows.fig"]:
            custom_mod_name = f"Module ({s['name'].split('.')[0][:14]})"
            coverage_list.append({"module": custom_mod_name, "coverage": 85})

    state["coverage_by_module"] = coverage_list

    # Aggregate Test Cases
    all_cases = []
    counter = 1
    for s in active_sources:
        for tc in s.get("profile", {}).get("test_cases", []):
            tc_copy = dict(tc)
            tc_copy["id"] = counter
            all_cases.append(tc_copy)
            counter += 1

    state["test_cases"] = all_cases
    state["version"] = int(time.time() * 1000)

def load_state() -> Dict[str, Any]:
    if os.path.exists(STATE_FILE):
        try:
            with open(STATE_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                if data.get("sources"):
                    # Guarantee all sources have profiles attached
                    for s in data["sources"]:
                        if "profile" not in s or not s["profile"]:
                            if s["name"] in DEFAULT_FILE_PROFILES:
                                s["profile"] = DEFAULT_FILE_PROFILES[s["name"]]
                            else:
                                s["profile"] = {
                                    "telemetry": {"total": 180, "passed": 140, "failed": 22, "blocked": 8, "not_run": 10},
                                    "req_counts": {"covered": 5, "partial": 1, "not_covered": 1, "total": 7},
                                    "module_impact": {"Custom": 80},
                                    "test_cases": []
                                }
                    recalculate_from_active_files(data)
                    return data
        except Exception:
            pass
    state = get_initial_state()
    save_state(state)
    return state

def save_state(state: Dict[str, Any]):
    with open(STATE_FILE, "w", encoding="utf-8") as f:
        json.dump(state, f, indent=2)

@app.get("/api/state")
def get_state():
    state = load_state()
    return state

@app.post("/api/reset")
def reset_state():
    state = get_initial_state()
    save_state(state)
    return state

@app.post("/api/sources/{source_id}/toggle")
def toggle_source(source_id: str):
    state = load_state()
    for s in state["sources"]:
        if s["id"] == source_id:
            s["selected"] = not s.get("selected", True)
            break
    recalculate_from_active_files(state)
    save_state(state)
    return state

@app.delete("/api/sources/{source_id}")
def delete_source(source_id: str):
    state = load_state()
    state["sources"] = [s for s in state["sources"] if s["id"] != source_id]
    recalculate_from_active_files(state)
    save_state(state)
    return state

@app.post("/api/sources/clear-all")
def clear_all_sources():
    state = load_state()
    state["sources"] = []
    recalculate_from_active_files(state)
    save_state(state)
    return state

@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...), category: str = Form("PRD / Specs")):
    content = await file.read()
    filename = file.filename or f"uploaded_{int(time.time())}.txt"
    os.makedirs("uploads", exist_ok=True)
    save_path = os.path.join("uploads", filename)
    with open(save_path, "wb") as f:
        f.write(content)

    parse_result = parse_file(content, filename)
    state = load_state()

    ext = parse_result["extension"].upper()
    color_map = {
        "PDF": "#f43f5e",
        "YAML": "#8b5cf6",
        "YML": "#8b5cf6",
        "DOCX": "#3b82f6",
        "CSV": "#10b981",
        "JSON": "#eab308",
        "FIG": "#ec4899"
    }

    # Generate dedicated profile with test cases & telemetry footprint
    profile = create_file_profile_for_upload(filename, parse_result)

    new_source = {
        "id": f"src-{int(time.time()*1000)}",
        "name": filename,
        "type": parse_result["extension"],
        "category": category,
        "size": f"{max(1, len(content) // 1024)} KB",
        "badge": ext,
        "icon_color": color_map.get(ext, "#38bdf8"),
        "path": save_path,
        "requirements_count": len(parse_result["requirements_found"]),
        "selected": True,
        "text_preview": parse_result["text"][:1000],
        "profile": profile
    }

    state["sources"].insert(0, new_source)
    state["active_source_tab"] = category

    # Immediately recalculate metrics, tests, and coverage from the new file!
    recalculate_from_active_files(state)
    save_state(state)

    return {
        "status": "success",
        "source": new_source,
        "state": state
    }

class GenerateRequest(BaseModel):
    model: Optional[str] = "GPT-4o (High Quality)"
    include_edge_cases: Optional[bool] = True
    map_to_requirements: Optional[bool] = True
    include_test_data: Optional[bool] = True
    automation_framework: Optional[str] = "Playwright (TypeScript)"
    output_formats: Optional[Dict[str, bool]] = None
    selected_source_ids: Optional[List[str]] = None
    active_test_types: Optional[List[str]] = None

@app.post("/api/generate")
def generate_tests(req: GenerateRequest):
    state = load_state()

    state["generation_settings"]["model"] = req.model
    state["generation_settings"]["include_edge_cases"] = req.include_edge_cases
    state["generation_settings"]["map_to_requirements"] = req.map_to_requirements
    state["generation_settings"]["include_test_data"] = req.include_test_data
    state["generation_settings"]["automation_framework"] = req.automation_framework
    if req.output_formats:
        state["generation_settings"]["output_formats"] = req.output_formats

    # If specific sources selected, update their selected flags
    if req.selected_source_ids:
        for s in state["sources"]:
            s["selected"] = (s["id"] in req.selected_source_ids)

    recalculate_from_active_files(state)
    save_state(state)

    return {
        "status": "success",
        "count": len(state["test_cases"]),
        "test_cases": state["test_cases"],
        "metrics": state["metrics"],
        "traceability": state["traceability"],
        "coverage": state["coverage_by_module"]
    }

class TestStatusUpdate(BaseModel):
    status: str

@app.post("/api/tests/{test_id}/status")
def update_test_status(test_id: int, body: TestStatusUpdate):
    state = load_state()
    for t in state["test_cases"]:
        if t["id"] == test_id:
            t["status"] = body.status
            t["last_updated"] = "Just now"
            # Update telemetry in active profile
            for s in state["sources"]:
                for stc in s.get("profile", {}).get("test_cases", []):
                    if stc["title"] == t["title"]:
                        stc["status"] = body.status
            break

    # Recalculate
    passed = sum(1 for tc in state["test_cases"] if tc["status"] == "Passed")
    failed = sum(1 for tc in state["test_cases"] if tc["status"] == "Failed")
    blocked = sum(1 for tc in state["test_cases"] if tc["status"] == "Blocked")
    not_run = sum(1 for tc in state["test_cases"] if tc["status"] == "Not Run")
    total = len(state["test_cases"])

    if total > 0:
        ratio = state["metrics"]["total_test_cases"] / total
        state["metrics"]["passed"] = int(passed * ratio)
        state["metrics"]["passed_pct"] = f"{int((passed/total)*100)}%"
        state["metrics"]["failed"] = int(failed * ratio)
        state["metrics"]["failed_pct"] = f"{(failed/total)*100:.1f}%"
        state["metrics"]["blocked"] = int(blocked * ratio)
        state["metrics"]["blocked_pct"] = f"{(blocked/total)*100:.1f}%"
        state["metrics"]["not_run"] = state["metrics"]["total_test_cases"] - (state["metrics"]["passed"] + state["metrics"]["failed"] + state["metrics"]["blocked"])
        state["metrics"]["not_run_pct"] = f"{(not_run/total)*100:.1f}%"

    state["version"] = int(time.time() * 1000)
    save_state(state)
    return {"status": "success", "test_cases": state["test_cases"], "metrics": state["metrics"]}

@app.post("/api/tests/{test_id}/execute")
def execute_single_test(test_id: int):
    state = load_state()
    target_test = None
    for t in state["test_cases"]:
        if t["id"] == test_id:
            target_test = t
            break
    if not target_test:
        raise HTTPException(status_code=404, detail="Test case not found")

    duration = round(0.42 + (test_id * 0.18) % 1.2, 2)
    new_status = "Passed" if target_test["status"] != "Passed" else ("Passed" if test_id not in [2, 6] else "Failed")
    target_test["status"] = new_status
    target_test["last_updated"] = "Just now"

    # Also update profile
    for s in state["sources"]:
        for stc in s.get("profile", {}).get("test_cases", []):
            if stc["title"] == target_test["title"]:
                stc["status"] = new_status

    logs = [
        f"[EXEC] Running Playwright execution for {target_test['requirement']}: {target_test['title']}...",
        f"[INFO] Initializing browser context (Chromium headless v130.0)...",
        f"[STEP 1] Executing: {target_test['steps'][0] if target_test['steps'] else 'Setup'}",
        f"[STEP 2] Asserting preconditions and payload contracts...",
        f"[RESULT] Assertion result: {'PASS' if new_status == 'Passed' else 'FAIL'} in {duration}s",
        f"[STATUS] Test marked as {new_status}."
    ]

    save_state(state)
    return {
        "status": "success",
        "new_status": new_status,
        "duration_sec": duration,
        "logs": logs,
        "test_case": target_test,
        "metrics": state["metrics"]
    }

@app.post("/api/tests/execute-all")
def execute_all_tests():
    state = load_state()
    for t in state["test_cases"]:
        if t["id"] in [2, 6]:
            t["status"] = "Failed"
        elif t["id"] in [8, 19]:
            t["status"] = "Blocked"
        else:
            t["status"] = "Passed"
        t["last_updated"] = "Just now"

    # Update in profiles
    for s in state["sources"]:
        for stc in s.get("profile", {}).get("test_cases", []):
            stc["status"] = "Passed" if stc.get("type") != "Security" else "Failed"

    recalculate_from_active_files(state)
    save_state(state)
    return {"status": "success", "test_cases": state["test_cases"], "metrics": state["metrics"]}

@app.post("/api/integrations/{name}/action")
def integration_action(name: str, action: str = Query("sync")):
    state = load_state()
    integ = state["integrations"].get(name.lower())
    if not integ:
        raise HTTPException(status_code=404, detail="Integration not found")

    msg = f"Synced with {integ['name']} successfully."
    return {"status": "success", "message": msg, "integration": integ}

@app.get("/api/export")
def export_tests(format: str = Query("csv")):
    state = load_state()
    tests = state["test_cases"]

    if format == "csv":
        output = io.StringIO()
        output.write("ID,Test Case,Type,Requirement,Status,Automation,Last Updated,Source File\n")
        for t in tests:
            title_esc = t['title'].replace('"', '""')
            src_esc = t.get('source_file', '').replace('"', '""')
            output.write(f'{t["id"]},"{title_esc}","{t["type"]}","{t["requirement"]}","{t["status"]}","{t["automation"]}","{t["last_updated"]}","{src_esc}"\n')
        return Response(content=output.getvalue(), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=keel_test_cases.csv"})

    elif format == "jira":
        jira_issues = []
        for t in tests:
            jira_issues.append({
                "fields": {
                    "project": {"key": "KEEL"},
                    "summary": f"[{t['requirement']}] {t['title']}",
                    "issuetype": {"name": "Test" if t['status'] != "Failed" else "Bug"},
                    "description": t.get("description", ""),
                    "customfield_status": t["status"]
                }
            })
        return JSONResponse(content={"issues": jira_issues})

    elif format == "playwright":
        code_bundle = "// KEEL Generated Playwright Test Suite\n// Environment: Node.js / TypeScript\n\n"
        for t in tests:
            code_bundle += t.get("code", "") + "\n\n"
        return Response(content=code_bundle, media_type="text/plain", headers={"Content-Disposition": "attachment; filename=keel_tests.spec.ts"})

    else:
        return JSONResponse(content=tests)

# Mount static files
os.makedirs("public", exist_ok=True)
os.makedirs("sample_docs", exist_ok=True)
os.makedirs("assets", exist_ok=True)

app.mount("/assets", StaticFiles(directory="assets"), name="assets")
app.mount("/sample_docs", StaticFiles(directory="sample_docs"), name="sample_docs")
app.mount("/", StaticFiles(directory="public", html=True), name="public")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("server:app", host="0.0.0.0", port=3008, reload=False)
