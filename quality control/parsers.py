import os
import io
import json
import logging
from typing import Dict, Any, List, Optional
import pandas as pd
from PIL import Image

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("keel_parsers")

# PyMuPDF
try:
    import pymupdf as fitz
except ImportError:
    try:
        import fitz
    except ImportError:
        fitz = None
        logger.warning("PyMuPDF not available")

# python-docx
try:
    import docx
except ImportError:
    docx = None
    logger.warning("python-docx not available")

# pytesseract
try:
    import pytesseract
except ImportError:
    pytesseract = None

# RapidOCR fallback
rapid_ocr_engine = None
try:
    from rapidocr import RapidOCR
    rapid_ocr_engine = RapidOCR()
except Exception as e:
    logger.warning(f"RapidOCR fallback not initialized: {e}")


def ocr_image(image_bytes: bytes) -> str:
    """
    Extracts text from scanned image bytes using pytesseract or RapidOCR.
    """
    text = ""
    # Try pytesseract first if tesseract binary is available
    if pytesseract is not None:
        try:
            img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
            text = pytesseract.image_to_string(img).strip()
            if text:
                return text
        except Exception as e:
            logger.debug(f"pytesseract failed, trying RapidOCR: {e}")

    # Fallback to RapidOCR
    if rapid_ocr_engine is not None:
        try:
            img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
            import numpy as np
            img_np = np.array(img)
            result = rapid_ocr_engine(img_np)
            if result:
                if hasattr(result, "txts") and result.txts:
                    text = "\n".join(result.txts).strip()
                elif hasattr(result, "to_markdown"):
                    text = result.to_markdown().strip()
                elif isinstance(result, (list, tuple)) and result and len(result) > 0 and result[0]:
                    lines = [line[1] for line in result[0] if line and len(line) > 1]
                    text = "\n".join(lines).strip()
            if text:
                return text
        except Exception as e:
            logger.warning(f"RapidOCR extraction failed: {e}")

    return text or "[No text detected via OCR]"


def classify_file_content(filename: str, sample_text: str, columns: List[str] = None) -> str:
    """
    Classifies file by actual content rather than relying solely on filename.
    """
    text_lower = (sample_text or "").lower()
    cols_lower = [str(c).lower() for c in (columns or [])]
    
    # Check columns and content
    if any(c in cols_lower for c in ["nps_rating", "feedback_text", "user_comment", "survey_response", "sentiment", "customer_quote"]) or \
       any(w in text_lower for w in ["customer feedback", "interviewee:", "user says:", "customer said", "nps score"]):
        return "Customer Feedback & Research"
    
    if any(c in cols_lower for c in ["drop_off_rate", "churn_rate", "active_users", "conversion_rate", "page_views", "bounce_rate", "mau", "dau"]) or \
       any(w in text_lower for w in ["funnel conversion", "churn rate", "drop-off", "active users", "retention"]):
        return "Product Analytics & KPIs"
    
    if any(c in cols_lower for c in ["severity", "bug_id", "issue_id", "defect", "reported_count", "stacktrace"]) or \
       any(w in text_lower for w in ["bug-", "defect", "error 500", "crash report", "stack trace", "infinite spinner", "triage"]):
        return "Defect & Bug Tracker"
    
    if any(c in cols_lower for c in ["ticket_id", "requester_role", "resolution", "ticket"]) or \
       any(w in text_lower for w in ["support ticket", "tkt-", "ticket_id", "requester", "otp delivery"]):
        return "Support & Incident Tickets"

    if any(c in cols_lower for c in ["pipeline_id", "build_id", "commit_id", "stage", "test_passed", "test_failed", "deployed_environment"]) or \
       any(w in text_lower for w in ["pipeline_id", "cicd", "ci/cd", "build_date", "unit tests", "integration tests", "smoke tests"]):
        return "CI/CD & Build Pipeline Data"

    if any(c in cols_lower for c in ["release_id", "baseline_value", "current_value", "metric", "regression"]) or \
       any(w in text_lower for w in ["release_id", "rel-", "baseline_value", "current_value", "telemetry", "release telemetry"]):
        return "Release Telemetry & Performance"

    if any(c in cols_lower for c in ["prd_id", "problem_statement", "proposed_solution", "success_metric"]) or \
       any(w in text_lower for w in ["prd-", "problem_statement", "proposed_solution", "success_metric"]):
        return "Product Requirements & PRD"

    if any(c in cols_lower for c in ["story_id", "user_story", "acceptance_criteria"]) or \
       any(w in text_lower for w in ["us-", "as a ", "i want to ", "so that ", "acceptance criteria"]):
        return "User Stories & Acceptance Criteria"

    if any(c in cols_lower for c in ["backlog_id", "estimate_points", "sprint", "work_item"]) or \
       any(w in text_lower for w in ["bl-", "sprint 1", "sprint 2", "estimate_points", "backlog_id"]):
        return "Sprint & Task Backlog"


