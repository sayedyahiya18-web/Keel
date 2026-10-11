import os
import json
import pandas as pd
from PIL import Image, ImageDraw, ImageFont
import docx
import pymupdf as fitz

os.makedirs("sample_data", exist_ok=True)

# 1. customer_feedback.csv
feedback_data = [
    {"Feedback_ID": "FB-101", "Customer_Segment": "Enterprise", "NPS_Rating": 3, "Feature_Area": "Onboarding", "Feedback_Text": "The 6-step signup wizard takes way too long and keeps freezing on step 4. Our team almost gave up."},
    {"Feedback_ID": "FB-102", "Customer_Segment": "Startup", "NPS_Rating": 4, "Feature_Area": "Reporting", "Feedback_Text": "Export to CSV is missing column headers and frequently times out on large tables."},
    {"Feedback_ID": "FB-103", "Customer_Segment": "Pro", "NPS_Rating": 2, "Feature_Area": "Onboarding", "Feedback_Text": "Why do I need to answer 15 corporate survey questions just to test the product? Let me skip it."},
    {"Feedback_ID": "FB-104", "Customer_Segment": "Enterprise", "NPS_Rating": 8, "Feature_Area": "Analytics", "Feedback_Text": "Love the core dashboard, but search filters reset whenever I switch views."},
    {"Feedback_ID": "FB-105", "Customer_Segment": "Startup", "NPS_Rating": 3, "Feature_Area": "Reliability", "Feedback_Text": "When an error happens, we get a blank white screen with error 500 instead of helpful instructions."}
]
df_feedback = pd.DataFrame(feedback_data)
df_feedback.to_csv("sample_data/customer_feedback.csv", index=False)
print("Created sample_data/customer_feedback.csv")

# 2. product_metrics_q3.xlsx
with pd.ExcelWriter("sample_data/product_metrics_q3.xlsx", engine="openpyxl") as writer:
    df_funnel = pd.DataFrame([
        {"Funnel_Step": "1. Landing Page", "Users": 12500, "Drop_Off_Rate_Percent": 15.2, "Avg_Time_Sec": 42},
        {"Funnel_Step": "2. Email Entry", "Users": 10600, "Drop_Off_Rate_Percent": 8.1, "Avg_Time_Sec": 25},
        {"Funnel_Step": "3. Password Setup", "Users": 9740, "Drop_Off_Rate_Percent": 9.4, "Avg_Time_Sec": 30},
        {"Funnel_Step": "4. Identity & Survey Wizard", "Users": 8820, "Drop_Off_Rate_Percent": 44.8, "Avg_Time_Sec": 190},
        {"Funnel_Step": "5. Workspace Activation", "Users": 4868, "Drop_Off_Rate_Percent": 12.0, "Avg_Time_Sec": 65}
    ])
    df_funnel.to_excel(writer, sheet_name="Funnel_Conversion", index=False)

    df_retention = pd.DataFrame([
        {"Month": "July", "Active_Users": 24200, "Churn_Rate_Percent": 4.2, "NPS_Score": 38},
        {"Month": "August", "Active_Users": 25100, "Churn_Rate_Percent": 5.8, "NPS_Score": 32},
        {"Month": "September", "Active_Users": 23900, "Churn_Rate_Percent": 7.4, "NPS_Score": 27}
    ])
    df_retention.to_excel(writer, sheet_name="User_Retention", index=False)
print("Created sample_data/product_metrics_q3.xlsx")

# 3. user_research_interviews.docx
doc = docx.Document()
doc.add_heading("User Research Synthesis - Q3 Friction Points", level=1)
doc.add_paragraph("Conducted 12 in-depth customer interviews with product leads and operations managers.")

doc.add_heading("Customer Voices & Quotes", level=2)
doc.add_paragraph("User says: 'I just wanted to see if the tool solved my problem, but I hit a brick wall on the 4th onboarding screen.'")
doc.add_paragraph("User says: 'When our data export failed, nobody knew whether the job crashed or was still running in background.'")
doc.add_paragraph("User says: 'We love the speed once inside, but getting new teammates onboarded is painful.'")

doc.add_heading("Observed Obstacles", level=2)
doc.add_paragraph("1. Too many mandatory verification steps before product value is shown.")
doc.add_paragraph("2. Lack of transparent progress indicators for long-running export tasks.")
doc.add_paragraph("3. Inconsistent search filter persistence across tabs.")
doc.save("sample_data/user_research_interviews.docx")
print("Created sample_data/user_research_interviews.docx")

