/**
 * KEEL Prioritization Engine
 * ─────────────────────────────────────────────────────────────────────────────
 * Deterministic, tested-independently scoring service.
 * No Jira, Linear, PostHog, GitHub, or any external integration.
 * Input: uploaded files (CSV, JSON, XLSX subset, MD, TXT, LOG, PDF stub)
 * Output: ranked backlog with scores and explanations.
 */

// ── CONSTANTS ─────────────────────────────────────────────────────────────────

export const DEFAULT_WEIGHTS = {
  impact:     0.25,
  urgency:    0.20,
  reach:      0.20,
  confidence: 0.15,
  effort:     0.20   // higher effort → lower score via (100 − effort)
};

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const SUPPORTED_EXTENSIONS = new Set([
  'csv', 'json', 'xlsx', 'log', 'txt', 'md', 'markdown', 'pdf', 'docx'
]);

export const PRIORITY_LEVELS = [
  { label: 'Critical', min: 80, color: '#EF4444', bg: '#FEF2F2' },
  { label: 'High',     min: 60, color: '#F97316', bg: '#FFF7ED' },
  { label: 'Medium',   min: 40, color: '#EAB308', bg: '#FEFCE8' },
  { label: 'Low',      min: 0,  color: '#6B7280', bg: '#F9FAFB' }
];

export function getPriorityLevel(score) {
  for (const lvl of PRIORITY_LEVELS) {
    if (score >= lvl.min) return lvl;
  }
  return PRIORITY_LEVELS[PRIORITY_LEVELS.length - 1];
}

// ── WEIGHT VALIDATION ─────────────────────────────────────────────────────────

/**
 * Validate and normalise weights so they always sum to 1.0.
 * Returns { weights, normalised: bool, error: string|null }
 */
export function validateWeights(raw) {
  const keys = ['impact', 'urgency', 'reach', 'confidence', 'effort'];
  const weights = {};
  for (const k of keys) {
    const v = parseFloat(raw[k]);
    if (isNaN(v) || v < 0) return { weights: null, normalised: false, error: `Weight '${k}' must be a non-negative number.` };
    weights[k] = v;
  }
  const sum = keys.reduce((s, k) => s + weights[k], 0);
  if (sum === 0) return { weights: null, normalised: false, error: 'At least one weight must be greater than zero.' };

  let normalised = false;
  if (Math.abs(sum - 1.0) > 0.001) {
    for (const k of keys) weights[k] = weights[k] / sum;
    normalised = true;
  }
  return { weights, normalised, error: null };
}

// ── SCORING ENGINE ────────────────────────────────────────────────────────────

/**
 * Calculate KEEL priority score (0–100).
 * Formula: Score = w_impact*Impact + w_urgency*Urgency + w_reach*Reach
 *                + w_confidence*Confidence + w_effort*(100-Effort)
 * All factors are 0–100 scale.
 * Returns { score, components, isProvisional, missingFields }
 */
export function calculateScore(issue, weights = DEFAULT_WEIGHTS) {
  const missingFields = [];
  const components = {};

  function resolve(field) {
    const val = issue[field];
    if (val === null || val === undefined || val === '' || val === 'unknown') {
      missingFields.push(field);
      return null;
    }
    const n = parseFloat(val);
    return isNaN(n) ? null : Math.max(0, Math.min(100, n));
  }

  const impact     = resolve('impact');
  const urgency    = resolve('urgency');
  const reach      = resolve('reach');
  const confidence = resolve('confidence');
  const effort     = resolve('effort');

  // Use 50 as provisional placeholder for missing values
  const eff_impact     = impact     ?? 50;
  const eff_urgency    = urgency    ?? 50;
  const eff_reach      = reach      ?? 50;
  const eff_confidence = confidence ?? 50;
  const eff_effort     = effort     ?? 50;

  components.impact     = { value: impact,     effective: eff_impact,     weight: weights.impact };
  components.urgency    = { value: urgency,     effective: eff_urgency,    weight: weights.urgency };
  components.reach      = { value: reach,       effective: eff_reach,      weight: weights.reach };
  components.confidence = { value: confidence,  effective: eff_confidence, weight: weights.confidence };
  components.effort     = { value: effort,      effective: eff_effort,     weight: weights.effort };

  const raw = (
    weights.impact     * eff_impact +
    weights.urgency    * eff_urgency +
    weights.reach      * eff_reach +
    weights.confidence * eff_confidence +
    weights.effort     * (100 - eff_effort)
  );

  const score = Math.round(Math.max(0, Math.min(100, raw)));
  const isProvisional = missingFields.length > 0;

  return { score, components, isProvisional, missingFields };
}

// ── RANKING ENGINE ────────────────────────────────────────────────────────────

/**
 * Sort issues by:
 * 1. Critical safety/security/reliability issues with strong evidence
 * 2. Overdue or time-critical deadlines
 * 3. Calculated score (desc)
 * 4. Confidence (desc) as secondary tie-breaker
 * 5. Stable ID tie-breaker
 */
export function rankIssues(issues) {
  return [...issues].sort((a, b) => {
    // 1. Critical safety/security flag (set by extractor from evidence)
    const aCrit = a._isCritical ? 1 : 0;
    const bCrit = b._isCritical ? 1 : 0;
    if (aCrit !== bCrit) return bCrit - aCrit;

    // 2. Overdue / deadline-critical
    const aOverdue = a._isOverdue ? 1 : 0;
    const bOverdue = b._isOverdue ? 1 : 0;
    if (aOverdue !== bOverdue) return bOverdue - aOverdue;

    // 3. Calculated score
    if (b.score !== a.score) return b.score - a.score;

    // 4. Confidence as secondary
    const aConf = parseFloat(a.confidence) || 0;
    const bConf = parseFloat(b.confidence) || 0;
    if (bConf !== aConf) return bConf - aConf;

    // 5. Stable deterministic tie-breaker
    return (a._stableId || '').localeCompare(b._stableId || '');
  });
}

