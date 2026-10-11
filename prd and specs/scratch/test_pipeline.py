import os
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import re
import json
from collections import defaultdict
from parsers import parse_uploaded_file

# We will test the enhanced analyzer methods
def normalize_domain(raw_name: str) -> str:
    if not raw_name:
        return "General System"
    t = str(raw_name).strip().lower().lstrip("/")
    
    if any(w in t for w in ["login", "identity", "auth", "otp", "password", "guardian account"]):
        return "Guardian Authentication & Login (/login)"
    if any(w in t for w in ["fee", "payment", "invoice", "receipt", "billing"]):
        return "Fee Invoicing & Payment Reconciliation"
    if any(w in t for w in ["attendance", "roster", "roll call", "absence", "register"]):
        return "Class Attendance & Roster Management"
    if any(w in t for w in ["timetable", "schedule", "exam", "room", "academic"]):
        return "Timetable & Room Schedule Synchronization"
    if any(w in t for w in ["admission", "enrollment", "applicant", "student record", "document upload"]):
        return "Student Admissions & Document Verification"
    if any(w in t for w in ["communication", "announcement", "notice", "message"]):
        return "Parent & Guardian Communication Channel"
    if any(w in t for w in ["report", "analytics", "export", "csv"]):
        return "Administrative Reporting & Data Export"
    if any(w in t for w in ["onboard", "signup", "wizard", "step 4"]):
        return "User Onboarding & Signup Flow"
    if any(w in t for w in ["filter", "search", "persistence", "tab"]):
        return "Search & Filter Persistence Across Views"
    if any(w in t for w in ["500", "white screen", "crash", "reliability", "defect"]):
        return "Error Recovery & System Reliability"

    cleaned = re.sub(r'[/_-]+', ' ', raw_name).strip().title()
    for suffix in [" Resolution", " Management", " Streamline", " System"]:
        if cleaned.endswith(suffix):
            cleaned = cleaned[:-len(suffix)]
    return cleaned or "Core Product Flow"

print("Normalized /login:", normalize_domain("/login"))
print("Normalized Login:", normalize_domain("Login"))
print("Normalized /parent/fees:", normalize_domain("/parent/fees"))
print("Normalized Fees:", normalize_domain("Fees"))
print("Normalized Payment:", normalize_domain("Payment"))