# 4. legacy_product_spec.pdf
pdf_doc = fitz.open()
page = pdf_doc.new_page()
pdf_text = """
LEGACY PRODUCT ARCHITECTURE & ONBOARDING SPECIFICATION
Document ID: SPEC-2022-V2
Status: Active / Deprecated Candidate

Section 3.1: Mandatory User Onboarding Flow
To comply with legacy compliance protocol, all accounts MUST undergo a mandatory 6-step identity verification questionnaire prior to unlocking the product workspace.
- Step 1: Account credentials
- Step 2: Company size
- Step 3: Job title and department
- Step 4: 15-question security and usage survey (MANDATORY)
- Step 5: Billing details entry
- Step 6: Confirmation redirect

Constraint: Users CANNOT bypass Step 4 under any circumstance.
Notice: Any proposal to reduce or remove Step 4 requires architectural review.
"""
page.insert_text((50, 60), pdf_text, fontsize=11)
pdf_doc.save("sample_data/legacy_product_spec.pdf")
pdf_doc.close()
print("Created sample_data/legacy_product_spec.pdf")

# 5. bug_tracker_export.json
bugs_data = [
    {
        "id": "BUG-301",
        "title": "Onboarding wizard Step 4 freezes on mobile web and slow connections",
        "severity": "Critical",
        "component": "Onboarding",
        "reported_count": 89,
        "status": "Open",
        "description": "Validation API timeout causes infinite spinner on Step 4 survey submission."
    },
    {
        "id": "BUG-302",
        "title": "CSV export fails with 500 error when dataset exceeds 500 rows",
        "severity": "High",
        "component": "Exports",
        "reported_count": 34,
        "status": "In Progress",
        "description": "Memory limit exceeded during CSV generation; no user-facing recovery guidance."
    },
    {
        "id": "BUG-303",
        "title": "Search filter parameters reset to default when switching between tabs",
        "severity": "Medium",
        "component": "Dashboard",
        "reported_count": 21,
        "status": "Open",
        "description": "URL query parameters are not synced with active UI state."
    }
]
with open("sample_data/bug_tracker_export.json", "w", encoding="utf-8") as f:
    json.dump(bugs_data, f, indent=2)
print("Created sample_data/bug_tracker_export.json")

# 6. team_sync_notes.txt
notes_text = """
WEEKLY PRODUCT & ENGINEERING SYNC NOTES
Date: October 6

Key Discussion Points:
1. Churn rate jumped to 7.4% in September. Funnel data shows 44.8% of signups abandon at Step 4.
2. Engineering estimate: Simplifying onboarding to a 2-step progressive flow takes 2 weeks of effort.
3. Customer interviews align: Users despise the 15 survey questions before seeing any value.
4. Note the conflict: Legacy Spec SPEC-2022-V2 still states Step 4 is mandatory. Legal confirmed this is no longer required and can be replaced with optional onboarding cards inside the app.
5. Missing Information: We need clear SLA response time limits for the CSV export feature before finalizing its PRD.
"""
with open("sample_data/team_sync_notes.txt", "w", encoding="utf-8") as f:
    f.write(notes_text)
print("Created sample_data/team_sync_notes.txt")

# 7. whiteboard_wireframe.png (Scanned document / whiteboard sketch with text for OCR)
img = Image.new("RGB", (900, 600), color=(250, 250, 248))
draw = ImageDraw.Draw(img)

# Draw simulated whiteboard text and boxes
draw.rectangle([(40, 40), (860, 560)], outline=(200, 205, 215), width=2)
draw.text((60, 60), "WHITEBOARD SKETCH: STREAMLINED ONBOARDING", fill=(30, 41, 59))
draw.text((60, 100), "Goal: Cut onboarding drop-off from 45% down to under 10%", fill=(71, 85, 105))

# Step 1 box
draw.rectangle([(70, 150), (420, 280)], outline=(100, 116, 139), width=2, fill=(245, 247, 250))
draw.text((90, 170), "STEP 1: Quick Sign Up", fill=(15, 23, 42))
draw.text((90, 200), "- Email and Password only", fill=(51, 65, 85))
draw.text((90, 230), "- Social OAuth (Google / GitHub)", fill=(51, 65, 85))

# Step 2 box
draw.rectangle([(480, 150), (830, 280)], outline=(100, 116, 139), width=2, fill=(245, 247, 250))
draw.text((500, 170), "STEP 2: Instant Workspace", fill=(15, 23, 42))
draw.text((500, 200), "- Name workspace & jump right in", fill=(51, 65, 85))
draw.text((500, 230), "- Skip all 15 survey questions", fill=(51, 65, 85))

# Notes at bottom
draw.text((70, 320), "DECISIONS:", fill=(15, 23, 42))
draw.text((70, 350), "1. Deprecate legacy 6-step wizard completely.", fill=(51, 65, 85))
draw.text((70, 385), "2. Move survey questions to non-blocking post-activation prompts.", fill=(51, 65, 85))
draw.text((70, 420), "3. Add instant background CSV export with real-time progress bar.", fill=(51, 65, 85))
draw.text((70, 455), "4. Target ship date: End of Sprint 4 (2 weeks effort).", fill=(51, 65, 85))

img.save("sample_data/whiteboard_wireframe.png")
print("Created sample_data/whiteboard_wireframe.png")