// ── DUPLICATE DETECTION ───────────────────────────────────────────────────────

function normaliseTitle(t) {
  return (t || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
}

function stringSimilarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const aW = new Set(a.split(' ').filter(Boolean));
  const bW = new Set(b.split(' ').filter(Boolean));
  const intersection = [...aW].filter(w => bW.has(w)).length;
  const union = new Set([...aW, ...bW]).size;
  return union === 0 ? 0 : intersection / union;
}

export function detectDuplicates(issues) {
  const groups = [];
  const used = new Set();

  function getKeywords(title) {
    return title.toLowerCase()
      .replace(/potential duplicate:?/gi, '')
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter(w => w.length > 2);
  }

  for (let i = 0; i < issues.length; i++) {
    if (used.has(i)) continue;
    const group = [i];
    const ta = normaliseTitle(issues[i].title);
    const kwA = new Set(getKeywords(issues[i].title));

    for (let j = i + 1; j < issues.length; j++) {
      if (used.has(j)) continue;
      const tb = normaliseTitle(issues[j].title);
      const kwB = new Set(getKeywords(issues[j].title));

      // Check opposing keywords (near-misses like dark vs light)
      const isOpposing = (ta.includes('dark') && tb.includes('light')) || (ta.includes('light') && tb.includes('dark'));

      if (!isOpposing) {
        let commonKw = 0;
        kwA.forEach(w => { if (kwB.has(w)) commonKw++; });
        const kwOverlap = (kwA.size > 0 && kwB.size > 0) ? (commonKw / Math.min(kwA.size, kwB.size)) : 0;

        const sim = stringSimilarity(ta, tb);
        const subphraseMatch = ta.length > 5 && tb.length > 5 && (ta.includes(tb) || tb.includes(ta));

        if (sim >= 0.55 || subphraseMatch || kwOverlap >= 0.70 || commonKw >= 3) {
          group.push(j);
          used.add(j);
        }
      }
    }
    used.add(i);
    if (group.length > 1) groups.push(group.map(idx => issues[idx]._stableId));
  }
  return groups; // array of arrays of stableIds that are likely duplicates
}

// ── FILE VALIDATION ───────────────────────────────────────────────────────────

export function validateFile(file) {
  const errors = [];
  if (!file) { errors.push('No file provided.'); return errors; }

  const ext = file.name.split('.').pop().toLowerCase();
  if (!SUPPORTED_EXTENSIONS.has(ext)) {
    errors.push(`Unsupported file type ".${ext}". Supported: ${[...SUPPORTED_EXTENSIONS].join(', ')}.`);
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    errors.push(`File exceeds 10 MB limit (${(file.size / 1024 / 1024).toFixed(1)} MB).`);
  }
  if (file.size === 0) {
    errors.push('File is empty.');
  }
  return errors;
}

// ── FILE PARSERS ──────────────────────────────────────────────────────────────

/**
 * Read file as text using FileReader.
 */
function readAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target.result);
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsText(file, 'utf-8');
  });
}

/**
 * Read file as ArrayBuffer (for binary formats).
 */
function readAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target.result);
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsArrayBuffer(file);
  });
}

// ── CSV PARSER ────────────────────────────────────────────────────────────────

function parseCSVText(text) {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  if (lines.length < 2) return [];

  // Detect delimiter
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

// ── JSON PARSER ───────────────────────────────────────────────────────────────

function parseJSONContent(text) {
  try {
    const data = JSON.parse(text);
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object') {
      // Try common wrapper keys
      for (const key of ['issues', 'items', 'records', 'data', 'entries', 'results', 'requests', 'feedback']) {
        if (Array.isArray(data[key])) return data[key];
      }
      return [data];
    }
    return [];
  } catch (e) {
    throw new Error('Invalid JSON: ' + e.message);
  }
}

// ── XLSX PARSER (binary, no external lib) ────────────────────────────────────

/**
 * Very lightweight XLSX reader.
 * XLSX is a ZIP containing XML. We use a simple approach:
 * extract the shared strings and the first sheet data.
 */
async function parseXLSXFile(file) {
  // We use a bundled minimal XLSX parser leveraging the browser's native DecompressionStream
  // if available, otherwise fall back to treating as CSV.
  const buf = await readAsArrayBuffer(file);
  const bytes = new Uint8Array(buf);

  // Check for PK signature (ZIP/XLSX)
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4B) {
    throw new Error('Not a valid XLSX file (missing ZIP signature). Try saving as CSV instead.');
  }

  // Extract files from ZIP manually (simple approach)
  const zipFiles = extractZipEntries(bytes);

  const sharedStringsXml = zipFiles['xl/sharedStrings.xml'] || '';
  const sheet1Xml = zipFiles['xl/worksheets/sheet1.xml'] || '';

  if (!sheet1Xml) {
    throw new Error('Could not read worksheet data from XLSX. Try exporting as CSV.');
  }

  // Parse shared strings
  const sharedStrings = parseSharedStrings(sharedStringsXml);
  // Parse sheet cells
  const rows = parseSheetRows(sheet1Xml, sharedStrings);

  return rows;
}

