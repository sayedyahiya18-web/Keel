import urllib.request
import glob
import os
import json

boundary = "----WebKitFormBoundary7MA4YWxkTrZu0gW"
body = bytearray()
for fpath in glob.glob("sample_qc_files/*"):
    fname = os.path.basename(fpath)
    content = open(fpath, "rb").read()
    body.extend(f'--{boundary}\r\nContent-Disposition: form-data; name="files"; filename="{fname}"\r\nContent-Type: application/octet-stream\r\n\r\n'.encode())
    body.extend(content)
    body.extend(b"\r\n")
body.extend(f"--{boundary}--\r\n".encode())

port = os.environ.get("PORT", "5000")
req = urllib.request.Request(f"http://127.0.0.1:{port}/api/qc/upload", data=bytes(body), method="POST")
req.add_header("Content-Type", f"multipart/form-data; boundary={boundary}")
with urllib.request.urlopen(req) as resp:
    data = json.loads(resp.read().decode())
    print("UPLOAD TEST SUCCESS!")
    print("Uploaded count:", len(data["uploaded_files"]))
    print("Files loaded:", data["files_loaded_names"])
    print("Score:", data["metrics"]["overall_score"])
    print("Pass rate:", data["metrics"]["test_pass_rate"])
    print("Top issues:", len(data["top_issues"]))
    print("Top issue 1:", data["top_issues"][0]["title"], "from", data["top_issues"][0]["source"])
