import { useState, useCallback } from 'react';
import { useData, defaultData } from '../DataContext';

function parseCSVDeployments(csvText) {
  const lines = csvText.trim().split('\n');
  if (lines.length < 2) return null;
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/\s+/g, '_'));
  const rows = lines.slice(1).map(line => {
    const vals = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    const obj = {};
    headers.forEach((h, i) => { obj[h] = vals[i] || ''; });
    return obj;
  });
  return rows;
}

function parseJSONData(jsonText) {
  try {
    return JSON.parse(jsonText);
  } catch {
    return null;
  }
}

export default function UploadModal({ onClose }) {
  const { loadData, loadDefault } = useData();
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');

  const processFile = useCallback((file) => {
    if (!file) return;
    setFileName(file.name);
    setError('');
    setUploading(true);
    setProgress(0);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      let interval = setInterval(() => {
        setProgress(p => {
          if (p >= 90) { clearInterval(interval); return 90; }
          return p + 15;
        });
      }, 120);

      setTimeout(() => {
        clearInterval(interval);
        setProgress(100);
        let parsed = null;

        if (file.name.endsWith('.json')) {
          const json = parseJSONData(text);
          if (json) parsed = json;
        } else if (file.name.endsWith('.csv')) {
          const rows = parseCSVDeployments(text);
          if (rows) {
            // Map CSV rows to deployments format
            parsed = {
              deployments: rows.map((r, i) => ({
                id: r.id || r.deployment_id || (1200 + i),
                commit: r.commit || r.commit_hash || r.sha?.slice(0, 7) || 'unknown',
                branch: r.branch || r.branch_name || 'main',
                environment: r.environment || r.env || 'Production',
                triggeredBy: r.triggered_by || r.author || r.user || 'user',
                status: r.status || 'Success',
                duration: r.duration || r.time_taken || '10m',
                time: r.time || r.timestamp || r.created_at || 'Oct 10',
              }))
            };
          }
        }

        if (parsed) {
          // Merge with defaults for missing keys
          loadData({ ...defaultData, ...parsed });
          setTimeout(() => onClose(), 500);
        } else {
          setError('Could not parse file. Please check the format.');
          setUploading(false);
          setProgress(0);
        }
      }, 800);
    };
    reader.readAsText(file);
  }, [loadData, onClose]);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const handleFileInput = (e) => {
    const file = e.target.files[0];
    if (file) processFile(file);
  };

  return (
    <div className="upload-modal-overlay" onClick={onClose}>
      <div className="upload-modal" onClick={e => e.stopPropagation()}>
        <div className="upload-modal-title">📤 Upload Deployment Data</div>
        <div className="upload-modal-sub">
          Upload your deployment data to populate the DORA dashboard. Supported formats: JSON, CSV.
        </div>

        <div
          className={`upload-drop-zone${dragOver ? ' drag-over' : ''}`}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => document.getElementById('file-input').click()}
        >
          <div className="upload-icon">📁</div>
          <div className="upload-text">Drop your file here or click to browse</div>
          <div className="upload-hint">Supports JSON and CSV formats</div>
          <input
            id="file-input"
            type="file"
            accept=".json,.csv"
            style={{ display: 'none' }}
            onChange={handleFileInput}
          />
        </div>

        <div className="upload-formats">
          <span className="format-badge">JSON</span>
          <span className="format-badge">CSV</span>
        </div>

        {uploading && (
          <div className="upload-progress">
            <div className="progress-file">📄 {fileName}</div>
            <div className="progress-bar-track">
              <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
              {progress < 100 ? 'Processing...' : '✅ Complete'}
            </div>
          </div>
        )}

        {error && (
          <div style={{ marginTop: 10, padding: '8px 12px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 6, fontSize: 12, color: '#f87171' }}>
            ⚠️ {error}
          </div>
        )}

        <div style={{ marginTop: 14, padding: '10px 12px', background: 'rgba(15,23,42,0.4)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 11, color: 'var(--text-muted)' }}>
          <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>Expected JSON format:</div>
          <pre style={{ fontSize: 10, color: 'var(--text-muted)', overflow: 'auto', fontFamily: 'monospace' }}>{`{
  "deployments": [...],
  "metrics": { "deploymentFrequency": {...} },
  "doraTrends": { "labels": [...], ... }
}`}</pre>
        </div>

        <div className="upload-actions">
          <button className="btn-cancel" onClick={onClose}>Cancel</button>
          <button className="btn-upload" onClick={loadDefault}>Use Sample Data</button>
        </div>
      </div>
    </div>
  );
}
