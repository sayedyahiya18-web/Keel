import urllib.request
import json
import sys

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

import os
port = int(os.environ.get("PORT", 2000))

# 1. Load school sample
load_req = urllib.request.Request(f"http://127.0.0.1:{port}/api/load-school-sample", method="POST")
with urllib.request.urlopen(load_req) as resp:
    load_data = json.loads(resp.read().decode("utf-8"))
print(f"Loaded {len(load_data.get('files', []))} files.")

# 2. Analyze
analyze_req = urllib.request.Request(f"http://127.0.0.1:{port}/api/analyze", method="POST")
with urllib.request.urlopen(analyze_req) as resp:
    data = json.loads(resp.read().decode("utf-8"))

prd = data.get("prd", {})
qg = prd.get("quality_gate", {})

print("========================================")
print("PROJECT TITLE:", prd.get("project_title"))
print("========================================")
print("PROBLEM STATEMENT:")
print(prd.get("problem_statement"))
print("========================================")
print(f"QUALITY GATE: {qg.get('score')} | ALL PASSED: {qg.get('all_passed')}")
for c in qg.get("checks", []):
    status = "PASS" if c["passed"] else "FAIL"
    print(f"  [{status}] {c['name']} - {c['details']}")

print("========================================")
print(f"FUNCTIONAL REQUIREMENTS ({len(prd.get('functional_requirements', []))} items):")
for fr in prd.get("functional_requirements", []):
    print(f"\n{fr.get('id')} — {fr.get('title')}")
    print(f"  Problem: {fr.get('problem')}")
    print(f"  User Impact: {fr.get('user_impact')}")
    print(f"  Proposed Behavior: {fr.get('proposed_behavior')}")
    print(f"  Status Note: {fr.get('status_note')}")
    print(f"  Acceptance Criteria ({len(fr.get('acceptance_criteria', []))} items):")
    for ac in fr.get("acceptance_criteria", []):
        print(f"    - {ac}")
    print(f"  Raw records behind progressive disclosure: {len(fr.get('raw_records', []))} records")

print("========================================")
print(f"KPIS ({len(prd.get('goals_and_measurable_success_criteria', []))} items):")
for g in prd.get("goals_and_measurable_success_criteria", []):
    print(f"  Metric: {g.get('kpi')} | Baseline: {g.get('baseline')} | Target: {g.get('target')} | Type: {g.get('type')}")

print("========================================")
print(f"USER FLOWS ({len(prd.get('proposed_user_flows', []))} items):")
for uf in prd.get("proposed_user_flows", []):
    print(f"  Flow: {uf.get('flow_name')} | Persona: {uf.get('persona')}")
    print(f"  Steps: {len(uf.get('steps', []))} steps | Recovery: {uf.get('recovery', 'N/A')[:60]}...")
