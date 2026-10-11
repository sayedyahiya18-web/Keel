import os
import glob
from parsers import parse_uploaded_file

# Test loading school_management_data files
data_dir = os.path.join(os.path.dirname(__file__), "school_management_data")
csv_files = glob.glob(os.path.join(data_dir, "*.csv"))
print(f"Found {len(csv_files)} csv files in school_management_data")

parsed_list = []
for fpath in csv_files:
    fname = os.path.basename(fpath)
    with open(fpath, "rb") as f:
        parsed = parse_uploaded_file(f.read(), fname)
        parsed_list.append(parsed)

print(f"Successfully parsed {len(parsed_list)} files.")
for p in parsed_list:
    print(f"- {p['filename']}: {len(p.get('source_records', []))} records, class: {p.get('content_class')}")
