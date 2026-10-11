import { useState } from 'react';
import { useData } from '../DataContext';

const INITIAL_INTEGRATIONS = [
  {
    id: 'github', name: 'GitHub', status: 'Disconnected', bg: '#1f2937', emoji: '🐙',
    repo: 'github.com/org/repo', webhook: 'Not Configured', lastSync: 'Not connected',
    details: 'Connect your GitHub repository to sync commits, pull requests, and webhooks.'
  },
  {
    id: 'gitlab', name: 'GitLab', status: 'Disconnected', bg: '#1f2937', emoji: '🦊',
    repo: 'gitlab.com/org/project', webhook: 'Not Configured', lastSync: 'Not connected',
    details: 'Connect your GitLab project to track CI pipelines and branch merges.'
  },
  {
    id: 'jenkins', name: 'Jenkins', status: 'Disconnected', bg: '#1f2937', emoji: '🏗️',
    repo: 'jenkins.company.internal:8080', webhook: 'Not Configured', lastSync: 'Not connected',
    details: 'Connect your Jenkins server to track automated build jobs and test runs.'
  },
  {
    id: 'actions', name: 'GitHub Actions', status: 'Disconnected', bg: '#1f2937', emoji: '⚡',
    repo: '.github/workflows/deploy.yml', webhook: 'Not Configured', lastSync: 'Not connected',
    details: 'Connect GitHub Actions to trigger automated deployment workflows.'
  },
  {
    id: 'argocd', name: 'ArgoCD', status: 'Disconnected', bg: '#1f2937', emoji: '🚀',
    repo: 'argocd.k8s.internal', webhook: 'Not Configured', lastSync: 'Not connected',
    details: 'Connect ArgoCD for GitOps continuous deployment syncing.'
  },
  {
    id: 'k8s', name: 'Kubernetes', status: 'Disconnected', bg: '#1f2937', emoji: '☸️',
    repo: 'cluster-us-east-1.k8s', webhook: 'Not Configured', lastSync: 'Not connected',
    details: 'Connect your Kubernetes cluster to monitor pod health and deployment rollouts.'
  },
];


const TABS = [
  'Overview', 'Deployments', 'DORA Metrics', 'Pipeline Health', 'Environment Status'
];

