/**
 * KEEL Prioritization Engine — Test Suite
 * Run with: node src/prioritizationEngine.test.js
 * (Uses only Node.js built-ins — no external test runner required)
 */

// ─── Minimal test runner ──────────────────────────────────────────────────────

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✅ ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ❌ ${name}`);
    console.error(`     ${err.message}`);
    failed++;
  }
}

function assert(condition, msg) {
  if (!condition) throw new Error(msg || 'Assertion failed');
}

function assertEqual(a, b, msg) {
  if (a !== b) throw new Error(msg || `Expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
}

function assertApprox(a, b, tol = 1, msg) {
  if (Math.abs(a - b) > tol) throw new Error(msg || `Expected ~${b}, got ${a}`);
}

// ─── Import engine functions ──────────────────────────────────────────────────

// In Node.js we need dynamic import for ESM modules
async function runTests() {
  const engine = await import('./prioritizationEngine.js');
  const {
    DEFAULT_WEIGHTS, validateWeights, calculateScore, rankIssues,
    detectDuplicates, validateFile, extractFromCSVRows, extractFromJSONRecords,
    extractFromText, explainScore, generateRecommendations,
    exportToCSV, exportToJSON, getPriorityLevel
  } = engine;

  // ─── GROUP 1: Weight Validation ─────────────────────────────────────────────
  console.log('\n📐 Weight Validation');

  test('Valid equal weights sum to 1.0', () => {
    const { weights, error } = validateWeights({ impact:0.25, urgency:0.20, reach:0.20, confidence:0.15, effort:0.20 });
    assert(!error, error);
    assert(weights !== null);
  });

  test('Weights auto-normalise when not summing to 1', () => {
    const { weights, normalised, error } = validateWeights({ impact:1, urgency:1, reach:1, confidence:1, effort:1 });
    assert(!error);
    assert(normalised, 'Should report normalisation');
    const sum = Object.values(weights).reduce((s, v) => s + v, 0);
    assertApprox(sum, 1.0, 0.001, 'Normalised weights should sum to 1');
  });

  test('Zero total weight returns error', () => {
    const { error } = validateWeights({ impact:0, urgency:0, reach:0, confidence:0, effort:0 });
    assert(error, 'Should return error for all-zero weights');
  });

  test('Negative weight returns error', () => {
    const { error } = validateWeights({ impact:-1, urgency:0.25, reach:0.25, confidence:0.25, effort:0.25 });
    assert(error, 'Should reject negative weight');
  });

  // ─── GROUP 2: Scoring Engine ─────────────────────────────────────────────────
  console.log('\n🎯 Scoring Engine');

  test('Full data score matches formula', () => {
    const issue = { impact:80, urgency:70, reach:60, confidence:90, effort:30, _isCritical:false, _isOverdue:false };
    const { score, isProvisional } = calculateScore(issue, DEFAULT_WEIGHTS);
    // Score = 0.25*80 + 0.20*70 + 0.20*60 + 0.15*90 + 0.20*(100-30)
    //       = 20 + 14 + 12 + 13.5 + 14 = 73.5 → 74
    assertApprox(score, 74, 2, `Expected ~74, got ${score}`);
    assert(!isProvisional, 'No missing fields → not provisional');
  });

  test('Missing field triggers provisional score', () => {
    const issue = { impact:80, urgency:null, reach:60, confidence:null, effort:30 };
    const { score, isProvisional, missingFields } = calculateScore(issue, DEFAULT_WEIGHTS);
    assert(isProvisional, 'Missing fields → provisional');
    assert(missingFields.includes('urgency'));
    assert(missingFields.includes('confidence'));
  });

  test('Score clamps to 0–100', () => {
    const issue = { impact:100, urgency:100, reach:100, confidence:100, effort:0 };
    const { score } = calculateScore(issue, DEFAULT_WEIGHTS);
    assert(score >= 0 && score <= 100, `Score ${score} out of range`);
  });

  test('High effort reduces score', () => {
    const low  = { impact:80, urgency:80, reach:80, confidence:80, effort:10 };
    const high = { impact:80, urgency:80, reach:80, confidence:80, effort:90 };
    const scoreLow  = calculateScore(low,  DEFAULT_WEIGHTS).score;
    const scoreHigh = calculateScore(high, DEFAULT_WEIGHTS).score;
    assert(scoreLow > scoreHigh, 'High effort should reduce score');
    assert(scoreHigh < scoreLow, `High effort (${scoreHigh}) should be less than low effort (${scoreLow})`);
  });

  test('Unknown string fields treated as missing', () => {
    const issue = { impact:'unknown', urgency:'unknown', reach:'unknown', confidence:'unknown', effort:'unknown' };
    const { missingFields } = calculateScore(issue, DEFAULT_WEIGHTS);
    assert(missingFields.length === 5, `Expected 5 missing, got ${missingFields.length}`);
  });

  test('Custom weights respected in score', () => {
    const weights = { impact:1.0, urgency:0, reach:0, confidence:0, effort:0 };
    const { weights: w } = validateWeights(weights);
    const issue = { impact:80, urgency:50, reach:50, confidence:50, effort:50 };
    const { score } = calculateScore(issue, w);
    assertEqual(score, 80, `Expected 80 with all-impact weights, got ${score}`);
  });

  // ─── GROUP 3: Ranking Rules ──────────────────────────────────────────────────
  console.log('\n📊 Ranking Rules');

  test('Critical issues sort first regardless of score', () => {
    const issues = [
      { _stableId:'a', _isCritical:false, _isOverdue:false, score:95, confidence:90 },
      { _stableId:'b', _isCritical:true,  _isOverdue:false, score:30, confidence:40 }
    ];
    const ranked = rankIssues(issues);
    assertEqual(ranked[0]._stableId, 'b', 'Critical issue should rank first');
  });

  test('Overdue issues sort above non-overdue of equal score', () => {
    const issues = [
      { _stableId:'a', _isCritical:false, _isOverdue:false, score:70, confidence:50 },
      { _stableId:'b', _isCritical:false, _isOverdue:true,  score:70, confidence:50 }
    ];
    const ranked = rankIssues(issues);
    assertEqual(ranked[0]._stableId, 'b', 'Overdue should rank first among equals');
  });

  test('Score sorts descending when no critical/overdue', () => {
    const issues = [
      { _stableId:'low',  _isCritical:false, _isOverdue:false, score:30, confidence:50 },
      { _stableId:'high', _isCritical:false, _isOverdue:false, score:80, confidence:50 }
    ];
    const ranked = rankIssues(issues);
    assertEqual(ranked[0]._stableId, 'high', 'Higher score should rank first');
  });

  test('Stable deterministic tie-breaker', () => {
    const issues = [
      { _stableId:'zzz', _isCritical:false, _isOverdue:false, score:50, confidence:50 },
      { _stableId:'aaa', _isCritical:false, _isOverdue:false, score:50, confidence:50 }
    ];
    const r1 = rankIssues(issues);
    const r2 = rankIssues([...issues].reverse());
    assertEqual(r1[0]._stableId, r2[0]._stableId, 'Tie-breaker must be stable');
  });

  test('Re-ranking after weight change changes order', () => {
    const baseIssue1 = { impact:20, urgency:90, reach:50, confidence:50, effort:30, _isCritical:false, _isOverdue:false };
    const baseIssue2 = { impact:90, urgency:20, reach:50, confidence:50, effort:30, _isCritical:false, _isOverdue:false };

    const wUrgency = { impact:0.05, urgency:0.80, reach:0.05, confidence:0.05, effort:0.05 };
    const wImpact  = { impact:0.80, urgency:0.05, reach:0.05, confidence:0.05, effort:0.05 };

    const s1u = calculateScore({ ...baseIssue1, _stableId:'1' }, wUrgency).score;
    const s2u = calculateScore({ ...baseIssue2, _stableId:'2' }, wUrgency).score;
    const s1i = calculateScore({ ...baseIssue1, _stableId:'1' }, wImpact).score;
    const s2i = calculateScore({ ...baseIssue2, _stableId:'2' }, wImpact).score;

    assert(s1u > s2u, `Urgency-weighted: issue1 (${s1u}) should beat issue2 (${s2u})`);
    assert(s2i > s1i, `Impact-weighted: issue2 (${s2i}) should beat issue1 (${s1i})`);
  });

  // ─── GROUP 4: CSV/JSON Extraction ────────────────────────────────────────────
  console.log('\n📄 Data Extraction');

  const sampleCSVRows = [
    { title:'Login crash', description:'App crashes on login', category:'Bug', impact:'80', urgency:'90', reach:'70', confidence:'85', effort:'25', status:'Open' },
    { title:'Dark mode', description:'Add dark theme', category:'Feature', impact:'', urgency:'30', reach:'50', confidence:'60', effort:'50', status:'Backlog' },
    { title:'', description:'', category:'', impact:'', urgency:'', reach:'', confidence:'', effort:'', status:'' } // empty row - should be skipped
  ];

  test('CSV row with all fields extracts correctly', () => {
    const issues = extractFromCSVRows(sampleCSVRows, 'test.csv');
    assert(issues.length >= 2, `Expected 2+ issues, got ${issues.length}`);
    const first = issues[0];
    assertEqual(first.title, 'Login crash');
    assertEqual(first.impact, 80);
    assertEqual(first.effort, 25);
  });

  test('CSV row with missing fields marks provisional', () => {
    const issues = extractFromCSVRows(sampleCSVRows, 'test.csv');
    const darkMode = issues.find(i => i.title === 'Dark mode');
    assert(darkMode, 'Dark mode issue should exist');
    assert(darkMode.missingFields.includes('impact'), 'Impact should be missing');
  });

  test('Completely empty CSV rows are skipped', () => {
    const issues = extractFromCSVRows(sampleCSVRows, 'test.csv');
    assert(!issues.some(i => i.title === ''), 'Empty title rows should be skipped');
  });

  const sampleJSONRecords = [
    { title:'API timeout', description:'Gateway times out after 5s', impact:70, urgency:80, confidence:75, effort:40 },
    { name:'Feature add', body:'New search filters', priority:'High' }
  ];

  test('JSON records with direct fields extract correctly', () => {
    const issues = extractFromJSONRecords(sampleJSONRecords, 'test.json');
    assert(issues.length >= 1);
    const first = issues[0];
    assertEqual(first.title, 'API timeout');
  });

  test('JSON records with alias fields (name/body/priority) extract via aliases', () => {
    const issues = extractFromJSONRecords([{ name:'My Issue', body:'Details here', priority:'High' }], 'test.json');
    assert(issues.length === 1);
    assertEqual(issues[0].title, 'My Issue');
    // Priority 'High' → urgency should be mapped
    assert(issues[0].urgency !== null, 'Priority should map to urgency');
  });

  // ─── GROUP 5: Log Extraction ─────────────────────────────────────────────────
  console.log('\n🪵 Log Extraction');

  const sampleLog = `
2026-10-10T02:14:33 [CRITICAL] Database connection pool exhausted
2026-10-10T02:14:34 [CRITICAL] Database connection pool exhausted
2026-10-10T02:15:01 [ERROR] OAuth token refresh failed silently
2026-10-10T02:15:10 [WARN] Slow query detected on orders table
2026-10-10T02:20:01 [FATAL] Worker process crashed
`.trim();

  test('Log extraction groups repeated CRITICAL lines', () => {
    const issues = extractFromText(sampleLog, 'app.log', 'log');
    const critical = issues.filter(i => i.category === 'Log / Error');
    assert(critical.length > 0, 'Should extract log incidents');
    // The two CRITICAL lines should be grouped
    const critLine = critical.find(i => i.title.includes('CRITICAL'));
    assert(critLine, 'Should find CRITICAL incident');
    assert(critLine._isCritical, 'Critical incident should be marked');
  });

  test('FATAL log line sets isCritical', () => {
    const issues = extractFromText(sampleLog, 'app.log', 'log');
    const fatal = issues.find(i => i.title.includes('FATAL'));
    assert(fatal, 'FATAL issue should be extracted');
    assert(fatal._isCritical, 'FATAL should be critical');
  });

  // ─── GROUP 6: Duplicate Detection ────────────────────────────────────────────
  console.log('\n🔍 Duplicate Detection');

  test('Identical titles detected as duplicates', () => {
    const issues = [
      { _stableId:'a', title:'Login page crash on mobile', description:'' },
      { _stableId:'b', title:'Login page crash on mobile', description:'' },
      { _stableId:'c', title:'Totally different issue',    description:'' }
    ];
    const groups = detectDuplicates(issues);
    assert(groups.length >= 1, 'Should detect duplicate group');
    const g = groups.find(g => g.includes('a') && g.includes('b'));
    assert(g, 'Group should contain both duplicates');
  });

  test('Highly similar titles detected as duplicates', () => {
    const issues = [
      { _stableId:'a', title:'Checkout breaks on iOS 17 devices', description:'' },
      { _stableId:'b', title:'Checkout breaks iOS 17',            description:'' },
      { _stableId:'c', title:'Dashboard loading performance',     description:'' }
    ];
    const groups = detectDuplicates(issues);
    assert(groups.some(g => g.includes('a') && g.includes('b')), 'Similar titles should be grouped');
  });

  test('Distinct titles not grouped as duplicates', () => {
    const issues = [
      { _stableId:'a', title:'Authentication service timeout', description:'' },
      { _stableId:'b', title:'PDF export missing data',        description:'' },
      { _stableId:'c', title:'Search ranking algorithm bug',   description:'' }
    ];
    const groups = detectDuplicates(issues);
    assertEqual(groups.length, 0, 'No duplicates should be detected for distinct titles');
  });

  // ─── GROUP 7: File Validation ────────────────────────────────────────────────
  console.log('\n📎 File Validation');

  test('Valid CSV file passes validation', () => {
    const file = { name:'backlog.csv', size:1024 };
    const errors = validateFile(file);
    assertEqual(errors.length, 0, `Unexpected errors: ${errors.join(', ')}`);
  });

  test('Unsupported extension returns error', () => {
    const file = { name:'data.exe', size:1024 };
    const errors = validateFile(file);
    assert(errors.length > 0, 'Should reject .exe files');
  });

  test('File exceeding 10 MB limit returns error', () => {
    const file = { name:'big.csv', size: 11 * 1024 * 1024 };
    const errors = validateFile(file);
    assert(errors.some(e => e.includes('10 MB')), 'Should reject oversized files');
  });

  test('Empty file returns error', () => {
    const file = { name:'empty.json', size: 0 };
    const errors = validateFile(file);
    assert(errors.some(e => e.toLowerCase().includes('empty')), 'Should reject empty files');
  });

  test('Null file returns error', () => {
    const errors = validateFile(null);
    assert(errors.length > 0, 'Should handle null file');
  });

  // ─── GROUP 8: Score Explanation ─────────────────────────────────────────────
  console.log('\n💡 Score Explanation');

  test('Explanation includes score', () => {
    const issue = {
      score: 72, isProvisional: false, missingFields: [],
      _isCritical: false, _isOverdue: false, _originalPriority: 'High',
      scoreComponents: {
        impact:     { value:80, effective:80, weight:0.25 },
        urgency:    { value:70, effective:70, weight:0.20 },
        reach:      { value:60, effective:60, weight:0.20 },
        confidence: { value:90, effective:90, weight:0.15 },
        effort:     { value:30, effective:30, weight:0.20 }
      }
    };
    const text = explainScore(issue);
    assert(text.includes('72'), 'Explanation should mention score');
    assert(text.includes('High'), 'Original priority should be mentioned');
  });

  test('Provisional explanation mentions missing fields', () => {
    const issue = {
      score: 55, isProvisional: true, missingFields: ['reach', 'effort'],
      _isCritical: false, _isOverdue: false, _originalPriority: null,
      scoreComponents: {
        impact:     { value:70, effective:70, weight:0.25 },
        urgency:    { value:60, effective:60, weight:0.20 },
        reach:      { value:null, effective:50, weight:0.20 },
        confidence: { value:80, effective:80, weight:0.15 },
        effort:     { value:null, effective:50, weight:0.20 }
      }
    };
    const text = explainScore(issue);
    assert(text.includes('reach'), 'Should mention missing field');
    assert(text.includes('provisional') || text.includes('estimated'), 'Should indicate provisional');
  });

  test('Critical flag mentioned in explanation', () => {
    const issue = {
      score: 30, isProvisional: false, missingFields: [], _isCritical: true,
      _isOverdue: false, _originalPriority: null, scoreComponents: {}
    };
    const text = explainScore(issue);
    assert(text.toLowerCase().includes('critical'), 'Critical status should be mentioned');
  });

  // ─── GROUP 9: Export ─────────────────────────────────────────────────────────
  console.log('\n📦 Export');

  const sampleRankedIssues = [
    {
      _stableId:'t1', _sourceFile:'test.csv', _sourceRow:2, _isCritical:false,
      _isOverdue:false, _originalPriority:'High', title:'Test Issue 1',
      description:'Desc', category:'Bug', status:'Open', score:78,
      impact:80, urgency:70, reach:60, confidence:90, effort:30,
      due_date:null, isProvisional:false, missingFields:[], evidence:'test.csv, row 2'
    }
  ];

  test('CSV export contains header and data row', () => {
    const csv = exportToCSV(sampleRankedIssues);
    const lines = csv.split('\n');
    assert(lines.length >= 2, 'CSV should have at least 2 lines');
    assert(lines[0].includes('Rank'), 'First line should be header');
    assert(lines[1].includes('Test Issue 1'), 'Second line should contain issue title');
  });

  test('JSON export is valid JSON with issues array', () => {
    const json = exportToJSON(sampleRankedIssues, { filesAnalysed: 1 });
    const parsed = JSON.parse(json);
    assert(Array.isArray(parsed.issues), 'JSON should have issues array');
    assertEqual(parsed.issues.length, 1);
    assertEqual(parsed.issues[0].title, 'Test Issue 1');
    assertEqual(parsed.issues[0].rank, 1);
  });

  test('CSV handles commas and quotes in titles', () => {
    const issues = [{
      ...sampleRankedIssues[0],
      title: 'Issue with "quotes" and, commas',
      _stableId:'t2'
    }];
    const csv = exportToCSV(issues);
    assert(csv.includes('"Issue with'), 'Quoted fields should be wrapped');
    const parsed = csv.split('\n')[1];
    assert(parsed, 'Data row should exist');
  });

  // ─── GROUP 10: Priority Levels ───────────────────────────────────────────────
  console.log('\n🏷️  Priority Levels');

  test('Score 85 → Critical', () => {
    assertEqual(getPriorityLevel(85).label, 'Critical');
  });
  test('Score 65 → High', () => {
    assertEqual(getPriorityLevel(65).label, 'High');
  });
  test('Score 45 → Medium', () => {
    assertEqual(getPriorityLevel(45).label, 'Medium');
  });
  test('Score 20 → Low', () => {
    assertEqual(getPriorityLevel(20).label, 'Low');
  });
  test('Score 80 boundary → Critical', () => {
    assertEqual(getPriorityLevel(80).label, 'Critical');
  });

  // ─── GROUP 11: Statistical Reliability & Ground Truth Validation ────────────
  console.log('\n🛡️  Statistical Reliability & Audit Suite');
  const reliability = await import('./prioritizationReliability.js');
  const report = reliability.runReliabilityTestSuite();

  test('Reliability Audit Suite passes >= 90% threshold', () => {
    assert(parseFloat(report.summary.passRate) >= 90, `Pass rate was ${report.summary.passRate}%`);
  });

  test('Spearman Rho correlation with expert ground truth >= 0.85', () => {
    assert(parseFloat(report.summary.spearmanRho) >= 0.85, `Spearman Rho was ${report.summary.spearmanRho}`);
  });

  test('Kendall Tau-b tie-corrected correlation >= 0.80', () => {
    assert(parseFloat(report.summary.kendallTau) >= 0.80, `Kendall Tau was ${report.summary.kendallTau}`);
  });

  test('Holdout generalization dataset correlation >= 0.80', () => {
    assert(parseFloat(report.summary.holdoutRho) >= 0.80, `Holdout Rho was ${report.summary.holdoutRho}`);
  });

  test('Duplicate detection F1 score >= 0.90', () => {
    assert(parseFloat(report.summary.duplicateF1) >= 0.90, `Duplicate F1 was ${report.summary.duplicateF1}`);
  });

  test('Kendall Tau-b handles identical arrays gracefully (Tau = 1.0)', () => {
    const tau = reliability.calculateKendallTau(['A', 'B', 'C'], ['A', 'B', 'C']);
    assertEqual(tau, 1.0);
  });

  test('Kendall Tau-b handles inverted arrays gracefully (Tau = -1.0)', () => {
    const tau = reliability.calculateKendallTau(['A', 'B', 'C'], ['C', 'B', 'A']);
    assertEqual(tau, -1.0);
  });

  // ─── SUMMARY ─────────────────────────────────────────────────────────────────
  console.log(`\n${'─'.repeat(50)}`);
  console.log(`Tests: ${passed + failed} | ✅ Passed: ${passed} | ❌ Failed: ${failed}`);
  if (failed > 0) {
    console.log('\n⚠️  Some tests failed. Review output above.');
    process.exit(1);
  } else {
    console.log('\n🎉 All tests passed!');
  }
}

runTests().catch(err => {
  console.error('Test runner error:', err);
  process.exit(1);
});
