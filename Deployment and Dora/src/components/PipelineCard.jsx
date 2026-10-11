import { useState, useEffect } from 'react';
import { useData } from '../DataContext';
import InfoModal from './InfoModal';

const STAGE_ICONS = {
  'Code Push': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 00-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0020 4.77 5.07 5.07 0 0019.91 1S18.73.65 16 2.48a13.38 13.38 0 00-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 005 4.77a5.44 5.44 0 00-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 009 18.13V22"/>
    </svg>
  ),
  'Build': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
    </svg>
  ),
  'Test': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  'Security Scan': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    </svg>
  ),
  'Deploy': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/>
    </svg>
  ),
};

const STAGE_COLORS = {
  success: { border: 'rgba(34,197,94,0.5)', bg: 'rgba(34,197,94,0.08)', color: '#22c55e' },
  running: { border: 'rgba(99,102,241,0.6)', bg: 'rgba(99,102,241,0.1)', color: '#818cf8' },
  pending: { border: 'rgba(30,45,69,0.8)', bg: 'rgba(30,41,59,0.4)', color: '#64748b' },
  failed: { border: 'rgba(239,68,68,0.5)', bg: 'rgba(239,68,68,0.08)', color: '#ef4444' },
};

const SAMPLE_LOGS = {
  'Code Push': `[00:01] Git repository fetched: origin/main\n[00:02] Commit: 9f81a2e "feat: optimize bundle split"\n[00:03] Author: Sharad <sharad@dev.co>\n[00:04] Checked out SHA 9f81a2e successfully.`,
  'Build': `[00:05] Running Vite Build (v8.3.4)\n[00:08] Compiling modules...\n[00:15] Transform 142 modules\n[00:22] dist/index.html   0.45 kB\n[00:23] dist/assets/index.js   248.12 kB gzip: 72.4 kB\n[00:24] Build completed in 3m 22s.`,
  'Test': `[00:25] Executing Vitest test suite...\n[00:30] PASS src/components/__tests__/DoraSection.test.jsx\n[00:35] PASS src/components/__tests__/DeploymentsTable.test.jsx\n[00:40] PASS src/utils/__tests__/metrics.test.js\n[00:45] 18 tests passed (100%). Time: 6m 10s.`,
  'Security Scan': `[00:46] Running Snyk vulnerability scanner...\n[00:48] Scanning 42 dependencies...\n[00:52] 0 High, 0 Medium, 0 Low vulnerabilities found.\n[00:55] Security compliance check passed!`,
  'Deploy': `[00:56] Provisioning Docker container on AWS ECS cluster...\n[00:58] Healthcheck ping: HTTP 200 OK\n[01:02] Traffic switched to version 9f81a2e.\n[01:05] Deployment to Production completed successfully.`,
};

