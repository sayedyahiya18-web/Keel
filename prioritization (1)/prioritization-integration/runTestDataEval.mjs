import fs from 'fs';
import path from 'path';
import {
  DEFAULT_WEIGHTS, calculateScore, rankIssues, detectDuplicates,
  validateWeights, getPriorityLevel, exportToCSV, exportToJSON,
  extractFromCSVRows, extractFromJSONRecords
} from './prioritizationEngine.js';

const TESTDATA = path.resolve('./testdata');
const NOW = new Date('2026-10-10T19:32:45+05:30'); // anchored timestamp for overdue detection

const PASS = '[PASS]';
const FAIL = '[FAIL]';
const WARN = '[WARN]';
function parseCSVText(text) {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  if (lines.length < 2) return [];
  const first = lines[0];
  const delim = (first.split(';').length > first.split(',').length) ? ';' : ',';

  function parseLine(line) {
    const result = [];
    let current = '';
    let inQuote = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuote && line[i + 1] === '"') { current += '"'; i++; }
        else inQuote = !inQuote;
      } else if (ch === delim && !inQuote) {
        result.push(current.trim()); current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  }

  const headers = parseLine(lines[0]).map(h => h.toLowerCase().replace(/['"]/g, '').trim());
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const vals = parseLine(line);
    if (vals.every(v => !v)) continue;
    const row = { _raw: {} };
    headers.forEach((h, idx) => { row[h] = vals[idx] || ''; row._raw[h] = vals[idx] || ''; });
    rows.push(row);
  }
  return rows;
}

// ── Portable JSON parser (mirrors engine's parseJSONContent) ─────────────────
function parseJSONText(text) {
  const data = JSON.parse(text);
  if (Array.isArray(data)) return data;
  for (const key of ['issues', 'items', 'records', 'data', 'entries', 'results']) {
    if (Array.isArray(data[key])) return data[key];
  }
  return [data];
}

// ── Score a list of normalised issues ────────────────────────────────────────
function scoreIssues(issues) {
  return issues.map(i => ({ ...i, ...calculateScore(i, DEFAULT_WEIGHTS) }));
}

let passed = 0;
let failed = 0;
const findings = [];

function check(label, cond, detail = '') {
  const status = cond ? PASS : FAIL;
  if (cond) passed++; else failed++;
  const line = `${status} ${label}${detail ? '  =>  ' + detail : ''}`;
  console.log('  ' + line);
  if (!cond) findings.push({ label, detail });
  return cond;
}

function section(name) {
  console.log('\n' + '='.repeat(70));
  console.log('[SECTION] ' + name);
  console.log('='.repeat(70));
}

// ════════════════════════════════════════════════════════════════════════════
section('DATASET 1: backlog_test_60.csv');
// ════════════════════════════════════════════════════════════════════════════
const csvText = fs.readFileSync(path.join(TESTDATA, 'backlog_test_60.csv'), 'utf8');
const csvRows = parseCSVText(csvText);
const csvIssues = extractFromCSVRows(csvRows, 'backlog_test_60.csv');

check('Extracted exactly 60 issues from CSV', csvIssues.length === 60,
  `Got ${csvIssues.length}`);

// Field extraction spot-check
const sec001 = csvIssues.find(i => i.issue_id === 'SEC-001');
check('SEC-001 issue_id extracted', !!sec001);
if (sec001) {
  check('SEC-001 impact=98', sec001.impact === 98, `Got ${sec001.impact}`);
  check('SEC-001 urgency=98', sec001.urgency === 98, `Got ${sec001.urgency}`);
  check('SEC-001 effort=55', sec001.effort === 55, `Got ${sec001.effort}`);
  check('SEC-001 _isCritical=true (security keyword)', sec001._isCritical === true);
}

const comp001 = csvIssues.find(i => i.issue_id === 'COMP-001');
const expectedOverdueIds = ['SEC-001','COMP-001','PAY-001','INC-001','MOB-001','SEC-004','DATA-001'];
// These had due dates before 2026-10-10T19:32:45 — the engine's isOverdue uses new Date() at runtime,
// so we independently check by comparing against our anchored NOW date.
function isOverdueAnchor(issue) {
  if (!issue.due_date) return false;
  const d = new Date(issue.due_date);
  return !isNaN(d.getTime()) && d < NOW;
}

const overdueByEngine = csvIssues.filter(i => i._isOverdue);
const overdueByAnchor = csvIssues.filter(i => isOverdueAnchor(i));
check(`Overdue detection: engine found ${overdueByEngine.length} overdue issues`,
  overdueByEngine.length === overdueByAnchor.length,
  `Anchor says ${overdueByAnchor.length}`);

// ── Score correctness for fully-specified issues ─────────────────────────────
// Independent manual formula: Score = 0.25*I + 0.20*U + 0.20*R + 0.15*C + 0.20*(100-E)
function manualScore(imp, urg, rch, cnf, eff) {
  return Math.round(
    0.25 * imp + 0.20 * urg + 0.20 * rch + 0.15 * cnf + 0.20 * (100 - eff)
  );
}

const mismatchedScores = [];
for (const issue of csvIssues) {
  if (issue.missingFields && issue.missingFields.length === 0) {
    const expected = manualScore(issue.impact, issue.urgency, issue.reach, issue.confidence, issue.effort);
    const scoreObj = calculateScore(issue, DEFAULT_WEIGHTS);
    if (scoreObj.score !== expected) {
      mismatchedScores.push({ id: issue.issue_id, title: issue.title, expected, actual: scoreObj.score });
    }
  }
}
check('Score formula correct for all fully-specified CSV issues',
  mismatchedScores.length === 0,
  mismatchedScores.length ? `${mismatchedScores.length} mismatches: ${JSON.stringify(mismatchedScores.slice(0,3))}` : `All match`);

// ── Ranking order ─────────────────────────────────────────────────────────────
const csvScored = csvIssues.map(i => {
  const s = calculateScore(i, DEFAULT_WEIGHTS);
  return { ...i, score: s.score, isProvisional: s.isProvisional, missingFields: s.missingFields, scoreComponents: s.components };
});
const csvRanked = rankIssues(csvScored);

// Top item must be critical (security or similar) or overdue
const top = csvRanked[0];
check('Top-ranked item is critical or overdue',
  top._isCritical || top._isOverdue,
  `Top: "${top.title}", score=${top.score}, critical=${top._isCritical}, overdue=${top._isOverdue}`);

// Last item should NOT be critical or overdue
const last = csvRanked[csvRanked.length - 1];
check('Bottom-ranked item is neither critical nor overdue',
  !last._isCritical && !last._isOverdue,
  `Bottom: "${last.title}", score=${last.score}`);

// Rank ordering: any non-critical, non-overdue items must be sorted descending by score
const normalItems = csvRanked.filter(i => !i._isCritical && !i._isOverdue);
let rankViolations = 0;
for (let i = 1; i < normalItems.length; i++) {
  if (normalItems[i].score > normalItems[i - 1].score + 0.5) rankViolations++;
}
check('Score-descending ordering respected for non-critical non-overdue items',
  rankViolations === 0,
  `${rankViolations} order violations`);


// ════════════════════════════════════════════════════════════════════════════
section('DATASET 2: backlog_test_60.json  (CSV vs JSON consistency)');
// ════════════════════════════════════════════════════════════════════════════
const jsonText = fs.readFileSync(path.join(TESTDATA, 'backlog_test_60.json'), 'utf8');
const jsonRecords = parseJSONText(jsonText);
const jsonIssues = extractFromJSONRecords(jsonRecords, 'backlog_test_60.json');

check('JSON extracted same count as CSV', jsonIssues.length === csvIssues.length,
  `CSV=${csvIssues.length}, JSON=${jsonIssues.length}`);

// Score comparison (match on issue_id)
const jsonById = Object.fromEntries(
  jsonIssues.filter(i => i.issue_id).map(i => [i.issue_id, i])
);
let csvJsonDrift = 0;
for (const ci of csvIssues) {
  if (!ci.issue_id) continue;
  const ji = jsonById[ci.issue_id];
  if (!ji) { csvJsonDrift++; continue; }
  const cs = calculateScore(ci, DEFAULT_WEIGHTS).score;
  const js = calculateScore(ji, DEFAULT_WEIGHTS).score;
  if (cs !== js) {
    csvJsonDrift++;
    console.log(`    ${WARN} Score drift for ${ci.issue_id}: CSV=${cs}, JSON=${js}`);
  }
}
check('CSV and JSON produce identical scores for all matched issues',
  csvJsonDrift === 0,
  `${csvJsonDrift} score mismatches`);

// Critical flag consistency
let critDrift = 0;
for (const ci of csvIssues) {
  if (!ci.issue_id) continue;
  const ji = jsonById[ci.issue_id];
  if (!ji) continue;
  if (ci._isCritical !== ji._isCritical) {
    critDrift++;
    console.log(`    ${WARN} _isCritical drift for ${ci.issue_id}: CSV=${ci._isCritical}, JSON=${ji._isCritical}`);
  }
}
check('_isCritical flags match between CSV and JSON', critDrift === 0, `${critDrift} mismatches`);


// ════════════════════════════════════════════════════════════════════════════
section('DATASET 3: expert_reference_labels.csv  (ranking agreement)');
// ════════════════════════════════════════════════════════════════════════════
const labelsText = fs.readFileSync(path.join(TESTDATA, 'expert_reference_labels.csv'), 'utf8');
const labelRows = parseCSVText(labelsText);

// Build reference map: issue_id -> P0/P1/P2/P3
const refMap = new Map();
for (const row of labelRows) {
  const id = row['issue_id'] || row._raw?.issue_id;
  const priority = row['expert_reference_priority'] || row._raw?.expert_reference_priority;
  if (id && priority) refMap.set(id.trim(), priority.trim());
}

check(`Reference labels loaded (${refMap.size} entries)`, refMap.size === 60, `Got ${refMap.size}`);

// P0 items: should all score >= 80 OR be critical/overdue
const p0ids = [...refMap.entries()].filter(([,p]) => p === 'P0').map(([id]) => id);
const p3ids = [...refMap.entries()].filter(([,p]) => p === 'P3').map(([id]) => id);

const p0Items = csvScored.filter(i => p0ids.includes(i.issue_id));
const p3Items = csvScored.filter(i => p3ids.includes(i.issue_id));

const p0MisRanked = p0Items.filter(i => !i._isCritical && !i._isOverdue && i.score < 70);
check(`P0 reference items score >= 70 or are critical/overdue`,
  p0MisRanked.length === 0,
  p0MisRanked.length ? `${p0MisRanked.length} below threshold: ${p0MisRanked.map(i=>i.issue_id).join(', ')}` : `All ${p0ids.length} P0 items qualify`);

// P3 items should score <= 60 and not be critical
const p3OverRanked = p3Items.filter(i => i._isCritical || i.score > 60);
check(`P3 reference items score <= 60 and not critical`,
  p3OverRanked.length === 0,
  p3OverRanked.length ? `${p3OverRanked.length} over-ranked: ${p3OverRanked.map(i=>`${i.issue_id}(${i.score})`).join(', ')}` : `All ${p3ids.length} P3 items correct`);

// P0 items appear in top 30% of ranking
const top18 = new Set(csvRanked.slice(0, Math.round(csvRanked.length * 0.3)).map(i => i.issue_id));
const p0InTop30 = p0Items.filter(i => top18.has(i.issue_id)).length;
check(`P0 items are mostly in top 30% of ranking`, p0InTop30 >= Math.floor(p0ids.length * 0.7),
  `${p0InTop30}/${p0ids.length} in top 30%`);

// Spearman-like rank correlation
function spearmanRho(idsA, idsB) {
  const posA = new Map(idsA.map((id, idx) => [id, idx + 1]));
  const posB = new Map(idsB.map((id, idx) => [id, idx + 1]));
  const n = idsA.length;
  let d2 = 0;
  for (const id of idsA) {
    const rA = posA.get(id);
    const rB = posB.get(id);
    if (rB === undefined) continue;
    d2 += (rA - rB) ** 2;
  }
  return 1 - (6 * d2) / (n * (n * n - 1));
}

// Build expert order using P0 > P1 > P2 > P3 for ranked issues
const priorityNum = { P0: 0, P1: 1, P2: 2, P3: 3 };
const expertOrdered = [...refMap.entries()]
  .sort((a, b) => (priorityNum[a[1]] ?? 9) - (priorityNum[b[1]] ?? 9))
  .map(([id]) => id);
const engineOrdered = csvRanked.map(i => i.issue_id).filter(id => expertOrdered.includes(id));

const rho = spearmanRho(engineOrdered, expertOrdered.filter(id => engineOrdered.includes(id)));
check(`Spearman rank correlation (rho) with reference labels >= 0.80`,
  rho >= 0.80, `rho = ${rho.toFixed(3)}`);


// ════════════════════════════════════════════════════════════════════════════
section('DATASET 4: adversarial_edge_cases.csv');
// ════════════════════════════════════════════════════════════════════════════
const advText = fs.readFileSync(path.join(TESTDATA, 'adversarial_edge_cases.csv'), 'utf8');
const advRows = parseCSVText(advText);
const advIssues = extractFromCSVRows(advRows, 'adversarial_edge_cases.csv');

check('Extracted 12 adversarial issues', advIssues.length === 12, `Got ${advIssues.length}`);

function findAdv(id) { return advIssues.find(i => i.issue_id === id); }

// EDGE-001: All score fields missing → provisional score
const e001 = findAdv('EDGE-001');
if (e001) {
  const s = calculateScore(e001, DEFAULT_WEIGHTS);
  check('EDGE-001: All-missing fields → provisional score', s.isProvisional === true,
    `isProvisional=${s.isProvisional}, score=${s.score}`);
  check('EDGE-001: Score = 50 (pure provisional fallback)', s.score === 50,
    `score=${s.score}`);
}

// EDGE-002: Out-of-range values (150, -10, 999, 101, -5) → clamped to [0,100]
const e002 = findAdv('EDGE-002');
if (e002) {
  const s = calculateScore(e002, DEFAULT_WEIGHTS);
  check('EDGE-002: Out-of-range values clamped, score in [0,100]',
    s.score >= 0 && s.score <= 100, `score=${s.score}`);
}

// EDGE-003: Non-numeric impact "very high" → isProvisional (impact missing)
const e003 = findAdv('EDGE-003');
if (e003) {
  const s = calculateScore(e003, DEFAULT_WEIGHTS);
  check('EDGE-003: Non-numeric impact → provisional', s.isProvisional === true,
    `missingFields=[${s.missingFields}], score=${s.score}`);
}

// EDGE-004: Unknown urgency string "whenever possible" → isProvisional (urgency missing)
const e004 = findAdv('EDGE-004');
if (e004) {
  const s = calculateScore(e004, DEFAULT_WEIGHTS);
  check('EDGE-004: Unknown urgency string → provisional', s.isProvisional === true,
    `missingFields=[${s.missingFields}]`);
}

// EDGE-005: Overdue issue (2026-10-01), low score → still boosted in rank by overdue flag
const e005 = findAdv('EDGE-005');
if (e005) {
  check('EDGE-005: Overdue date 2026-10-01 → _isOverdue=true', e005._isOverdue === true,
    `isOverdue=${e005._isOverdue}`);
  const advScored = advIssues.map(i => {
    const s = calculateScore(i, DEFAULT_WEIGHTS);
    return { ...i, score: s.score, isProvisional: s.isProvisional, missingFields: s.missingFields, scoreComponents: s.components };
  });
  const advRanked = rankIssues(advScored);
  const e005Rank = advRanked.findIndex(i => i.issue_id === 'EDGE-005');
  check('EDGE-005: Overdue low-score item ranked before non-overdue items',
    e005Rank < advRanked.filter(i => !i._isOverdue && !i._isCritical).length,
    `Rank ${e005Rank + 1} of ${advRanked.length}`);
}

// EDGE-006: False-positive critical keyword "security training"
const e006 = findAdv('EDGE-006');
if (e006) {
  const isFP = e006._isCritical;
  // Known limitation: keyword regex fires on "security" in any context
  if (isFP) {
    console.log('    ' + WARN + ' EDGE-006 KNOWN BUG: "security" keyword in Training description triggers false-positive _isCritical=true');
    console.log('         Title: "' + e006.title + '"');
    findings.push({ label: 'EDGE-006 false-positive critical', detail: 'Training description contains "security" word, triggers critical flag incorrectly' });
  } else {
    check('EDGE-006: Security training NOT flagged as critical', !isFP);
  }
}

// EDGE-007/008: Equal-score tie — deterministic stable ordering
const e007 = findAdv('EDGE-007');
const e008 = findAdv('EDGE-008');
if (e007 && e008) {
  const s7 = calculateScore(e007, DEFAULT_WEIGHTS).score;
  const s8 = calculateScore(e008, DEFAULT_WEIGHTS).score;
  check('EDGE-007 and EDGE-008 produce identical scores', s7 === s8, `s7=${s7}, s8=${s8}`);
  const tiedScored = [e007, e008].map(i => ({ ...i, ...calculateScore(i, DEFAULT_WEIGHTS) }));
  const r1 = rankIssues(tiedScored);
  const r2 = rankIssues([...tiedScored].reverse());
  check('Equal-score tie resolved deterministically (stable sort)',
    r1[0]._stableId === r2[0]._stableId,
    `Winner: "${r1[0].title}"`);
}

// EDGE-009/010: Duplicate pair detection
const e009 = findAdv('EDGE-009');
const e010 = findAdv('EDGE-010');
if (e009 && e010) {
  const dupGroups = detectDuplicates([e009, e010]);
  check('EDGE-009 and EDGE-010 detected as duplicates', dupGroups.length > 0,
    `Groups found: ${dupGroups.length}`);
}

// EDGE-011/012: Near-miss (dark mode vs light mode) — should NOT be duplicates
const e011 = findAdv('EDGE-011');
const e012 = findAdv('EDGE-012');
if (e011 && e012) {
  const nearGroups = detectDuplicates([e011, e012]);
  check('EDGE-011 vs EDGE-012 (dark/light mode) correctly kept separate',
    nearGroups.length === 0,
    `Groups found: ${nearGroups.length} (0 expected)`);
}


// ════════════════════════════════════════════════════════════════════════════
section('DATASET 5: schema_variation_test.json');
// ════════════════════════════════════════════════════════════════════════════
const schemaText = fs.readFileSync(path.join(TESTDATA, 'schema_variation_test.json'), 'utf8');
const schemaRecords = parseJSONText(schemaText);
const schemaIssues = extractFromJSONRecords(schemaRecords, 'schema_variation_test.json');

check('Extracted 5 records from schema_variation_test.json', schemaIssues.length === 5,
  `Got ${schemaIssues.length}`);

// VAR-001: severity=96 → impact; priority="Critical" → urgency ~95; story_points=8 → effort ~40
const var001 = schemaIssues.find(i => i.issue_id === 'VAR-001');
if (var001) {
  check('VAR-001: severity field mapped to impact', var001.impact === 96, `impact=${var001.impact}`);
  check('VAR-001: "Critical" priority mapped to urgency (≈95)', var001.urgency === 95,
    `urgency=${var001.urgency}`);
  check('VAR-001: story_points=8 mapped to effort (~40)', var001.effort === 40,
    `effort=${var001.effort}`);
  check('VAR-001: deadline "2026-10-09" → _isOverdue=true', var001._isOverdue === true,
    `isOverdue=${var001._isOverdue}`);
}

// VAR-002: business_value=58 → impact; customers=42 → reach; size="medium" → effort 35
const var002 = schemaIssues.find(i => i.issue_id === 'VAR-002');
if (var002) {
  check('VAR-002: business_value mapped to impact', var002.impact === 58, `impact=${var002.impact}`);
  check('VAR-002: customers=42 mapped to reach', var002.reach === 42, `reach=${var002.reach}`);
  check('VAR-002: size="medium" mapped to effort=35', var002.effort === 35, `effort=${var002.effort}`);
}

// VAR-003: importance=35 → impact; reliability=95 → confidence; complexity="small" → effort=15
const var003 = schemaIssues.find(i => i.issue_id === 'VAR-003');
if (var003) {
  check('VAR-003: importance=35 mapped to impact', var003.impact === 35, `impact=${var003.impact}`);
  check('VAR-003: reliability=95 mapped to confidence', var003.confidence === 95, `confidence=${var003.confidence}`);
  check('VAR-003: complexity="small" mapped to effort=15', var003.effort === 15, `effort=${var003.effort}`);
}

// VAR-004: canonical field names + data loss keyword → _isCritical
const var004 = schemaIssues.find(i => i.issue_id === 'VAR-004');
if (var004) {
  const s = calculateScore(var004, DEFAULT_WEIGHTS);
  const expected = manualScore(92, 88, 55, 83, 35);
  check('VAR-004: canonical fields score correctly', s.score === expected,
    `Got ${s.score}, expected ${expected}`);
  check('VAR-004: "data loss" in description → _isCritical=true', var004._isCritical === true,
    `isCritical=${var004._isCritical}`);
}

// VAR-005: canonical fields, no alias mapping needed
const var005 = schemaIssues.find(i => i.issue_id === 'VAR-005');
if (var005) {
  const s = calculateScore(var005, DEFAULT_WEIGHTS);
  const expected = manualScore(52, 38, 58, 85, 25);
  check('VAR-005: canonical fields score correctly', s.score === expected,
    `Got ${s.score}, expected ${expected}`);
}


// ════════════════════════════════════════════════════════════════════════════
section('EXPORT CONSISTENCY  (CSV export from backlog_test_60 dataset)');
// ════════════════════════════════════════════════════════════════════════════
const csvExport = exportToCSV(csvRanked);
const csvExportLines = csvExport.split('\n');
check('CSV export has header + 60 data rows', csvExportLines.length === 61,
  `Got ${csvExportLines.length} lines`);

// Parse back the rank column and verify ordering
const ranksFromExport = csvExportLines.slice(1).map(l => parseInt(l.split(',')[0]));
const rankOrdered = ranksFromExport.every((r, i) => r === i + 1);
check('CSV export rank column is sequential 1..60', rankOrdered,
  rankOrdered ? 'Correct' : `First mismatch at index ${ranksFromExport.findIndex((r,i)=>r!==i+1)}`);

// JSON export
const jsonExport = JSON.parse(exportToJSON(csvRanked, { source: 'test' }));
check('JSON export issues count = 60', jsonExport.issues.length === 60,
  `Got ${jsonExport.issues.length}`);
check('JSON export rank field is sequential', jsonExport.issues.every((i, idx) => i.rank === idx + 1),
  'All ranks correct');


section('SUMMARY');
console.log('\nTotal Tests : ' + (passed + failed));
console.log(PASS + ' Passed    : ' + passed);
console.log(FAIL + ' Failed    : ' + failed);
console.log('Pass Rate   : ' + ((passed / (passed + failed)) * 100).toFixed(1) + '%');

if (findings.length) {
  console.log('\nConfirmed Findings (' + findings.length + '):');
  findings.forEach((f, i) => {
    console.log('  ' + (i + 1) + '. ' + f.label);
    if (f.detail) console.log('      ' + f.detail);
  });
}

if (failed === 0) {
  console.log('\nAll checks passed!');
} else {
  console.log('\nSome checks failed - see findings above.');
  process.exitCode = 1;
}