def parse_csv(file_bytes: bytes, filename: str) -> Dict[str, Any]:
    """
    Parses CSV files using pandas, extracting summary, column headers, and source registry records.
    """
    if len(file_bytes.strip()) == 0:
        return {
            "filename": filename,
            "format": "csv",
            "content_class": "Empty Document",
            "data_quality_issues": ["File is empty (0 bytes)."],
            "source_records": [],
            "extracted_text": "[Empty File]"
        }

    for enc in ["utf-8", "latin1", "cp1252"]:
        try:
            df = pd.read_csv(io.BytesIO(file_bytes), encoding=enc)
            break
        except Exception:
            continue
    else:
        df = pd.read_csv(io.BytesIO(file_bytes), errors="ignore")

    rows_count, cols_count = df.shape
    columns = [str(c) for c in df.columns]

    # Data Quality Validation
    data_quality_issues = []
    missing_count = int(df.isna().sum().sum())
    if missing_count > 0:
        data_quality_issues.append(f"Detected {missing_count} missing or empty cells across dataset.")
    duplicate_rows = int(df.duplicated().sum())
    if duplicate_rows > 0:
        data_quality_issues.append(f"Found {duplicate_rows} duplicate rows.")

    df_clean = df.fillna("").head(500) if rows_count > 500 else df.fillna("")
    records = df_clean.to_dict(orient="records")

    num_summary = {}
    for col in df.select_dtypes(include=["number"]).columns:
        num_summary[col] = {
            "mean": round(float(df[col].mean()), 2) if not pd.isna(df[col].mean()) else 0,
            "min": round(float(df[col].min()), 2) if not pd.isna(df[col].min()) else 0,
            "max": round(float(df[col].max()), 2) if not pd.isna(df[col].max()) else 0,
            "count": int(df[col].count())
        }

    # Build Source Registry
    source_records = []
    text_lines = [f"CSV File: {filename} ({rows_count} rows, {cols_count} columns)", f"Columns: {', '.join(columns)}"]
    if num_summary:
        text_lines.append(f"Metric Summaries: {json.dumps(num_summary)}")
    text_lines.append("Extracted Records:")

    for idx, r in enumerate(records):
        rec_id = f"EV-{filename}-row-{idx+1}"
        row_str = " | ".join([f"{k}: {v}" for k, v in r.items() if str(v).strip()])
        text_lines.append(f"- [Row {idx+1}] {row_str}")
        source_records.append({
            "evidence_id": rec_id,
            "filename": filename,
            "location": f"Row {idx+1}",
            "raw_text": row_str,
            "fields": r,
            "record_type": "Table Row"
        })

    full_text = "\n".join(text_lines)
    content_class = classify_file_content(filename, full_text, columns)

    return {
        "filename": filename,
        "format": "csv",
        "content_class": content_class,
        "rows": rows_count,
        "columns": columns,
        "metrics_summary": num_summary,
        "data_quality_issues": data_quality_issues,
        "source_records": source_records,
        "records_sample": records[:30],
        "extracted_text": full_text
    }