function extractZipEntries(bytes) {
  const files = {};
  let offset = 0;
  while (offset < bytes.length - 4) {
    // Local file header signature: 0x04034b50
    if (bytes[offset] === 0x50 && bytes[offset+1] === 0x4B &&
        bytes[offset+2] === 0x03 && bytes[offset+3] === 0x04) {
      const flags        = bytes[offset+6] | (bytes[offset+7] << 8);
      const compression  = bytes[offset+8] | (bytes[offset+9] << 8);
      const compSize     = bytes[offset+18] | (bytes[offset+19] << 8) | (bytes[offset+20] << 16) | (bytes[offset+21] << 24);
      const uncompSize   = bytes[offset+22] | (bytes[offset+23] << 8) | (bytes[offset+24] << 16) | (bytes[offset+25] << 24);
      const fnLen        = bytes[offset+26] | (bytes[offset+27] << 8);
      const extraLen     = bytes[offset+28] | (bytes[offset+29] << 8);
      const fnBytes      = bytes.slice(offset+30, offset+30+fnLen);
      const filename     = new TextDecoder().decode(fnBytes);
      const dataStart    = offset + 30 + fnLen + extraLen;

      if (compression === 0) {
        // Stored (no compression)
        const content = new TextDecoder().decode(bytes.slice(dataStart, dataStart + uncompSize));
        files[filename] = content;
      } else if (compression === 8) {
        // Deflate
        try {
          const compressed = bytes.slice(dataStart, dataStart + compSize);
          const ds = new DecompressionStream('deflate-raw');
          const writer = ds.writable.getWriter();
          const reader = ds.readable.getReader();
          writer.write(compressed).catch(() => {});
          writer.close().catch(() => {});
          // We need to read synchronously-ish — collect chunks
          // This is async but we'll handle it with a flag approach
          files[filename + '__deflate'] = { compressed, uncompSize };
        } catch(e) {}
      }

      offset = dataStart + compSize;
    } else {
      offset++;
    }
  }
  return files;
}

async function decompressEntry(entry) {
  try {
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    const reader = ds.readable.getReader();
    writer.write(entry.compressed);
    writer.close();
    const chunks = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
    const total = chunks.reduce((s, c) => s + c.length, 0);
    const out = new Uint8Array(total);
    let pos = 0;
    for (const c of chunks) { out.set(c, pos); pos += c.length; }
    return new TextDecoder().decode(out);
  } catch(e) {
    return '';
  }
}

async function parseXLSXFileFull(file) {
  const buf = await readAsArrayBuffer(file);
  const bytes = new Uint8Array(buf);
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4B) {
    throw new Error('Not a valid XLSX file. Please export as CSV instead.');
  }

  const zipFiles = extractZipEntries(bytes);

  // Decompress deflated files
  for (const key of Object.keys(zipFiles)) {
    if (key.endsWith('__deflate')) {
      const realKey = key.replace('__deflate', '');
      zipFiles[realKey] = await decompressEntry(zipFiles[key]);
    }
  }

  const sharedStringsXml = zipFiles['xl/sharedStrings.xml'] || '';
  const sheet1Xml = zipFiles['xl/worksheets/sheet1.xml'] || '';

  if (!sheet1Xml) {
    throw new Error('Could not read worksheet from XLSX. Please export as CSV.');
  }

  const sharedStrings = parseSharedStrings(sharedStringsXml);
  return parseSheetRows(sheet1Xml, sharedStrings);
}

function parseSharedStrings(xml) {
  const strings = [];
  const regex = /<si>[\s\S]*?<\/si>/g;
  let m;
  while ((m = regex.exec(xml)) !== null) {
    const tMatches = [...m[0].matchAll(/<t[^>]*>([^<]*)<\/t>/g)];
    strings.push(tMatches.map(t => t[1]).join(''));
  }
  return strings;
}

function parseSheetRows(xml, sharedStrings) {
  const rows = [];
  const rowRegex = /<row[^>]*>([\s\S]*?)<\/row>/g;
  let rowMatch;
  while ((rowMatch = rowRegex.exec(xml)) !== null) {
    const cellRegex = /<c r="([A-Z]+)(\d+)"[^>]*t="([^"]*)"[^>]*>[\s\S]*?<v>([^<]*)<\/v>[\s\S]*?<\/c>|<c r="([A-Z]+)(\d+)"[^>]*>[\s\S]*?<v>([^<]*)<\/v>[\s\S]*?<\/c>/g;
    const cells = {};
    let cellMatch;
    while ((cellMatch = cellRegex.exec(rowMatch[1])) !== null) {
      const col = cellMatch[1] || cellMatch[5];
      const type = cellMatch[3] || '';
      const val = cellMatch[4] || cellMatch[7] || '';
      if (type === 's') {
        cells[col] = sharedStrings[parseInt(val)] || val;
      } else {
        cells[col] = val;
      }
    }
    if (Object.keys(cells).length > 0) rows.push(cells);
  }

  if (rows.length < 2) return [];
  // Convert header row + data rows to objects
  const headerRow = rows[0];
  const cols = Object.keys(headerRow).sort();
  const headers = cols.map(c => (headerRow[c] || '').toLowerCase().trim());
  const result = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const obj = {};
    cols.forEach((c, idx) => { obj[headers[idx]] = row[c] || ''; });
    result.push(obj);
  }
  return result;
}

// ── FIELD MAPPING ─────────────────────────────────────────────────────────────

