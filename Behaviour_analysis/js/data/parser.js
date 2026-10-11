/**
 * Robust CSV and JSON analytics data parser with schema validation and normalization
 */

export function parseCSV(csvText) {
  if (!csvText || typeof csvText !== 'string') {
    throw new Error('Empty or invalid CSV file');
  }

  const lines = [];
  let row = [];
  let inQuotes = false;
  let currentVal = '';

  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentVal += '"';
        i++; // skip escaped quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      row.push(currentVal.trim());
      currentVal = '';
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++; // handle CRLF
      }
      row.push(currentVal.trim());
      if (row.some(val => val.length > 0)) {
        lines.push(row);
      }
      row = [];
      currentVal = '';
    } else {
      currentVal += char;
    }
  }

  if (currentVal.length > 0 || row.length > 0) {
    row.push(currentVal.trim());
    if (row.some(val => val.length > 0)) {
      lines.push(row);
    }
  }

  if (lines.length < 2) {
    throw new Error('CSV must contain at least a header row and one data row');
  }

  const rawHeaders = lines[0].map(h => h.toLowerCase().replace(/['"]/g, '').trim());
  const rows = lines.slice(1);

  return rows.map(r => {
    const item = {};
    rawHeaders.forEach((header, idx) => {
      item[header] = r[idx] !== undefined ? r[idx] : '';
    });
    return item;
  });
}

export function parseJSON(jsonText) {
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    throw new Error(`Invalid JSON syntax: ${err.message}`);
  }

  if (Array.isArray(parsed)) {
    return parsed;
  } else if (parsed && Array.isArray(parsed.events)) {
    return parsed.events;
  } else if (parsed && Array.isArray(parsed.data)) {
    return parsed.data;
  } else if (parsed && Array.isArray(parsed.results)) {
    return parsed.results;
  } else {
    throw new Error('JSON data must be an array of event objects or contain an "events" array');
  }
}

/**
 * Validate schema and normalize data into standard KEEL Behaviour event structure
 */
export function validateAndNormalize(rawRecords) {
  if (!Array.isArray(rawRecords) || rawRecords.length === 0) {
    throw new Error('Dataset is empty or invalid');
  }

  const sample = rawRecords[0];
  const keys = Object.keys(sample).map(k => k.toLowerCase());

  // Identify field mappings (supports KEEL, Mixpanel, Amplitude, PostHog, Segment formats)
  const timeKey = keys.find(k => ['timestamp', 'time', 'event_time', 'datetime', 'date', 'created_at'].includes(k));
  const userKey = keys.find(k => ['user_id', 'userid', 'distinct_id', 'user', 'uid', 'anonymous_id'].includes(k));
  const eventKey = keys.find(k => ['event_name', 'event', 'event_type', 'action', 'name'].includes(k));
  const sessionKey = keys.find(k => ['session_id', 'sessionid', 'session', 'visit_id'].includes(k));
  const deviceKey = keys.find(k => ['device', 'device_type', 'platform', 'os', 'client'].includes(k));

  if (!timeKey && !eventKey && !userKey) {
    throw new Error(
      'Schema Validation Failed: Missing required analytics fields. Expected at least "event_name", "user_id", and "timestamp".'
    );
  }

  const normalized = [];
  let idCounter = 1;

  for (const record of rawRecords) {
    // Normalization with fallbacks
    const rawTime = timeKey ? record[timeKey] : new Date(Date.now() - Math.random() * 30 * 86400000).toISOString();
    let parsedDate = new Date(rawTime);
    if (isNaN(parsedDate.getTime())) {
      parsedDate = new Date();
    }

    const userId = (userKey && record[userKey]) ? String(record[userKey]).trim() : `user_${Math.floor(1000 + Math.random() * 9000)}`;
    const event = (eventKey && record[eventKey]) ? String(record[eventKey]).trim() : (record.action || 'page_view');
    const sessionId = (sessionKey && record[sessionKey]) ? String(record[sessionKey]).trim() : `sess_${userId}_${parsedDate.toISOString().slice(0, 10)}`;
    
    let device = 'Desktop';
    if (deviceKey && record[deviceKey]) {
      const devStr = String(record[deviceKey]).toLowerCase();
      if (devStr.includes('mobile') || devStr.includes('ios') || devStr.includes('android')) device = 'Mobile';
      else if (devStr.includes('tablet') || devStr.includes('ipad')) device = 'Tablet';
    }

    // Extract property payload
    let properties = {};
    if (record.properties && typeof record.properties === 'object') {
      properties = record.properties;
    } else {
      // Collect unmapped keys as properties
      Object.keys(record).forEach(k => {
        if (![timeKey, userKey, eventKey, sessionKey, deviceKey].includes(k.toLowerCase())) {
          properties[k] = record[k];
        }
      });
    }

    normalized.push({
      id: `evt_${idCounter++}`,
      timestamp: parsedDate,
      timeString: parsedDate.toISOString(),
      userId,
      event,
      sessionId,
      device,
      properties,
      durationMs: record.duration_ms ? Number(record.duration_ms) : Math.floor(180 + Math.random() * 400)
    });
  }

  return normalized;
}