def parse_xlsx(file_bytes: bytes, filename: str) -> Dict[str, Any]:
    """
    Parses Excel files using pandas/openpyxl, preserving sheets, tables, and source registry records.
    """
    if len(file_bytes.strip()) == 0:
        return {
            "filename": filename,
            "format": "xlsx",
            "content_class": "Empty Document",
            "data_quality_issues": ["File is empty."],
            "source_records": [],
            "extracted_text": "[Empty File]"
        }

    excel_file = pd.ExcelFile(io.BytesIO(file_bytes))
    sheet_names = excel_file.sheet_names
    sheets_data = {}
    source_records = []
    combined_text = [f"Excel File: {filename} (Sheets: {', '.join(sheet_names)})"]
    data_quality_issues = []

    for sheet in sheet_names:
        df = pd.read_excel(excel_file, sheet_name=sheet).fillna("")
        records = df.head(40).to_dict(orient="records")
        cols = [str(c) for c in df.columns]

        missing_count = int(df.isna().sum().sum())
        if missing_count > 0:
            data_quality_issues.append(f"Sheet '{sheet}' has {missing_count} empty cells.")

        num_summary = {}
        for col in df.select_dtypes(include=["number"]).columns:
            num_summary[col] = {
                "mean": round(float(df[col].mean()), 2) if not pd.isna(df[col].mean()) else 0,
                "min": round(float(df[col].min()), 2) if not pd.isna(df[col].min()) else 0,
                "max": round(float(df[col].max()), 2) if not pd.isna(df[col].max()) else 0,
            }

        sheets_data[sheet] = {
            "rows": len(df),
            "columns": cols,
            "metrics": num_summary,
            "sample": records[:20]
        }

        combined_text.append(f"\n[Sheet: {sheet}] Rows: {len(df)}, Columns: {', '.join(cols)}")
        if num_summary:
            combined_text.append(f"Metrics: {json.dumps(num_summary)}")

        for idx, r in enumerate(records):
            rec_id = f"EV-{filename}-{sheet}-row-{idx+1}"
            row_str = " | ".join([f"{k}: {v}" for k, v in r.items() if str(v).strip()])
            combined_text.append(f"  Row {idx+1}: {row_str}")
            source_records.append({
                "evidence_id": rec_id,
                "filename": filename,
                "location": f"Sheet '{sheet}', Row {idx+1}",
                "raw_text": row_str,
                "fields": r,
                "record_type": "Spreadsheet Record"
            })

    full_text = "\n".join(combined_text)
    content_class = classify_file_content(filename, full_text)

    return {
        "filename": filename,
        "format": "xlsx",
        "content_class": content_class,
        "sheets": sheets_data,
        "sheet_names": sheet_names,
        "data_quality_issues": data_quality_issues,
        "source_records": source_records,
        "extracted_text": full_text
    }


def parse_pdf(file_bytes: bytes, filename: str) -> Dict[str, Any]:
    """
    Parses PDF documents using PyMuPDF (fitz) with page-level source registry and OCR fallback.
    """
    if len(file_bytes.strip()) == 0:
        return {"filename": filename, "format": "pdf", "extracted_text": "[Empty File]", "source_records": []}

    if fitz is None:
        return {"filename": filename, "format": "pdf", "extracted_text": "PyMuPDF not available on host.", "source_records": []}

    doc = fitz.open(stream=file_bytes, filetype="pdf")
    pages_text = []
    source_records = []
    scanned_pages_detected = 0

    for page_num in range(len(doc)):
        page = doc[page_num]
        text = page.get_text("text").strip()
        is_scanned = False

        if len(text) < 40:
            pix = page.get_pixmap()
            img_bytes = pix.tobytes("png")
            ocr_result = ocr_image(img_bytes)
            if ocr_result and "[No text detected" not in ocr_result:
                text = f"[OCR Extracted Page]:\n{ocr_result}"
                scanned_pages_detected += 1
                is_scanned = True
            elif not text:
                text = "[Empty or unreadable page]"

        page_loc = f"Page {page_num + 1}"
        pages_text.append(f"--- {page_loc} ---\n{text}")

        # Split page into meaningful sections/paragraphs for precise source citations
        for p_idx, para in enumerate(text.split("\n\n")):
            para_clean = para.strip()
            if para_clean and len(para_clean) > 15:
                source_records.append({
                    "evidence_id": f"EV-{filename}-p{page_num+1}-sec{p_idx+1}",
                    "filename": filename,
                    "location": f"Page {page_num+1}, Section {p_idx+1}" + (" (via OCR)" if is_scanned else ""),
                    "raw_text": para_clean,
                    "record_type": "PDF Text Block"
                })

    full_text = f"PDF Document: {filename} ({len(doc)} pages, Scanned: {scanned_pages_detected})\n" + "\n\n".join(pages_text)
    content_class = classify_file_content(filename, full_text)

    return {
        "filename": filename,
        "format": "pdf",
        "content_class": content_class,
        "page_count": len(doc),
        "scanned_pages_count": scanned_pages_detected,
        "source_records": source_records,
        "extracted_text": full_text
    }