// Map common column name variants to canonical field names
const FIELD_ALIASES = {
  issue_id:    ['issue_id', 'id', 'key', 'ticket_id', 'bug_id', 'item_id'],
  title:       ['title', 'name', 'summary', 'issue', 'task', 'subject', 'feature', 'request', 'item', 'story', 'epic', 'bug'],
  description: ['description', 'desc', 'details', 'body', 'content', 'message', 'text', 'notes', 'comment', 'feedback'],
  category:    ['category', 'type', 'kind', 'class', 'label'],
  impact:      ['impact', 'business_impact', 'importance', 'severity', 'value', 'business_value', 'score'],
  urgency:     ['urgency', 'priority', 'criticality', 'due_date_urgency', 'p0', 'expedite', 'age_score'],
  reach:       ['reach', 'affected_users', 'user_count', 'customers', 'affected', 'user_impact', 'volume'],
  confidence:  ['confidence', 'evidence', 'certainty', 'reliability', 'signal_strength'],
  effort:      ['effort', 'story_points', 'points', 'size', 'complexity', 'estimate', 'work', 'hours'],
  status:      ['status', 'state', 'resolution'],
  due_date:    ['due_date', 'deadline', 'due', 'target_date', 'eta', 'completion_date'],
  dependencies:['dependencies', 'depends_on', 'blockers', 'related'],
};

function resolveField(row, field) {
  const aliases = FIELD_ALIASES[field] || [field];
  for (const alias of aliases) {
    if (row[alias] !== undefined && row[alias] !== '') return row[alias];
    // Also try with spaces instead of underscores
    const spaced = alias.replace(/_/g, ' ');
    if (row[spaced] !== undefined && row[spaced] !== '') return row[spaced];
  }
  return null;
}

// ── PRIORITY MAPPING ──────────────────────────────────────────────────────────

function mapPriorityToUrgency(priorityStr) {
  if (!priorityStr) return null;
  const p = priorityStr.toLowerCase().trim();
  if (p.includes('critical') || p.includes('p0') || p.includes('blocker') || p === '1') return 95;
  if (p.includes('high') || p.includes('urgent') || p === 'p1' || p === '2') return 75;
  if (p.includes('medium') || p.includes('normal') || p === 'p2' || p === '3') return 50;
  if (p.includes('low') || p === 'p3' || p === '4') return 25;
  if (p.includes('minimal') || p === 'p4' || p === '5') return 10;
  return null;
}

function mapEffortToScore(effortStr) {
  if (!effortStr) return null;
  const v = parseFloat(effortStr);
  if (!isNaN(v)) {
    // Story points or hours: normalise to 0-100
    // Assume max effort = 100 pts or 200h
    if (v <= 1) return 5;
    if (v <= 3) return 15;
    if (v <= 5) return 25;
    if (v <= 8) return 40;
    if (v <= 13) return 55;
    if (v <= 21) return 70;
    if (v <= 40) return 85;
    return 95;
  }
  // T-shirt sizes
  const s = effortStr.toLowerCase();
  if (s.includes('xs') || s.includes('trivial')) return 5;
  if (s.includes('sm') || s.includes('small')) return 15;
  if (s.includes('md') || s.includes('medium')) return 35;
  if (s.includes('lg') || s.includes('large')) return 60;
  if (s.includes('xl')) return 80;
  if (s.includes('xxl') || s.includes('epic')) return 95;
  return null;
}

function isOverdue(dueDateStr) {
  if (!dueDateStr) return false;
  const d = new Date(dueDateStr);
  if (isNaN(d.getTime())) return false;
  return d < new Date();
}

function isCriticalCategory(category, title, description) {
  const text = `${category} ${title} ${description}`.toLowerCase();
  return /security|critical|crash|data.?loss|breach|outage|zero.?day|exploit|vulnerability|p0/.test(text);
}

let _stableCounter = 0;
function makeStableId(prefix) {
  return `${prefix}-${++_stableCounter}-${Date.now()}`;
}

// ── NORMALISE ROW → CANDIDATE ISSUE ──────────────────────────────────────────