export default function PipelineCard() {
  const { data, addDeployment, addNotification } = useData();
  const { pipeline } = data;
  const [isRunning, setIsRunning] = useState(false);
  const [currentStageIdx, setCurrentStageIdx] = useState(-1);
  const [stagesState, setStagesState] = useState(pipeline.stages);
  const [showLogsModal, setShowLogsModal] = useState(false);
  const [selectedLogStage, setSelectedLogStage] = useState('Code Push');
  const [activeInfo, setActiveInfo] = useState(null);

  useEffect(() => {
    setStagesState(pipeline.stages);
  }, [pipeline.stages]);

  const handlePipelineInfo = () => {
    setActiveInfo({
      title: 'CI/CD Deployment Pipeline',
      explanation: 'The Deployment Pipeline represents the sequence of automated checks code must pass before reaching users: Code Push -> Build -> Test -> Security Scan -> Deploy. Passing all stages ensures zero-downtime releases.',
      currentValue: `Branch: ${pipeline.branch} (${pipeline.status})`,
      status: '5/5 Stages Active',
      evidenceFile: 'github_actions_pipeline.yml',
      evidenceLines: stagesState.map((st, i) => `[STAGE ${i+1}] ${st.name}: status=${st.status.toUpperCase()} execution_time=${st.time}`)
    });
  };

  const handleRunPipeline = () => {
    if (isRunning) return;
    setIsRunning(true);
    setCurrentStageIdx(0);

    const initial = pipeline.stages.map((st, i) => ({
      ...st,
      status: i === 0 ? 'running' : 'pending',
      time: i === 0 ? 'Running...' : '—'
    }));
    setStagesState(initial);

    let stageIdx = 0;
    const interval = setInterval(() => {
      stageIdx++;
      if (stageIdx < initial.length) {
        setCurrentStageIdx(stageIdx);
        setStagesState(prev => prev.map((st, i) => {
          if (i < stageIdx) return { ...st, status: 'success', time: st.time === 'Running...' ? '1m 20s' : st.time };
          if (i === stageIdx) return { ...st, status: 'running', time: 'Running...' };
          return { ...st, status: 'pending', time: '—' };
        }));
      } else {
        clearInterval(interval);
        setStagesState(pipeline.stages.map(s => ({ ...s, status: 'success' })));
        setIsRunning(false);
        setCurrentStageIdx(-1);

        const newSha = Math.random().toString(36).substring(2, 9);
        addDeployment({
          commit: newSha,
          branch: 'main',
          environment: 'Production',
          triggeredBy: 'sharad',
          status: 'Success',
          duration: '4m 12s',
        });
        addNotification({
          type: 'success',
          title: 'Pipeline Executed',
          desc: `New build ${newSha} deployed successfully to Production!`,
        });
      }
    }, 1200);
  };

  return (
    <div className="pipeline-card">
      <div className="card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="card-title">Deployment Pipeline</span>
          <button
            onClick={handlePipelineInfo}
            style={{
              background: 'rgba(99,102,241,0.15)',
              border: '1px solid rgba(99,102,241,0.3)',
              color: '#818cf8',
              borderRadius: '50%',
              width: 20,
              height: 20,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 11,
              cursor: 'pointer',
              padding: 0,
              lineHeight: 1
            }}
            title="Click for non-PM explanation & file evidence"
          >
            ℹ️
          </button>
          {isRunning && (
            <span style={{ fontSize: 11, background: 'rgba(99,102,241,0.15)', color: '#818cf8', padding: '2px 8px', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#818cf8', animation: 'pulse 1s infinite' }} />
              Executing live stage {currentStageIdx + 1}/5
            </span>
          )}
        </div>
        <div className="card-actions">
          <span className="badge badge-default">{pipeline.branch}</span>
          <span className={`badge ${isRunning ? 'badge-warning' : 'badge-success'}`}>
            {isRunning ? 'Running' : pipeline.status}
          </span>
          <button
            className="btn-sm"
            onClick={() => setShowLogsModal(true)}
            style={{ cursor: 'pointer' }}
          >
            📋 Live Logs
          </button>
          <button
            className="btn-sm"
            onClick={handleRunPipeline}
            disabled={isRunning}
            style={{
              background: isRunning ? 'var(--border)' : 'linear-gradient(135deg, #4f46e5, #7c3aed)',
              color: 'white', border: 'none', cursor: isRunning ? 'not-allowed' : 'pointer', fontWeight: 600
            }}
          >
            {isRunning ? '⏳ Running...' : '▶ Run Pipeline'}
          </button>
        </div>
      </div>

      <div className="pipeline-stages">
        {stagesState.map((stage, i) => {
          const sc = STAGE_COLORS[stage.status] || STAGE_COLORS.pending;
          return (
            <div key={stage.name} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div
                className="pipeline-stage"
                onClick={() => { setSelectedLogStage(stage.name); setShowLogsModal(true); }}
                style={{ cursor: 'pointer' }}
                title="Click to view stage log"
              >
                <div
                  className="stage-icon"
                  style={{
                    borderColor: sc.border,
                    background: sc.bg,
                    color: sc.color,
                    boxShadow: stage.status === 'running' ? '0 0 12px rgba(99,102,241,0.5)' : 'none',
                    transform: stage.status === 'running' ? 'scale(1.08)' : 'scale(1)',
                    transition: 'all 0.3s'
                  }}
                >
                  {STAGE_ICONS[stage.name]}
                </div>
                <div className="stage-name">{stage.name}</div>
                <div className="stage-time">{stage.time}</div>
              </div>
              {i < stagesState.length - 1 && (
                <div className="pipeline-arrow" style={{ marginBottom: 22 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={i < currentStageIdx ? '#818cf8' : 'currentColor'} strokeWidth="2" strokeLinecap="round">
                    <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
                  </svg>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Live Logs Modal */}
      {showLogsModal && (
        <div className="upload-modal-overlay" onClick={() => setShowLogsModal(false)}>
          <div
            className="upload-modal"
            onClick={e => e.stopPropagation()}
            style={{ width: 620, maxWidth: '90vw' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: 'white' }}>📋 Pipeline Stage Logs</h3>
                <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>Real-time execution log output for branch main</p>
              </div>
              <button
                onClick={() => setShowLogsModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 18 }}
              >
                ✕
              </button>
            </div>

            {/* Stage tabs */}
            <div style={{ display: 'flex', gap: 6, borderBottom: '1px solid var(--border)', paddingBottom: 8, marginBottom: 12, overflowX: 'auto' }}>
              {stagesState.map(st => (
                <button
                  key={st.name}
                  onClick={() => setSelectedLogStage(st.name)}
                  style={{
                    padding: '4px 10px', borderRadius: 6, fontSize: 11, cursor: 'pointer',
                    background: selectedLogStage === st.name ? 'rgba(79,70,229,0.2)' : 'rgba(30,41,59,0.5)',
                    color: selectedLogStage === st.name ? 'white' : 'var(--text-secondary)',
                    border: selectedLogStage === st.name ? '1px solid var(--accent-indigo)' : '1px solid var(--border)',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {st.name}
                </button>
              ))}
            </div>

            {/* Console Log Output */}
            <div style={{
              background: '#090d14', border: '1px solid var(--border)', borderRadius: 8,
              padding: 14, fontFamily: 'monospace', fontSize: 11, color: '#a7f3d0',
              maxHeight: 260, overflowY: 'auto', whiteSpace: 'pre-wrap', lineHeight: 1.6
            }}>
              {SAMPLE_LOGS[selectedLogStage] || 'No logs available for this stage.'}
            </div>

            <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                className="btn-cancel"
                onClick={() => {
                  navigator.clipboard.writeText(SAMPLE_LOGS[selectedLogStage] || '');
                  alert('Logs copied to clipboard!');
                }}
              >
                📄 Copy Logs
              </button>
              <button className="btn-upload" onClick={() => setShowLogsModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {activeInfo && (
        <InfoModal info={activeInfo} onClose={() => setActiveInfo(null)} />
      )}
    </div>
  );
}