def parse_docx(file_bytes: bytes, filename: str) -> Dict[str, Any]:
    """
    Parses Word documents (.docx) using python-docx, preserving headings, paragraphs, and tables.
    """
    if len(file_bytes.strip()) == 0:
        return {"filename": filename, "format": "docx", "extracted_text": "[Empty File]", "source_records": []}

    if docx is None:
        return {"filename": filename, "format": "docx", "extracted_text": "python-docx not available on host.", "source_records": []}

    doc = docx.Document(io.BytesIO(file_bytes))
    paragraphs_list = []
    source_records = []

    for p_idx, p in enumerate(doc.paragraphs):
        txt = p.text.strip()
        if txt:
            is_heading = p.style and "Heading" in p.style.name
            prefix = "## " if is_heading else ""
            paragraphs_list.append(f"{prefix}{txt}")
            source_records.append({
                "evidence_id": f"EV-{filename}-para-{p_idx+1}",
                "filename": filename,
                "location": f"Paragraph {p_idx+1}" + (f" ({p.style.name})" if is_heading else ""),
                "raw_text": txt,
                "record_type": "Heading" if is_heading else "Paragraph"
            })

    for table_idx, t in enumerate(doc.tables):
        for r_idx, row in enumerate(t.rows):
            cell_texts = [cell.text.strip() for cell in row.cells]
            if any(cell_texts):
                row_str = " | ".join(cell_texts)
                source_records.append({
                    "evidence_id": f"EV-{filename}-table{table_idx+1}-row{r_idx+1}",
                    "filename": filename,
                    "location": f"Table {table_idx+1}, Row {r_idx+1}",
                    "raw_text": row_str,
                    "record_type": "Table Row"
                })

    full_text = f"DOCX Document: {filename}\n\n" + "\n".join(paragraphs_list)
    content_class = classify_file_content(filename, full_text)

    return {
        "filename": filename,
        "format": "docx",
        "content_class": content_class,
        "paragraph_count": len(paragraphs_list),
        "source_records": source_records,
        "extracted_text": full_text
    }


def parse_json(file_bytes: bytes, filename: str) -> Dict[str, Any]:
    """
    Parses JSON files, mapping tickets, logs, and objects into individual source registry records.
    """
    if len(file_bytes.strip()) == 0:
        return {"filename": filename, "format": "json", "extracted_text": "[Empty File]", "source_records": []}

    text = file_bytes.decode("utf-8", errors="replace")
    data_quality_issues = []
    try:
        data = json.loads(text)
    except Exception as e:
        data = {"raw_text": text, "error": str(e)}
        data_quality_issues.append(f"JSON syntax warning: {str(e)}")

    source_records = []
    summary_lines = [f"JSON Document: {filename}"]

    if isinstance(data, list):
        summary_lines.append(f"Structure: List of {len(data)} items")
        for i, item in enumerate(data):
            rec_id = item.get("id") or item.get("ticket_id") or f"EV-{filename}-item-{i+1}"
            item_str = json.dumps(item)
            summary_lines.append(f"- [{rec_id}] {item_str}")
            source_records.append({
                "evidence_id": str(rec_id),
                "filename": filename,
                "location": f"Item #{i+1} (ID: {item.get('id', 'N/A')})",
                "raw_text": item_str,
                "fields": item if isinstance(item, dict) else {},
                "record_type": "JSON Object"
            })
    elif isinstance(data, dict):
        summary_lines.append(f"Structure: Object with keys {list(data.keys())}")
        summary_lines.append(json.dumps(data, indent=2)[:3500])
        source_records.append({
            "evidence_id": f"EV-{filename}-root",
            "filename": filename,
            "location": "Root Object",
            "raw_text": json.dumps(data),
            "fields": data,
            "record_type": "JSON Object"
        })
        if "failed_assertions" in data and isinstance(data["failed_assertions"], list):
            for i, fa in enumerate(data["failed_assertions"]):
                rec_id = fa.get("test_id") or f"EV-{filename}-assertion-{i+1}"
                source_records.append({
                    "evidence_id": str(rec_id),
                    "filename": filename,
                    "location": f"Failed Assertion #{i+1} ({rec_id})",
                    "raw_text": json.dumps(fa),
                    "fields": fa if isinstance(fa, dict) else {},
                    "record_type": "Test Assertion"
                })

    full_text = "\n".join(summary_lines)
    content_class = classify_file_content(filename, full_text)

    return {
        "filename": filename,
        "format": "json",
        "content_class": content_class,
        "data_quality_issues": data_quality_issues,
        "source_records": source_records,
        "extracted_text": full_text,
        "raw_json": data if isinstance(data, (dict, list)) else {}
    }