function normaliseRow(row, sourceFile, sourceType, rowIndex) {
  const title       = resolveField(row, 'title') || '';
  const description = resolveField(row, 'description') || '';
  const category    = resolveField(row, 'category') || sourceType;
  const dueDateRaw  = resolveField(row, 'due_date');
  const statusRaw   = resolveField(row, 'status') || '';
  const depsRaw     = resolveField(row, 'dependencies') || '';
  const originalPriority = resolveField(row, 'urgency') || resolveField(row, 'impact') || '';

  // Score fields
  let impact     = parseFloat(resolveField(row, 'impact'));
  let urgency    = parseFloat(resolveField(row, 'urgency'));
  let reach      = parseFloat(resolveField(row, 'reach'));
  let confidence = parseFloat(resolveField(row, 'confidence'));
  let effortRaw  = resolveField(row, 'effort');
  let effort     = parseFloat(effortRaw);

  const missingFields = [];

  // Try to infer from priority field
  const priorityStr = resolveField(row, 'urgency') || '';
  if (isNaN(urgency)) {
    const inferred = mapPriorityToUrgency(priorityStr);
    if (inferred !== null) urgency = inferred;
    else { urgency = null; missingFields.push('urgency'); }
  }
  if (isNaN(impact)) { impact = null; missingFields.push('impact'); }
  if (isNaN(reach))  { reach  = null; missingFields.push('reach'); }
  if (isNaN(confidence)) { confidence = null; missingFields.push('confidence'); }
  if (isNaN(effort)) {
    const inferred = mapEffortToScore(effortRaw);
    if (inferred !== null) effort = inferred;
    else { effort = null; missingFields.push('effort'); }
  } else if (effortRaw !== null && (row['story_points'] || row['story points'] || row['points'])) {
    const inferred = mapEffortToScore(effortRaw);
    if (inferred !== null) effort = inferred;
  }

  const _isOverdue = isOverdue(dueDateRaw);
  const _isCritical = isCriticalCategory(category, title, description);
  const issueId = resolveField(row, 'issue_id') || resolveField(row, 'id') || null;

  return {
    _stableId:       makeStableId('issue'),
    issue_id:        issueId,
    _sourceFile:     sourceFile,
    _sourceRow:      rowIndex,
    _sourceType:     sourceType,
    _isCritical,
    _isOverdue,
    _originalPriority: originalPriority || null,
    title:           title || `[Untitled #${rowIndex}]`,
    description:     description || '',
    category:        category || 'Unknown',
    status:          statusRaw || 'Unknown',
    due_date:        dueDateRaw || null,
    dependencies:    depsRaw || null,
    impact:          impact,
    urgency:         urgency,
    reach:           reach,
    confidence:      confidence,
    effort:          effort,
    missingFields,
    score:           0,
    isProvisional:   false,
    scoreComponents: {},
    _raw:            row._raw || row,
    evidence:        `Source: ${sourceFile}, row ${rowIndex}`
  };
}

// ── ISSUE DATA EXTRACTORS (by file type/content) ─────────────────────────────

/**
 * Extract issues from CSV rows (issue spreadsheet, log or feedback).
 */
export function extractFromCSVRows(rows, sourceFile) {
  const issues = [];
  rows.forEach((row, i) => {
    const title = resolveField(row, 'title');
    const desc = resolveField(row, 'description');
    const id = resolveField(row, 'issue_id');
    if (!title && !desc && !id) return; // skip entirely empty rows
    issues.push(normaliseRow(row, sourceFile, detectCSVCategory(row), i + 2));
  });
  return issues;
}

function detectCSVCategory(row) {
  const keys = Object.keys(row).join(' ').toLowerCase();
  if (/error|severity|log|stack/.test(keys)) return 'Log / Error';
  if (/feedback|complaint|rating|nps|sentiment/.test(keys)) return 'Customer Feedback';
  if (/epic|story|sprint|backlog/.test(keys)) return 'Issue / Story';
  if (/feature|request|vote|upvote/.test(keys)) return 'Feature Request';
  if (/bug|defect|qa/.test(keys)) return 'Bug / Defect';
  return 'Project Issue';
}

/**
 * Extract issues from JSON records.
 */
export function extractFromJSONRecords(records, sourceFile) {
  const issues = [];
  records.forEach((rec, i) => {
    if (typeof rec !== 'object' || !rec) return;
    const flat = flattenObject(rec);
    issues.push(normaliseRow(flat, sourceFile, detectJSONCategory(flat), i + 1));
  });
  return issues;
}

function detectJSONCategory(flat) {
  const keys = Object.keys(flat).join(' ').toLowerCase();
  if (/event|session|click|track/.test(keys)) return 'Analytics Event';
  if (/error|exception|stack|trace/.test(keys)) return 'Error / Log';
  if (/feedback|rating|review|sentiment/.test(keys)) return 'Customer Feedback';
  if (/feature|request|vote/.test(keys)) return 'Feature Request';
  return 'Issue / Task';
}

function flattenObject(obj, prefix = '') {
  const flat = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(flat, flattenObject(v, key));
    } else if (Array.isArray(v)) {
      flat[key] = v.map(x => typeof x === 'object' ? JSON.stringify(x) : x).join('; ');
    } else {
      flat[key] = v === null || v === undefined ? '' : String(v);
    }
  }
  return flat;
}

/**
 * Extract issues from plain text / markdown / log files.
 * Groups log lines into incidents.
 */
export function extractFromText(text, sourceFile, ext) {
  const lines = text.split('\n').filter(l => l.trim());
  const issues = [];

  if (ext === 'log' || isLogContent(text)) {
    return extractFromLogLines(lines, sourceFile);
  }

  if (ext === 'md' || ext === 'markdown') {
    return extractFromMarkdown(lines, text, sourceFile);
  }

  // Plain text: look for numbered/bulleted requirements or action items
  return extractFromPlainText(lines, text, sourceFile);
}

function isLogContent(text) {
  return /\d{4}-\d{2}-\d{2}.*?(ERROR|WARN|CRITICAL|FATAL)/i.test(text.slice(0, 2000));
}

