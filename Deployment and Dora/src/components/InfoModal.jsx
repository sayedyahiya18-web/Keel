import { Icons } from './Icons';

export default function InfoModal({ info, onClose }) {
  if (!info) return null;

  return (
    <div className="upload-modal-overlay" onClick={onClose}>
      <div className="upload-modal" onClick={e => e.stopPropagation()} style={{ width: 560, maxHeight: '85vh', overflowY: 'auto' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, borderBottom: '1px solid var(--border)', paddingBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8, background: 'rgba(99,102,241,0.2)',
              color: '#818cf8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700
            }}>
              ℹ️
            </div>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: 'white' }}>{info.title}</h3>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Non-Technical Explanation & Log File Evidence</span>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 18 }}
          >
            ✕
          </button>
        </div>

        {/* Section 1: Simple Explanation for Non-PMs */}
        <div style={{
          background: 'rgba(15,23,42,0.6)', padding: 14, borderRadius: 8,
          border: '1px solid var(--border)', marginBottom: 14
        }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#818cf8', textTransform: 'uppercase', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
            💡 What is this? (Simple Explanation)
          </div>
          <p style={{ fontSize: 12, color: 'white', lineHeight: 1.6, fontWeight: 400 }}>
            {info.explanation}
          </p>
        </div>

        {/* Section 2: Current Status & Metric Summary */}
        <div style={{
          background: 'var(--bg-card2)', padding: 12, borderRadius: 8,
          border: '1px solid var(--border)', marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }}>
          <div>
            <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block' }}>CURRENT VALUE</span>
            <span style={{ fontSize: 18, fontWeight: 800, color: '#38bdf8' }}>{info.currentValue || 'N/A'}</span>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block' }}>PERFORMANCE RATING</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--green)', background: 'rgba(34,197,94,0.15)', padding: '2px 8px', borderRadius: 4 }}>
              {info.status || 'Verified'}
            </span>
          </div>
        </div>

        {/* Section 3: File Evidence & Raw Verification */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#a78bfa', textTransform: 'uppercase', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
            📁 Log File Evidence (Verification Source)
          </div>
          <div style={{
            background: '#090d14', padding: 12, borderRadius: 8, border: '1px solid var(--border)',
            fontFamily: 'monospace', fontSize: 11, color: '#cbd5e1', lineHeight: 1.6, overflowX: 'auto'
          }}>
            <div style={{ color: '#818cf8', fontWeight: 600, marginBottom: 4 }}>
              # Source File: {info.evidenceFile || 'active_workspace_deployments.log'}
            </div>
            {info.evidenceLines && info.evidenceLines.map((line, idx) => (
              <div key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '3px 0' }}>
                {line}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          <button className="btn-upload" onClick={onClose}>Got it</button>
        </div>
      </div>
    </div>
  );
}
