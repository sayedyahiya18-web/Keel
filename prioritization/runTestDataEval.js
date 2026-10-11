import fs from 'fs';
import path from 'path';
import {
  parseFile, calculateScore, rankIssues, detectDuplicates,
  exportToCSV, exportToJSON, DEFAULT_WEIGHTS
} from './prioritizationEngine.js';

const TESTDATA_DIR = path.resolve('./testdata');

async function evaluateTestDataPack() {
  console.log('🧪 Starting Evaluation of testdata/ Pack...\n');

  // 1. Evaluate backlog_test_60.csv
  const csvPath = path.join(TESTDATA_DIR, 'backlog_test_60.csv');
  const csvContent = fs.readFileSync(csvPath, 'utf8');
  const csvParsed = parseFile(csvContent, 'backlog_test_60.csv');
  console.log(`[backlog_test_60.csv] Extracted ${csvParsed.issues.length} issues (Warnings: ${csvParsed.warnings.length})`);

  // 2. Evaluate backlog_test_60.json
  const jsonPath = path.join(TESTDATA_DIR, 'backlog_test_60.json');
  const jsonContent = fs.readFileSync(jsonPath, 'utf8');
  const jsonParsed = parseFile(jsonContent, 'backlog_test_60.json');
  console.log(`[backlog_test_60.json] Extracted ${jsonParsed.issues.length} issues (Warnings: ${jsonParsed.warnings.length})`);

  // Compare CSV vs JSON issues
  let diffCount = 0;
  for (let i = 0; i < csvParsed.issues.length; i++) {
    const c = csvParsed.issues[i];
    const j = jsonParsed.issues[i];
    if (!j) {
      console.log(`Mismatch at index ${i}: CSV has issue, JSON missing`);
      diffCount++;
      continue;
    }
    const cScore = calculateScore(c, DEFAULT_WEIGHTS).score;
    const jScore = calculateScore(j, DEFAULT_WEIGHTS).score;
    if (cScore !== jScore || c.issue_id !== j.issue_id) {
      console.log(`Score/ID Mismatch at ${c.issue_id}: CSV Score=${cScore}, JSON Score=${jScore}, JSON ID=${j.issue_id}`);
      diffCount++;
    }
  }
  console.log(`CSV vs JSON Comparison: ${diffCount === 0 ? 'MATCH EXACTLY' : `${diffCount} DISCREPANCIES FOUND`}\n`);

  // 3. Compare CSV dataset against expert_reference_labels.csv
  const labelsPath = path.join(TESTDATA_DIR, 'expert_reference_labels.csv');
  const labelsContent = fs.readFileSync(labelsPath, 'utf8');
  const labelsParsed = parseFile(labelsContent, 'expert_reference_labels.csv');
  
  const refMap = new Map();
  labelsParsed.issues.forEach(i => {
    // Labels CSV has issue_id in the first column or title
    const id = i.issue_id || i.title;
    refMap.set(id, i.expert_reference_priority || i._raw?.expert_reference_priority);
  });

  const rankedCsv = rankIssues(csvParsed.issues.map(i => ({ ...i, score: calculateScore(i, DEFAULT_WEIGHTS).score })));

  console.log('--- Checking Reference Priority Agreement ---');
  let p0CriticalCount = 0;
  let p0NonCriticalCount = 0;
  rankedCsv.forEach(item => {
    const refPriority = refMap.get(item.issue_id);
    if (refPriority === 'P0') {
      if (item._isCritical || item.score >= 80) p0CriticalCount++;
      else p0NonCriticalCount++;
    }
  });
  console.log(`P0 Reference Items: ${p0CriticalCount} ranked as Critical/High, ${p0NonCriticalCount} ranked lower\n`);

  // 4. Evaluate adversarial_edge_cases.csv
  const advPath = path.join(TESTDATA_DIR, 'adversarial_edge_cases.csv');
  const advContent = fs.readFileSync(advPath, 'utf8');
  const advParsed = parseFile(advContent, 'adversarial_edge_cases.csv');
  console.log(`[adversarial_edge_cases.csv] Extracted ${advParsed.issues.length} issues`);

  advParsed.issues.forEach(issue => {
    const scoreObj = calculateScore(issue, DEFAULT_WEIGHTS);
    console.log(`  - ${issue.issue_id || issue.title}: Score=${scoreObj.score}, Provisional=${scoreObj.isProvisional}, Critical=${issue._isCritical || false}, Overdue=${issue._isOverdue || false}`);
  });

  // 5. Evaluate schema_variation_test.json
  const schemaPath = path.join(TESTDATA_DIR, 'schema_variation_test.json');
  const schemaContent = fs.readFileSync(schemaPath, 'utf8');
  const schemaParsed = parseFile(schemaContent, 'schema_variation_test.json');
  console.log(`\n[schema_variation_test.json] Extracted ${schemaParsed.issues.length} issues`);
  schemaParsed.issues.forEach(issue => {
    const scoreObj = calculateScore(issue, DEFAULT_WEIGHTS);
    console.log(`  - ID=${issue.issue_id}, Title="${issue.title}": Impact=${issue.impact}, Urgency=${issue.urgency}, Score=${scoreObj.score}`);
  });
}

evaluateTestDataPack().catch(console.error);