def parse_txt(file_bytes: bytes, filename: str) -> Dict[str, Any]:
    """
    Parses plain text and markdown documents into structured source records.
    """
    text = file_bytes.decode("utf-8", errors="replace")
    source_records = []
    lines = [l.strip() for l in text.split("\n") if l.strip()]

    for idx, line in enumerate(lines):
        source_records.append({
            "evidence_id": f"EV-{filename}-line-{idx+1}",
            "filename": filename,
            "location": f"Line {idx+1}",
            "raw_text": line,
            "record_type": "Text Line"
        })

    full_text = f"Text File: {filename}\n\n{text}"
    content_class = classify_file_content(filename, full_text)

    return {
        "filename": filename,
        "format": "txt",
        "content_class": content_class,
        "char_count": len(text),
        "source_records": source_records,
        "extracted_text": full_text
    }


def parse_scanned_image(file_bytes: bytes, filename: str) -> Dict[str, Any]:
    """
    Parses scanned image files using OCR tools (pytesseract or RapidOCR).
    """
    ocr_result = ocr_image(file_bytes)
    source_records = []
    lines = [l.strip() for l in ocr_result.split("\n") if l.strip()]

    for idx, line in enumerate(lines):
        source_records.append({
            "evidence_id": f"EV-{filename}-ocr-line-{idx+1}",
            "filename": filename,
            "location": f"Scanned Visual Line {idx+1}",
            "raw_text": line,
            "record_type": "OCR Text Line"
        })

    full_text = f"Scanned Document (OCR): {filename}\n\n{ocr_result}"
    content_class = classify_file_content(filename, full_text)

    return {
        "filename": filename,
        "format": "image_ocr",
        "content_class": content_class,
        "ocr_tool": "pytesseract" if (pytesseract and pytesseract.get_tesseract_version) else "RapidOCR",
        "source_records": source_records,
        "extracted_text": full_text
    }


def parse_uploaded_file(file_bytes: bytes, filename: str) -> Dict[str, Any]:
    """
    Route file to the correct format-specific parser based on extension.
    """
    ext = os.path.splitext(filename)[1].lower()
    
    if ext == ".csv":
        return parse_csv(file_bytes, filename)
    elif ext in [".xlsx", ".xls"]:
        return parse_xlsx(file_bytes, filename)
    elif ext == ".pdf":
        return parse_pdf(file_bytes, filename)
    elif ext in [".docx", ".doc"]:
        return parse_docx(file_bytes, filename)
    elif ext == ".json":
        return parse_json(file_bytes, filename)
    elif ext in [".txt", ".md", ".log"]:
        return parse_txt(file_bytes, filename)
    elif ext in [".png", ".jpg", ".jpeg", ".tiff", ".bmp", ".webp"]:
        return parse_scanned_image(file_bytes, filename)
    else:
        return parse_txt(file_bytes, filename)
