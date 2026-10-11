import urllib.request
import glob
import os
import json

def test_upload(folder_name):
    boundary = "----WebKitFormBoundaryTest"
    body = bytearray()
    file_paths = glob.glob(f"{folder_name}/*")
    print(f"\n--- Testing upload for {folder_name} ({len(file_paths)} files) ---")
    for fpath in file_paths:
        fname = os.path.basename(fpath)
        content = open(fpath, "rb").read()
        body.extend(f'--{boundary}\r\nContent-Disposition: form-data; name="files"; filename="{fname}"\r\nContent-Type: application/octet-stream\r\n\r\n'.encode())
        body.extend(content)
        body.extend(b"\r\n")
    body.extend(f"--{boundary}--\r\n".encode())

    port = os.environ.get("PORT", "5000")
    req = urllib.request.Request(f"http://127.0.0.1:{port}/api/qc/upload", data=bytes(body), method="POST")
    req.add_header("Content-Type", f"multipart/form-data; boundary={boundary}")
    try:
        with urllib.request.urlopen(req) as resp:
            data = json.loads(resp.read().decode())
            print("Status:", data.get("status"))
            print("Files loaded:", data.get("files_loaded_names"))
            print("Score:", data.get("metrics", {}).get("overall_score"))
            print("Open issues:", data.get("metrics", {}).get("open_issues"))
            print("Top issues count:", len(data.get("top_issues", [])))
            for iss in data.get("top_issues", [])[:4]:
                print(f"  * [{iss.get('severity')}] {iss.get('title')} (Source: {iss.get('source')})")
            print("User reported count:", len(data.get("user_reported_issues", [])))
            for u in data.get("user_reported_issues", [])[:3]:
                print(f"  * Feedback/Ticket: {u.get('id')} - {u.get('comment') or u.get('reported_issue')[:40]} (Source: {u.get('source') or u.get('source_file')})")
            print("Endpoints recorded:", len(data.get("performance_metrics", {}).get("endpoints", [])))
            print("Pipeline stages:", len(data.get("pipeline_health", [])))
    except Exception as e:
        print("Upload failed:", e)

if __name__ == "__main__":
    test_upload("sample_qc_files")
    test_upload("sample_data")
    test_upload("school_management_data")
