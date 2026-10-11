/**
 * Impact Evaluation Module
 * ─────────────────────────────────────────────────────────────────────────────
 * Predicted vs. Actual Impact analysis for the KEEL Prioritization Engine.
 * Generates synthetic prediction snapshots and simulated post-release outcomes,
 * calculates MAE / RMSE, and supports importing real outcome data from CSV/JSON.
 *
 * All generated outcomes are clearly labeled as SYNTHETIC.
 */

// ── STORAGE KEYS ──────────────────────────────────────────────────────────────

const STORAGE_KEY_SNAPSHOTS = 'keel_impact_snapshots';
const STORAGE_KEY_OUTCOMES  = 'keel_impact_outcomes';

// ── SNAPSHOT MANAGEMENT ───────────────────────────────────────────────────────

/**
 * Create a frozen prediction snapshot from the current ranked issues.
 * Once saved, weight changes in the engine will NOT overwrite this snapshot.
 * Returns the snapshot object.
 */
export function createPredictionSnapshot(rankedIssues, weights, label = '') {
  const snapshot = {
    id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    label: label || `Snapshot ${new Date().toLocaleString()}`,
    weightsCopy: { ...weights },
    predictions: rankedIssues.map((issue, idx) => ({
      issueId:    issue._stableId || issue.issue_id || `issue-${idx}`,
      title:      issue.title,
      category:   issue.category,
      rank:       idx + 1,
      predictedImpact: issue.score,               // engine score used as predicted impact
      impact:     issue.impact ?? null,
      urgency:    issue.urgency ?? null,
      reach:      issue.reach ?? null,
      confidence: issue.confidence ?? null,
      effort:     issue.effort ?? null,
    }))
  };

  // Persist to localStorage (append, never overwrite other snapshots)
  const existing = loadAllSnapshots();
  existing.push(snapshot);
  try { localStorage.setItem(STORAGE_KEY_SNAPSHOTS, JSON.stringify(existing)); } catch (_) {}

  return snapshot;
}

/**
 * Load all saved prediction snapshots from localStorage.
 */
export function loadAllSnapshots() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SNAPSHOTS);
    return raw ? JSON.parse(raw) : [];
  } catch (_) {
    return [];
  }
}

/**
 * Delete a single snapshot by ID.
 */
export function deleteSnapshot(snapshotId) {
  const all = loadAllSnapshots().filter(s => s.id !== snapshotId);
  try { localStorage.setItem(STORAGE_KEY_SNAPSHOTS, JSON.stringify(all)); } catch (_) {}
}

// ── SYNTHETIC OUTCOME GENERATOR ───────────────────────────────────────────────

/**
 * Generate realistic but SYNTHETIC post-release outcomes for a prediction
 * snapshot. Includes overperforming, underperforming, and insufficient-data
 * cases so the evaluation is non-trivial.
 *
 * @param {object} snapshot  – A saved prediction snapshot
 * @param {object} opts      – Optional tuning: { noiseStdDev, insufficientPct }
 * @returns {object}         – Outcome set with isSynthetic=true
 */
export function generateSyntheticOutcomes(snapshot, opts = {}) {
  const noiseStdDev    = opts.noiseStdDev    ?? 12;   // σ for Gaussian noise
  const insufficientPct = opts.insufficientPct ?? 0.12; // ~12 % get no data

  const outcomes = snapshot.predictions.map((pred, idx) => {
    // Decide outcome type
    const roll = seededRandom(hashStr(pred.issueId + snapshot.id) + idx);

    // ~12 % insufficient data
    if (roll < insufficientPct) {
      return {
        issueId:       pred.issueId,
        title:         pred.title,
        predictedImpact: pred.predictedImpact,
        actualImpact:  null,
        delta:         null,
        outcomeType:   'insufficient-data',
        note:          '⚠️ SYNTHETIC — Insufficient post-release data to measure.',
      };
    }

    // Generate a noisy actual impact around the predicted value
    const noise = gaussianNoise(seededRandom(hashStr(pred.issueId) + idx * 7), noiseStdDev);
    // Introduce systematic bias: some items overperform, some underperform
    let bias = 0;
    if (roll < 0.35)      bias = +(5 + seededRandom(hashStr(pred.title)) * 10);  // overperform
    else if (roll < 0.65) bias = -(5 + seededRandom(hashStr(pred.title + 'u')) * 10); // underperform

    const raw = pred.predictedImpact + noise + bias;
    const actual = Math.round(Math.max(0, Math.min(100, raw)));
    const delta = actual - pred.predictedImpact;

    let outcomeType = 'on-target';
    if (delta >= 10) outcomeType = 'overperforming';
    else if (delta <= -10) outcomeType = 'underperforming';

    return {
      issueId:        pred.issueId,
      title:          pred.title,
      predictedImpact: pred.predictedImpact,
      actualImpact:   actual,
      delta,
      outcomeType,
      note: `📊 SYNTHETIC — Simulated post-release outcome (noise σ=${noiseStdDev}).`,
    };
  });

  const outcomeSet = {
    id: `outcome-${Date.now()}`,
    snapshotId: snapshot.id,
    snapshotLabel: snapshot.label,
    generatedAt: new Date().toISOString(),
    isSynthetic: true,
    syntheticLabel: '🧪 SYNTHETIC DATA — Not real-world measurements',
    outcomes,
  };

  // Persist
  const existing = loadAllOutcomeSets();
  existing.push(outcomeSet);
  try { localStorage.setItem(STORAGE_KEY_OUTCOMES, JSON.stringify(existing)); } catch (_) {}

  return outcomeSet;
}

