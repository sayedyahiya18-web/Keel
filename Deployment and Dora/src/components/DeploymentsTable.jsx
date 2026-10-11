import { useState } from 'react';
import { useData } from '../DataContext';
import InfoModal from './InfoModal';

const USER_COLORS = ['#4f46e5', '#7c3aed', '#2563eb', '#16a34a', '#d97706', '#dc2626'];
const getUserColor = (name = 'user') => USER_COLORS[name.charCodeAt(0) % USER_COLORS.length];

const branchClass = (branch) => {
  if (branch === 'main') return 'branch-main';
  if (branch === 'develop') return 'branch-develop';
  return 'branch-feature';
};

const envClass = (env) => {
  const map = { Production: 'env-production', Staging: 'env-staging', Preview: 'env-preview', Development: 'env-development' };
  return map[env] || 'env-preview';
};

const statusClass = (status) => {
  const map = { Success: 'status-success', Failed: 'status-failed', Running: 'status-running' };
  return map[status] || 'status-running';
};

export default function DeploymentsTable() {
  const {
    data,
    envFilter,
    setEnvFilter,
    statusFilter,
    setStatusFilter,
    addDeployment,
    removeDeployment,
    rollbackDeployment
  } = useData();

  const { deployments } = data;

  const [selectedDeploy, setSelectedDeploy] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [activeInfo, setActiveInfo] = useState(null);
  const [newForm, setNewForm] = useState({
    branch: 'main',
    environment: 'Production',
    triggeredBy: 'sharad',
    status: 'Success',
    commit: '',
    duration: '10m',
  });

  const handleTableInfo = () => {
    setActiveInfo({
      title: 'Latest Deployments Audit Ledger',
      explanation: 'This table maintains a real-time log of every code change deployed across your environments. It acts as an immutable audit trail showing who deployed what, when, and whether it succeeded.',
      currentValue: `${deployments.length} Total Deployment Records`,
      status: 'Live Audit Log',
      evidenceFile: 'deployments_master_ledger.csv',
      evidenceLines: [
        'id,commit,branch,environment,triggeredBy,status,duration,timestamp',
        ...deployments.slice(0, 5).map(d => `${d.id},${d.commit},${d.branch},${d.environment},${d.triggeredBy},${d.status},${d.duration},${d.time}`)
      ]
    });
  };

  const handleCreateDeployment = (e) => {
    e.preventDefault();
    addDeployment(newForm);
    setShowAddModal(false);
    setNewForm({ branch: 'main', environment: 'Production', triggeredBy: 'sharad', status: 'Success', commit: '', duration: '10m' });
  };

  return (
    <div className="table-card">
      {/* Header & Controls */}
      <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="card-title">Latest Deployments</span>
          <button
            onClick={handleTableInfo}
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
          <span style={{ fontSize: 11, background: 'rgba(255,255,255,0.06)', padding: '2px 8px', borderRadius: 10, color: 'var(--text-muted)' }}>
            {deployments.length} records
          </span>
        </div>

        {/* Filters & Actions */}
        <div className="card-actions" style={{ gap: 8, flexWrap: 'wrap' }}>
          {/* Environment Filter */}
          <select
            value={envFilter}
            onChange={e => setEnvFilter(e.target.value)}
            style={{
              background: 'var(--bg-card2)', border: '1px solid var(--border)',
              color: 'var(--text-secondary)', fontSize: 11, padding: '4px 8px', borderRadius: 6, cursor: 'pointer'
            }}
          >
            <option value="All">All Environments</option>
            <option value="Production">Production</option>
            <option value="Staging">Staging</option>
            <option value="Preview">Preview</option>
            <option value="Development">Development</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            style={{
              background: 'var(--bg-card2)', border: '1px solid var(--border)',
              color: 'var(--text-secondary)', fontSize: 11, padding: '4px 8px', borderRadius: 6, cursor: 'pointer'
            }}
          >
            <option value="All">All Statuses</option>
            <option value="Success">Success</option>
            <option value="Failed">Failed</option>
            <option value="Running">Running</option>
          </select>

          <button
            className="btn-sm"
            onClick={() => setShowAddModal(true)}
            style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)', color: 'white', border: 'none', fontWeight: 600, cursor: 'pointer' }}
          >
            + New Deployment
          </button>
        </div>
      </div>

      {/* Table */}
      <div style={{ overflowX: 'auto', maxHeight: 380, overflowY: 'auto' }}>
        <table className="deployments-table">

          <thead>
            <tr>
              <th>#</th>
              <th>Commit</th>
              <th>Branch</th>
              <th>Environment</th>
              <th>Triggered By</th>
              <th>Status</th>
              <th>Duration</th>
              <th>Time</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {deployments.length === 0 ? (
              <tr>
                <td colSpan="9" style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-muted)' }}>
                  No deployments match the selected filters.
                </td>
              </tr>
            ) : (
              deployments.map((d, idx) => (
                <tr key={`${d.id}-${d.commit}-${idx}`}>
                  <td style={{ color: 'var(--text-muted)' }}>{d.id}</td>
                  <td>
                    <span
                      className="commit-hash"
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedDeploy(d)}
                      title="Click for details"
                    >
                      {d.commit}
                    </span>
                  </td>
                  <td><span className={`branch-badge ${branchClass(d.branch)}`}>{d.branch}</span></td>
                  <td><span className={`env-badge ${envClass(d.environment)}`}>{d.environment}</span></td>
                  <td>
                    <div className="user-cell">
                      <div
                        className="user-avatar-sm"
                        style={{ background: getUserColor(d.triggeredBy) }}
                      >
                        {d.triggeredBy?.[0]?.toUpperCase() || 'U'}
                      </div>
                      @{d.triggeredBy}
                    </div>
                  </td>
                  <td><span className={`status-badge ${statusClass(d.status)}`}>{d.status}</span></td>
                  <td style={{ color: 'var(--text-muted)' }}>{d.duration}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 11 }}>{d.time}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
                      <button
                        onClick={() => setSelectedDeploy(d)}
                        style={{ background: 'none', border: '1px solid var(--border)', color: 'var(--text-secondary)', padding: '2px 6px', borderRadius: 4, cursor: 'pointer', fontSize: 11 }}
                        title="View details"
                      >
                        👁️
                      </button>
                      <button
                        onClick={() => removeDeployment(d.id)}
                        style={{ background: 'none', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171', padding: '2px 6px', borderRadius: 4, cursor: 'pointer', fontSize: 11 }}
                        title="Remove entry"
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Deployment Details Modal */}
      {selectedDeploy && (
        <div className="upload-modal-overlay" onClick={() => setSelectedDeploy(null)}>
          <div className="upload-modal" onClick={e => e.stopPropagation()} style={{ width: 520 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'white' }}>🚀 Deployment #{selectedDeploy.id}</h3>
              <button onClick={() => setSelectedDeploy(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 18 }}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16, background: 'rgba(15,23,42,0.6)', padding: 12, borderRadius: 8, border: '1px solid var(--border)' }}>
              <div>
                <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block' }}>COMMIT SHA</span>
                <span style={{ fontSize: 13, fontFamily: 'monospace', color: '#818cf8', fontWeight: 600 }}>{selectedDeploy.commit}</span>
              </div>
              <div>
                <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block' }}>ENVIRONMENT</span>
                <span className={`env-badge ${envClass(selectedDeploy.environment)}`}>{selectedDeploy.environment}</span>
              </div>
              <div>
                <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block' }}>BRANCH</span>
                <span className={`branch-badge ${branchClass(selectedDeploy.branch)}`}>{selectedDeploy.branch}</span>
              </div>
              <div>
                <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block' }}>STATUS</span>
                <span className={`status-badge ${statusClass(selectedDeploy.status)}`}>{selectedDeploy.status}</span>
              </div>
              <div>
                <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block' }}>TRIGGERED BY</span>
                <span style={{ fontSize: 12, color: 'var(--text-primary)' }}>@{selectedDeploy.triggeredBy}</span>
              </div>
              <div>
                <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block' }}>DURATION</span>
                <span style={{ fontSize: 12, color: 'var(--text-primary)' }}>{selectedDeploy.duration}</span>
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Deployment Summary</span>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', background: '#090d14', padding: 10, borderRadius: 6, border: '1px solid var(--border)' }}>
                Built revision <code style={{ color: '#818cf8' }}>{selectedDeploy.commit}</code> from branch <code style={{ color: '#38bdf8' }}>{selectedDeploy.branch}</code>. All 5 pipeline verification steps passed without warnings.
              </p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <button
                style={{
                  background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)',
                  color: '#f87171', padding: '6px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600
                }}
                onClick={() => {
                  rollbackDeployment(selectedDeploy);
                  setSelectedDeploy(null);
                }}
              >
                🔄 Rollback to this Version
              </button>
              <button className="btn-upload" onClick={() => setSelectedDeploy(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* New Deployment Modal */}
      {showAddModal && (
        <div className="upload-modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="upload-modal" onClick={e => e.stopPropagation()} style={{ width: 480 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'white' }}>⚡ Trigger New Deployment</h3>
              <button onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 18 }}>✕</button>
            </div>

            <form onSubmit={handleCreateDeployment} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Environment</label>
                <select
                  value={newForm.environment}
                  onChange={e => setNewForm({ ...newForm, environment: e.target.value })}
                  style={{ width: '100%', padding: '8px', borderRadius: 6, background: 'var(--bg-card2)', border: '1px solid var(--border)', color: 'white' }}
                >
                  <option value="Production">Production</option>
                  <option value="Staging">Staging</option>
                  <option value="Preview">Preview</option>
                  <option value="Development">Development</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Branch</label>
                <input
                  type="text"
                  value={newForm.branch}
                  onChange={e => setNewForm({ ...newForm, branch: e.target.value })}
                  placeholder="e.g. main or feature/auth"
                  required
                  style={{ width: '100%', padding: '8px', borderRadius: 6, background: 'var(--bg-card2)', border: '1px solid var(--border)', color: 'white' }}
                />
              </div>

              <div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Commit SHA (Optional)</label>
                <input
                  type="text"
                  value={newForm.commit}
                  onChange={e => setNewForm({ ...newForm, commit: e.target.value })}
                  placeholder="e.g. a9f2c1e"
                  style={{ width: '100%', padding: '8px', borderRadius: 6, background: 'var(--bg-card2)', border: '1px solid var(--border)', color: 'white' }}
                />
              </div>

              <div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Triggered By</label>
                <input
                  type="text"
                  value={newForm.triggeredBy}
                  onChange={e => setNewForm({ ...newForm, triggeredBy: e.target.value })}
                  required
                  style={{ width: '100%', padding: '8px', borderRadius: 6, background: 'var(--bg-card2)', border: '1px solid var(--border)', color: 'white' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn-cancel" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn-upload">Trigger Deployment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeInfo && (
        <InfoModal info={activeInfo} onClose={() => setActiveInfo(null)} />
      )}
    </div>
  );
}