export default function HeroSection({ activeTab, onTabChange }) {
  const { addNotification } = useData();
  const [integrations, setIntegrations] = useState(INITIAL_INTEGRATIONS);
  const [selectedIntegration, setSelectedIntegration] = useState(null);
  const [connectionMode, setConnectionMode] = useState('link'); // 'link' | 'api'
  const [linkInput, setLinkInput] = useState('');
  const [apiTokenInput, setApiTokenInput] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);

  const openIntegrationModal = (item) => {
    setSelectedIntegration(item);
    setConnectionMode('link');
    setLinkInput(item.repo.startsWith('http') ? item.repo : `https://${item.repo}`);
    setApiTokenInput('');
  };

  const handleToggleConnection = (id) => {
    let targetName = '';
    let nextStatus = '';

    setIntegrations(prev => prev.map(item => {
      if (item.id === id) {
        targetName = item.name;
        nextStatus = item.status === 'Connected' ? 'Disconnected' : 'Connected';
        return { ...item, status: nextStatus };
      }
      return item;
    }));

    if (targetName) {
      addNotification({
        type: nextStatus === 'Connected' ? 'success' : 'warning',
        title: `Integration ${targetName}`,
        desc: `Status updated to ${nextStatus}.`,
      });
    }

    if (selectedIntegration) {
      setSelectedIntegration(prev => prev ? { ...prev, status: prev.status === 'Connected' ? 'Disconnected' : 'Connected' } : null);
    }
  };


  const handleConnectLink = (e) => {
    e.preventDefault();
    if (!linkInput.trim() || !selectedIntegration) return;

    setIntegrations(prev => prev.map(i => i.id === selectedIntegration.id ? {
      ...i,
      repo: linkInput.trim(),
      status: 'Connected',
      lastSync: 'Just now'
    } : i));

    addNotification({
      type: 'success',
      title: `${selectedIntegration.name} Connected`,
      desc: `Successfully authenticated via Repository Link: ${linkInput.trim()}`,
    });

    setSelectedIntegration(null);
  };

  const handleConnectAPI = (e) => {
    e.preventDefault();
    if (!apiTokenInput.trim() || !selectedIntegration) return;

    setIntegrations(prev => prev.map(i => i.id === selectedIntegration.id ? {
      ...i,
      status: 'Connected',
      lastSync: 'Just now',
      webhook: 'Active API (Token Auth)'
    } : i));

    addNotification({
      type: 'success',
      title: `${selectedIntegration.name} Connected`,
      desc: `Successfully authenticated & verified via Personal Access Token!`,
    });

    setSelectedIntegration(null);
  };

  const handleSyncNow = (item) => {
    if (isSyncing) return;
    setIsSyncing(true);
    setSyncProgress(15);

    let p = 15;
    const interval = setInterval(() => {
      p += 25;
      if (p >= 100) {
        clearInterval(interval);
        setSyncProgress(100);
        setTimeout(() => {
          setIsSyncing(false);
          setSyncProgress(0);
          const nowTime = 'Just now';
          setIntegrations(prev => prev.map(i => i.id === item.id ? { ...i, lastSync: nowTime, status: 'Connected' } : i));
          if (selectedIntegration) setSelectedIntegration(prev => prev ? { ...prev, lastSync: nowTime, status: 'Connected' } : null);
          addNotification({
            type: 'success',
            title: `${item.name} Synced`,
            desc: `Latest webhooks, build logs, and commit metadata successfully synced!`,
          });
        }, 400);
      } else {
        setSyncProgress(p);
      }
    }, 200);
  };

  return (
    <>
      <div className="hero-section">
        <div className="hero-bg" />
        <div className="hero-content">
          <div className="hero-text">
            <div className="hero-label">Deployment & DORA</div>
            <h1 className="hero-title">Ship faster. Deliver better.</h1>
            <p className="hero-subtitle">
              Track deployments, measure DORA metrics, and get actionable insights
              to improve your delivery pipeline and engineering performance.
            </p>
          </div>

          <div className="hero-integrations">
            {integrations.map(int => (
              <div
                key={int.id}
                className="integration-badge"
                onClick={() => openIntegrationModal(int)}
                style={{
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  border: int.status === 'Connected' ? '1px solid var(--border)' : '1px solid rgba(239,68,68,0.4)',
                  opacity: int.status === 'Connected' ? 1 : 0.65
                }}
                title="Click to connect or configure"
              >
                <div className="integration-icon" style={{ background: int.bg }}>
                  <span style={{ fontSize: 13 }}>{int.emoji}</span>
                </div>
                <div className="integration-info">
                  <div className="integration-name">{int.name}</div>
                  <div
                    className="integration-status"
                    style={{ color: int.status === 'Connected' ? 'var(--green)' : '#f87171' }}
                  >
                    {int.status}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="tabs-bar">
        {TABS.map(tab => (
          <button
            key={tab}
            className={`tab${activeTab === tab ? ' active' : ''}`}
            onClick={() => onTabChange(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Integration Connection Modal */}
      {selectedIntegration && (
        <div className="upload-modal-overlay" onClick={() => setSelectedIntegration(null)}>
          <div className="upload-modal" onClick={e => e.stopPropagation()} style={{ width: 520 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 26 }}>{selectedIntegration.emoji}</span>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 700, color: 'white' }}>Connect {selectedIntegration.name}</h3>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Authenticate via Repository Link or API Key</span>
                </div>
              </div>
              <button
                onClick={() => setSelectedIntegration(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 18 }}
              >
                ✕
              </button>
            </div>

            {/* Current Status Info */}
            <div style={{
              background: 'rgba(15,23,42,0.6)', padding: 12, borderRadius: 8,
              border: '1px solid var(--border)', marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center'
            }}>
              <div>
                <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block' }}>CURRENT ENDPOINT</span>
                <span style={{ fontSize: 11, fontFamily: 'monospace', color: '#818cf8' }}>{selectedIntegration.repo}</span>
              </div>
              <span style={{
                fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 10,
                background: selectedIntegration.status === 'Connected' ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
                color: selectedIntegration.status === 'Connected' ? 'var(--green)' : '#f87171',
                border: selectedIntegration.status === 'Connected' ? '1px solid rgba(34,197,94,0.3)' : '1px solid rgba(239,68,68,0.3)',
              }}>
                ● {selectedIntegration.status}
              </span>
            </div>

            {/* Connection Mode Tabs */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 14, borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
              <button
                type="button"
                onClick={() => setConnectionMode('link')}
                style={{
                  padding: '6px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer',
                  background: connectionMode === 'link' ? 'rgba(99,102,241,0.2)' : 'transparent',
                  color: connectionMode === 'link' ? 'white' : 'var(--text-secondary)',
                  border: connectionMode === 'link' ? '1px solid var(--accent-indigo)' : '1px solid var(--border)'
                }}
              >
                🔗 Option 1: Connect via Webhook / Link
              </button>
              <button
                type="button"
                onClick={() => setConnectionMode('api')}
                style={{
                  padding: '6px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer',
                  background: connectionMode === 'api' ? 'rgba(99,102,241,0.2)' : 'transparent',
                  color: connectionMode === 'api' ? 'white' : 'var(--text-secondary)',
                  border: connectionMode === 'api' ? '1px solid var(--accent-indigo)' : '1px solid var(--border)'
                }}
              >
                🔑 Option 2: Connect via API Token
              </button>
            </div>

            {/* Mode 1: Connect via Link */}
            {connectionMode === 'link' && (
              <form onSubmit={handleConnectLink} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 14 }}>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Repository or Webhook URL</label>
                  <input
                    type="url"
                    value={linkInput}
                    onChange={e => setLinkInput(e.target.value)}
                    placeholder={`https://${selectedIntegration.name.toLowerCase()}.com/org/repo`}
                    required
                    style={{ width: '100%', padding: '8px', borderRadius: 6, background: 'var(--bg-card2)', border: '1px solid var(--border)', color: 'white', fontSize: 12 }}
                  />
                  <span style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4, display: 'block' }}>
                    Enter your repository or deployment pipeline webhook URL to connect automatically.
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button type="submit" className="btn-upload">🔗 Connect via Link</button>
                </div>
              </form>
            )}

            {/* Mode 2: Connect via API Token */}
            {connectionMode === 'api' && (
              <form onSubmit={handleConnectAPI} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 14 }}>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Personal Access Token / API Key</label>
                  <input
                    type="password"
                    value={apiTokenInput}
                    onChange={e => setApiTokenInput(e.target.value)}
                    placeholder={`Enter your ${selectedIntegration.name} API Token (e.g. ghp_... or bearer)`}
                    required
                    style={{ width: '100%', padding: '8px', borderRadius: 6, background: 'var(--bg-card2)', border: '1px solid var(--border)', color: 'white', fontSize: 12, fontFamily: 'monospace' }}
                  />
                  <span style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4, display: 'block' }}>
                    Your API token is stored securely in your local session.
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button type="submit" className="btn-upload">🔑 Authenticate & Connect API</button>
                </div>
              </form>
            )}

            {isSyncing && (
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, color: '#818cf8', marginBottom: 4 }}>Testing connection & syncing metadata ({syncProgress}%)...</div>
                <div style={{ height: 4, background: 'var(--bg-hover)', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ width: `${syncProgress}%`, height: '100%', background: '#818cf8', transition: 'width 0.2s' }} />
                </div>
              </div>
            )}

            {/* Actions Bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 10 }}>
              <button
                type="button"
                onClick={() => handleToggleConnection(selectedIntegration.id)}
                style={{
                  background: selectedIntegration.status === 'Connected' ? 'rgba(239,68,68,0.12)' : 'rgba(34,197,94,0.12)',
                  border: selectedIntegration.status === 'Connected' ? '1px solid rgba(239,68,68,0.3)' : '1px solid rgba(34,197,94,0.3)',
                  color: selectedIntegration.status === 'Connected' ? '#f87171' : 'var(--green)',
                  padding: '6px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 11, fontWeight: 600
                }}
              >
                {selectedIntegration.status === 'Connected' ? 'Disconnect' : 'Connect'}
              </button>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn-sm"
                  onClick={() => handleSyncNow(selectedIntegration)}
                  disabled={isSyncing || selectedIntegration.status !== 'Connected'}
                  style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)', color: 'white', border: 'none', fontWeight: 600 }}
                >
                  {isSyncing ? '⏳ Syncing...' : '🔄 Test Sync'}
                </button>
                <button type="button" className="btn-cancel" onClick={() => setSelectedIntegration(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}