// ── IMPORT ACTUAL OUTCOME DATA ────────────────────────────────────────────────

/**
 * Parse imported CSV text into an outcome set.
 * Expected CSV columns: issue_id, actual_impact  (or: issueId, actualImpact)
 * Returns { outcomes[], error? }
 */
export function parseOutcomeCSV(csvText, snapshotId) {
  const lines = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  if (lines.length < 2) return { outcomes: [], error: 'CSV must have a header row and at least one data row.' };

  const headerLine = lines[0].toLowerCase();
  const delim = headerLine.split(';').length > headerLine.split(',').length ? ';' : ',';
  const headers = headerLine.split(delim).map(h => h.trim().replace(/['"]/g, ''));

  const idIdx     = headers.findIndex(h => ['issue_id', 'issueid', 'id', 'key'].includes(h));
  const actualIdx = headers.findIndex(h => ['actual_impact', 'actualimpact', 'actual', 'outcome', 'real_impact'].includes(h));

  if (idIdx === -1 || actualIdx === -1) {
    return { outcomes: [], error: 'CSV must contain columns: issue_id (or id) and actual_impact (or actual).' };
  }

  const outcomes = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const cols = line.split(delim).map(c => c.trim().replace(/^["']|["']$/g, ''));
    const issueId = cols[idIdx];
    const actual  = parseFloat(cols[actualIdx]);
    if (!issueId) continue;
    outcomes.push({
      issueId,
      actualImpact: isNaN(actual) ? null : Math.max(0, Math.min(100, actual)),
    });
  }

  return { outcomes, error: null };
}

/**
 * Parse imported JSON into an outcome set.
 * Expects array of { issue_id | issueId, actual_impact | actualImpact }
 */
export function parseOutcomeJSON(jsonText) {
  try {
    let data = JSON.parse(jsonText);
    if (!Array.isArray(data)) {
      for (const key of ['outcomes', 'results', 'data', 'items']) {
        if (Array.isArray(data[key])) { data = data[key]; break; }
      }
    }
    if (!Array.isArray(data)) return { outcomes: [], error: 'JSON must contain an array of outcome records.' };

    const outcomes = data.map(rec => ({
      issueId:      rec.issue_id || rec.issueId || rec.id || '',
      actualImpact: rec.actual_impact != null ? parseFloat(rec.actual_impact)
                   : rec.actualImpact != null ? parseFloat(rec.actualImpact)
                   : rec.actual != null ? parseFloat(rec.actual)
                   : null,
    })).filter(o => o.issueId);

    return { outcomes, error: null };
  } catch (e) {
    return { outcomes: [], error: 'Invalid JSON: ' + e.message };
  }
}

/**
 * Merge imported actual outcomes into a snapshot's predictions, producing
 * a complete outcome set. Imported data is NOT marked as synthetic.
 */
export function buildImportedOutcomeSet(snapshot, importedOutcomes) {
  const lookupActual = new Map(importedOutcomes.map(o => [o.issueId, o.actualImpact]));

  const outcomes = snapshot.predictions.map(pred => {
    const actual = lookupActual.get(pred.issueId) ?? null;
    const delta = actual !== null ? actual - pred.predictedImpact : null;
    let outcomeType = 'insufficient-data';
    if (actual !== null) {
      if (delta >= 10) outcomeType = 'overperforming';
      else if (delta <= -10) outcomeType = 'underperforming';
      else outcomeType = 'on-target';
    }

    return {
      issueId:        pred.issueId,
      title:          pred.title,
      predictedImpact: pred.predictedImpact,
      actualImpact:   actual,
      delta,
      outcomeType,
      note: actual !== null ? '✅ Imported real-world outcome' : '⚠️ No matching outcome data found',
    };
  });

  const outcomeSet = {
    id: `outcome-import-${Date.now()}`,
    snapshotId: snapshot.id,
    snapshotLabel: snapshot.label,
    generatedAt: new Date().toISOString(),
    isSynthetic: false,
    syntheticLabel: null,
    outcomes,
  };

  const existing = loadAllOutcomeSets();
  existing.push(outcomeSet);
  try { localStorage.setItem(STORAGE_KEY_OUTCOMES, JSON.stringify(existing)); } catch (_) {}

  return outcomeSet;
}

// ── OUTCOME SET PERSISTENCE ───────────────────────────────────────────────────

export function loadAllOutcomeSets() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_OUTCOMES);
    return raw ? JSON.parse(raw) : [];
  } catch (_) {
    return [];
  }
}

export function deleteOutcomeSet(outcomeId) {
  const all = loadAllOutcomeSets().filter(o => o.id !== outcomeId);
  try { localStorage.setItem(STORAGE_KEY_OUTCOMES, JSON.stringify(all)); } catch (_) {}
}

// ── ACCURACY METRICS ──────────────────────────────────────────────────────────

/**
 * Calculate Mean Absolute Error and Root Mean Squared Error from an outcome set.
 * Only includes outcomes where actualImpact is available.
 */
export function calculateAccuracyMetrics(outcomeSet) {
  const valid = outcomeSet.outcomes.filter(o => o.actualImpact !== null && o.predictedImpact !== null);
  if (valid.length === 0) {
    return { mae: null, rmse: null, n: 0, totalItems: outcomeSet.outcomes.length, coveredPct: 0 };
  }

  let sumAbsErr = 0;
  let sumSqErr  = 0;
  for (const o of valid) {
    const err = o.actualImpact - o.predictedImpact;
    sumAbsErr += Math.abs(err);
    sumSqErr  += err * err;
  }

  const mae  = sumAbsErr / valid.length;
  const rmse = Math.sqrt(sumSqErr / valid.length);

  const overperforming  = valid.filter(o => o.outcomeType === 'overperforming').length;
  const underperforming = valid.filter(o => o.outcomeType === 'underperforming').length;
  const onTarget        = valid.filter(o => o.outcomeType === 'on-target').length;
  const insufficient    = outcomeSet.outcomes.filter(o => o.outcomeType === 'insufficient-data').length;

  return {
    mae:  Math.round(mae * 100) / 100,
    rmse: Math.round(rmse * 100) / 100,
    n: valid.length,
    totalItems: outcomeSet.outcomes.length,
    coveredPct: Math.round((valid.length / outcomeSet.outcomes.length) * 100),
    overperforming,
    underperforming,
    onTarget,
    insufficient,
  };
}

// ── EXPORT ────────────────────────────────────────────────────────────────────

export function exportEvaluationCSV(outcomeSet, metrics) {
  const headers = [
    'Issue ID', 'Title', 'Predicted Impact', 'Actual Impact',
    'Delta', 'Outcome Type', 'Note'
  ];

  const esc = v => {
    const s = v === null || v === undefined ? '' : String(v);
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const rows = outcomeSet.outcomes.map(o => [
    o.issueId, o.title, o.predictedImpact,
    o.actualImpact ?? '', o.delta ?? '', o.outcomeType, o.note
  ].map(esc).join(','));

  // Append summary footer
  rows.push('');
  rows.push(`MAE,${metrics.mae ?? 'N/A'}`);
  rows.push(`RMSE,${metrics.rmse ?? 'N/A'}`);
  rows.push(`Items with Outcomes,${metrics.n}/${metrics.totalItems}`);
  rows.push(`Is Synthetic,${outcomeSet.isSynthetic ? 'YES' : 'NO'}`);

  return [headers.join(','), ...rows].join('\n');
}

// ── UTILITY HELPERS ───────────────────────────────────────────────────────────

function hashStr(str) {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function seededRandom(seed) {
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

function gaussianNoise(u, stdDev) {
  // Box-Muller approximation using a single uniform
  const u1 = Math.max(0.0001, u);
  const u2 = seededRandom(u * 9999 + 42);
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return z * stdDev;
}
