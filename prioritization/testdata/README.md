# Prioritization Engine Test Data Pack

All records in this pack are synthetic and intended for software testing. They are not production incidents, customer reports, or real expert judgments.

## Files
- `backlog_test_60.csv`: 60 synthetic issues using canonical field names. Upload this first.
- `backlog_test_60.json`: Same 60 issues as JSON, wrapped in an `issues` array.
- `expert_reference_labels.csv`: Separate synthetic reference labels (`P0`–`P3`) and rationale. Join on `issue_id` for comparison; these labels are not independently validated human expert judgments.
- `adversarial_edge_cases.csv`: Missing, malformed, out-of-range, overdue, equal-score, duplicate-like, and near-miss examples. Use to probe robustness; expected behavior depends on the application's actual validation policy.
- `schema_variation_test.json`: JSON records using field aliases supported/documented by the current engine. Some alias mappings may not be equivalent in meaning, so inspect extracted values carefully.

## Recommended test sequence
1. Upload `backlog_test_60.csv` and verify that 60 records are extracted (unless the app intentionally filters records).
2. Compare extracted IDs/titles and numeric fields with the source file. The current engine may not preserve `issue_id` as a canonical output field; use title matching if needed.
3. Upload `backlog_test_60.json` separately and compare results to the CSV run.
4. Compare the generated ranking with `expert_reference_labels.csv`, but do not treat these synthetic labels as real-world accuracy evidence.
5. Upload `adversarial_edge_cases.csv` separately and note crashes, silent coercion, incorrect critical/overdue flags, unstable ties, or duplicate false positives.
6. Try `schema_variation_test.json` and verify the extracted values rather than assuming all aliases are semantically safe.

## Important limitations
- Due dates are anchored around October–December 2026; overdue flags depend on the date the app runs.
- The engine's critical detector uses keyword matching. Descriptions containing terms such as "security", "crash", or "data loss" may trigger critical flags, including some false-positive candidates.
- The engine maps some text priorities and effort sizes to numeric values. This pack includes explicit numeric values in the main dataset to reduce ambiguity.
- A successful run on synthetic data demonstrates behavior on these cases only; it does not establish production reliability.