function extractFromLogLines(lines, sourceFile) {
  // Group consecutive errors into incidents
  const incidents = [];
  let currentGroup = null;

  const errorPatterns = /(ERROR|CRITICAL|FATAL|EXCEPTION|WARN)/i;
  const timestampPattern = /(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}|\[\d{2}:\d{2}:\d{2}\])/;

  lines.forEach((line, i) => {
    if (errorPatterns.test(line)) {
      const level = (line.match(/(ERROR|CRITICAL|FATAL|EXCEPTION|WARN)/i) || [''])[0].toUpperCase();
      const ts    = (line.match(timestampPattern) || [''])[0];
      const msg   = line.replace(timestampPattern, '').replace(errorPatterns, '').replace(/^\s*[-:[\]|]+\s*/, '').trim().slice(0, 200);

      if (!currentGroup || level === 'FATAL' || level === 'CRITICAL') {
        if (currentGroup) incidents.push(currentGroup);
        currentGroup = { level, ts, msg, count: 1, lines: [i + 1], firstLine: msg };
      } else if (currentGroup && stringSimilarity(normaliseTitle(msg), normaliseTitle(currentGroup.firstLine)) > 0.5) {
        currentGroup.count++;
        currentGroup.lines.push(i + 1);
      } else {
        incidents.push(currentGroup);
        currentGroup = { level, ts, msg, count: 1, lines: [i + 1], firstLine: msg };
      }
    }
  });
  if (currentGroup) incidents.push(currentGroup);

  return incidents.map((inc, idx) => {
    const urgencyMap = { FATAL: 90, CRITICAL: 85, ERROR: 65, EXCEPTION: 65, WARN: 35 };
    const urgency = urgencyMap[inc.level] || 50;
    const confidence = Math.min(100, 40 + inc.count * 8);
    const impact = inc.level === 'FATAL' || inc.level === 'CRITICAL' ? 85 : 60;

    return {
      _stableId:        makeStableId('log'),
      _sourceFile:      sourceFile,
      _sourceRow:       `Lines ${inc.lines.join(', ')}`,
      _sourceType:      'Log / Error',
      _isCritical:      inc.level === 'FATAL' || inc.level === 'CRITICAL',
      _isOverdue:       false,
      _originalPriority: inc.level,
      title:            `[${inc.level}] ${inc.firstLine.slice(0, 80)}`,
      description:      `Occurred ${inc.count} time(s). ${inc.msg}`,
      category:         'Log / Error',
      status:           'Open',
      due_date:         null,
      dependencies:     null,
      impact,
      urgency,
      reach:            null,
      confidence,
      effort:           null,
      missingFields:    ['reach', 'effort'],
      score:            0,
      isProvisional:    true,
      scoreComponents:  {},
      evidence:         `${sourceFile}, lines: ${inc.lines.join(', ')}`
    };
  });
}

function extractFromMarkdown(lines, fullText, sourceFile) {
  const issues = [];
  const headers = [];
  let currentH = null;
  let bodyLines = [];

  lines.forEach((line, i) => {
    const h1 = line.match(/^#\s+(.+)/);
    const h2 = line.match(/^##\s+(.+)/);
    const h3 = line.match(/^###\s+(.+)/);
    const bullet = line.match(/^[-*•]\s+(.+)/);
    const numbered = line.match(/^\d+\.\s+(.+)/);

    if (h1 || h2 || h3) {
      if (currentH && bodyLines.length > 0) {
        headers.push({ title: currentH, body: bodyLines.join(' '), line: i });
        bodyLines = [];
      }
      currentH = (h1 || h2 || h3)[1].trim();
    } else if (bullet || numbered) {
      const text = (bullet || numbered)[1].trim();
      if (text.length > 10) {
        issues.push(makeDocIssue(text, bodyLines.join(' '), sourceFile, `Line ${i + 1}`, 'Requirement / Action'));
      }
    } else if (currentH) {
      bodyLines.push(line);
    }
  });
  if (currentH) headers.push({ title: currentH, body: bodyLines.join(' '), line: lines.length });

  // Also treat each section heading as a potential requirement
  headers.forEach(h => {
    if (h.title.length > 3 && !h.title.match(/^(table of contents|toc|introduction|overview|summary|appendix)$/i)) {
      issues.push(makeDocIssue(h.title, h.body, sourceFile, `Section header`, 'Requirement / Spec'));
    }
  });

  return issues;
}

function extractFromPlainText(lines, fullText, sourceFile) {
  const issues = [];
  lines.forEach((line, i) => {
    const clean = line.replace(/^[\s\-*•>]+/, '').trim();
    if (clean.length < 15) return;
    if (/^(date|author|version|rev|note|page|copyright)/i.test(clean)) return;
    issues.push(makeDocIssue(clean.slice(0, 120), '', sourceFile, `Line ${i + 1}`, 'Document Item'));
  });
  return issues.slice(0, 50); // Cap plain text extraction
}

function makeDocIssue(title, body, sourceFile, location, category) {
  const _isCritical = isCriticalCategory(category, title, body);
  return {
    _stableId:        makeStableId('doc'),
    _sourceFile:      sourceFile,
    _sourceRow:       location,
    _sourceType:      category,
    _isCritical,
    _isOverdue:       false,
    _originalPriority: null,
    title:            title.slice(0, 120),
    description:      body.slice(0, 300),
    category,
    status:           'Unknown',
    due_date:         null,
    dependencies:     null,
    impact:           null,
    urgency:          _isCritical ? 80 : null,
    reach:            null,
    confidence:       30,
    effort:           null,
    missingFields:    ['impact', 'urgency', 'reach', 'effort'],
    score:            0,
    isProvisional:    true,
    scoreComponents:  {},
    evidence:         `${sourceFile}, ${location}`
  };
}

// ── MASTER FILE PARSER ────────────────────────────────────────────────────────

/**
 * Parse a single file and return extracted candidate issues.
 * Returns { issues, warnings, error }
 */
export async function parseFile(file) {
  const warnings = [];
  const ext = file.name.split('.').pop().toLowerCase();

  try {
    if (ext === 'csv') {
      const text = await readAsText(file);
      if (!text.trim()) return { issues: [], warnings: ['File is empty.'], error: null };
      const rows = parseCSVText(text);
      if (rows.length === 0) return { issues: [], warnings: ['CSV has no data rows.'], error: null };
      if (rows.length > 2000) warnings.push(`Large file: processing first 2000 rows of ${rows.length}.`);
      const issues = extractFromCSVRows(rows.slice(0, 2000), file.name);
      return { issues, warnings, error: null };
    }

    if (ext === 'json') {
      const text = await readAsText(file);
      let records;
      try { records = parseJSONContent(text); }
      catch (e) { return { issues: [], warnings: [], error: `JSON parse error: ${e.message}` }; }
      if (records.length === 0) return { issues: [], warnings: ['JSON contains no records.'], error: null };
      if (records.length > 2000) warnings.push(`Large JSON: processing first 2000 records.`);
      const issues = extractFromJSONRecords(records.slice(0, 2000), file.name);
      return { issues, warnings, error: null };
    }

    if (ext === 'xlsx') {
      let rows;
      try { rows = await parseXLSXFileFull(file); }
      catch (e) { return { issues: [], warnings: [], error: `XLSX parse error: ${e.message}` }; }
      if (rows.length === 0) return { issues: [], warnings: ['XLSX has no data rows.'], error: null };
      const issues = extractFromCSVRows(rows.slice(0, 2000), file.name);
      return { issues, warnings, error: null };
    }

    if (ext === 'log' || ext === 'txt' || ext === 'md' || ext === 'markdown') {
      const text = await readAsText(file);
      if (!text.trim()) return { issues: [], warnings: ['File is empty.'], error: null };
      const issues = extractFromText(text, file.name, ext);
      return { issues, warnings, error: null };
    }

    if (ext === 'pdf') {
      // PDF is a binary format; we cannot parse it with pure JS without an external library.
      // We extract any readable ASCII text from the PDF binary as a best-effort approach.
      const text = await readAsText(file);
      const readable = extractPDFText(text);
      if (!readable) return { issues: [], warnings: ['PDF text extraction limited — please provide text exports for best results.'], error: null };
      const issues = extractFromText(readable, file.name, 'txt');
      warnings.push('PDF text extraction is best-effort. Some content may be missing.');
      return { issues, warnings, error: null };
    }

    if (ext === 'docx') {
      // DOCX is also a ZIP with XML. Extract word/document.xml body text.
      const text = await extractDOCXText(file);
      if (!text) return { issues: [], warnings: ['Could not extract text from DOCX. Try saving as plain text or markdown.'], error: null };
      const issues = extractFromText(text, file.name, 'txt');
      warnings.push('DOCX text extraction is best-effort. Tables and some formatting may be missing.');
      return { issues, warnings, error: null };
    }

    return { issues: [], warnings: [], error: `Unsupported extension: .${ext}` };

  } catch (err) {
    return { issues: [], warnings: [], error: `Parse error: ${err.message}` };
  }
}

function extractPDFText(raw) {
  // Extract printable ASCII runs from PDF binary text
  const printable = raw.replace(/[^\x20-\x7E\n]/g, ' ').replace(/ {3,}/g, ' ').trim();
  // Look for text between BT/ET markers (PDF text streams)
  const btEt = [...printable.matchAll(/BT([\s\S]{1,500}?)ET/g)].map(m => m[1]);
  if (btEt.length > 0) {
    return btEt.join('\n').replace(/\(([^)]+)\)/g, '$1').replace(/Tj|Tf|TD|Td|cm|re|S|Q|q|m|l|c/g, ' ');
  }
  // Just return printable content if enough of it
  return printable.length > 100 ? printable.slice(0, 10000) : null;
}

async function extractDOCXText(file) {
  const buf = await readAsArrayBuffer(file);
  const bytes = new Uint8Array(buf);
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4B) return null;

  const zipFiles = extractZipEntries(bytes);

  // Decompress
  for (const key of Object.keys(zipFiles)) {
    if (key.endsWith('__deflate')) {
      const realKey = key.replace('__deflate', '');
      zipFiles[realKey] = await decompressEntry(zipFiles[key]);
    }
  }

  const docXml = zipFiles['word/document.xml'] || '';
  if (!docXml) return null;

  // Extract text from XML, strip tags
  const text = docXml
    .replace(/<w:p[ >]/g, '\n<w:p ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/ {2,}/g, ' ')
    .trim();

  return text || null;
}

// ── SCORE EXPLANATION ─────────────────────────────────────────────────────────

export function explainScore(issue) {
  const { score, scoreComponents, isProvisional, missingFields } = issue;
  const lines = [];

  lines.push(`**Score: ${score}/100** ${isProvisional ? '*(provisional — some factors estimated)*' : '*(all factors provided)*'}`);
  lines.push('');

  const factorNames = {
    impact: 'Business Impact',
    urgency: 'Urgency',
    reach: 'Customer Reach',
    confidence: 'Evidence Confidence',
    effort: 'Effort (inverted)'
  };

  for (const [key, comp] of Object.entries(scoreComponents || {})) {
    const provided = comp.value !== null;
    const effectiveDisplay = key === 'effort' ? `${100 - comp.effective} (inverted)` : comp.effective;
    const contribution = Math.round(comp.effective * comp.weight);
    lines.push(`- **${factorNames[key]}**: ${provided ? comp.value : '(estimated: ' + comp.effective + ')'} → contributes **${contribution} pts** (weight ${Math.round(comp.weight * 100)}%)`);
  }

  if (missingFields && missingFields.length > 0) {
    lines.push('');
    lines.push(`⚠️ Missing fields (estimated at 50): ${missingFields.join(', ')}`);
  }

  if (issue._isCritical) {
    lines.push('');
    lines.push('🔴 Marked as **Critical** — ranked above other issues regardless of score.');
  }

  if (issue._isOverdue) {
    lines.push('');
    lines.push('⏰ **Overdue** — time-critical deadline passed; ranked higher as a result.');
  }

  if (issue._originalPriority) {
    lines.push('');
    lines.push(`📌 Original file priority: "${issue._originalPriority}" (not used directly in score calculation).`);
  }

  return lines.join('\n');
}

// ── RECOMMENDATIONS ───────────────────────────────────────────────────────────

export function generateRecommendations(rankedIssues) {
  const recs = [];

  const critical = rankedIssues.filter(i => i._isCritical).slice(0, 3);
  critical.forEach(i => {
    recs.push({
      type: 'critical',
      icon: '🔴',
      title: `Resolve Critical Issue: "${i.title.slice(0, 60)}"`,
      reason: `Evidence from ${i._sourceFile} indicates a critical risk. Immediate action recommended.`,
      issueId: i._stableId
    });
  });

  const overdue = rankedIssues.filter(i => i._isOverdue).slice(0, 2);
  overdue.forEach(i => {
    recs.push({
      type: 'deadline',
      icon: '⏰',
      title: `Address Overdue Deadline: "${i.title.slice(0, 60)}"`,
      reason: `Due date "${i.due_date}" has passed. Unblock or re-negotiate scope.`,
      issueId: i._stableId
    });
  });

  const highImpact = rankedIssues.filter(i => !i._isCritical && (i.impact || 0) >= 70).slice(0, 3);
  highImpact.forEach(i => {
    recs.push({
      type: 'impact',
      icon: '🎯',
      title: `Prioritise High-Impact Item: "${i.title.slice(0, 60)}"`,
      reason: `Impact score of ${i.impact}/100 from ${i._sourceFile}. High business value.`,
      issueId: i._stableId
    });
  });

  const uncertain = rankedIssues.filter(i => i.isProvisional && i.missingFields.length >= 3).slice(0, 3);
  uncertain.forEach(i => {
    recs.push({
      type: 'evidence',
      icon: '🔍',
      title: `Gather Evidence for: "${i.title.slice(0, 60)}"`,
      reason: `Missing fields: ${i.missingFields.join(', ')}. Score is provisional. Assign an owner.`,
      issueId: i._stableId
    });
  });

  const logErrors = rankedIssues.filter(i => i.category === 'Log / Error').slice(0, 2);
  logErrors.forEach(i => {
    recs.push({
      type: 'reliability',
      icon: '🐛',
      title: `Investigate Recurring Error: "${i.title.slice(0, 60)}"`,
      reason: `Repeated error pattern detected in ${i._sourceFile}. Investigate root cause.`,
      issueId: i._stableId
    });
  });

  const feedback = rankedIssues.filter(i => i.category === 'Customer Feedback' || i.category === 'Feature Request').slice(0, 2);
  feedback.forEach(i => {
    recs.push({
      type: 'customer',
      icon: '💬',
      title: `Address Customer Request: "${i.title.slice(0, 60)}"`,
      reason: `Voice-of-customer signal from ${i._sourceFile}. High reach or sentiment score.`,
      issueId: i._stableId
    });
  });

  return recs.slice(0, 8);
}

// ── EXPORT ────────────────────────────────────────────────────────────────────

export function exportToCSV(rankedIssues) {
  const headers = [
    'Rank', 'Score', 'Priority', 'Title', 'Category', 'Status',
    'Impact', 'Urgency', 'Reach', 'Confidence', 'Effort',
    'Due Date', 'Source File', 'Source Row', 'Is Critical', 'Is Provisional',
    'Missing Fields', 'Evidence'
  ];

  const escape = v => {
    const s = (v === null || v === undefined) ? '' : String(v);
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };

  const rows = rankedIssues.map((issue, i) => {
    const lvl = getPriorityLevel(issue.score);
    return [
      i + 1, issue.score, lvl.label,
      issue.title, issue.category, issue.status,
      issue.impact ?? '', issue.urgency ?? '', issue.reach ?? '',
      issue.confidence ?? '', issue.effort ?? '',
      issue.due_date ?? '', issue._sourceFile, issue._sourceRow,
      issue._isCritical ? 'Yes' : 'No',
      issue.isProvisional ? 'Yes' : 'No',
      (issue.missingFields || []).join('; '),
      issue.evidence ?? ''
    ].map(escape).join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

export function exportToJSON(rankedIssues, meta) {
  return JSON.stringify({
    exportedAt: new Date().toISOString(),
    meta,
    issues: rankedIssues.map((issue, i) => ({
      rank: i + 1,
      score: issue.score,
      priorityLevel: getPriorityLevel(issue.score).label,
      isProvisional: issue.isProvisional,
      isCritical: issue._isCritical,
      isOverdue: issue._isOverdue,
      title: issue.title,
      description: issue.description,
      category: issue.category,
      status: issue.status,
      impact: issue.impact,
      urgency: issue.urgency,
      reach: issue.reach,
      confidence: issue.confidence,
      effort: issue.effort,
      due_date: issue.due_date,
      dependencies: issue.dependencies,
      source: {
        file: issue._sourceFile,
        row: issue._sourceRow,
        originalPriority: issue._originalPriority
      },
      missingFields: issue.missingFields,
      evidence: issue.evidence
    }))
  }, null, 2);
}
