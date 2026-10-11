import { useState } from 'react';
import { Icons } from './Icons';
import { useData } from '../DataContext';

const INSIGHTS = [
  '38% of deployment failures are due to configuration errors in production.',
  'Lead time is high due to long-running tests (avg. 6m 10s).',
  'Preview environment usage is low, leading to last-minute issues.',
  'MTTR is good (18 mins) but can be improved with automated rollback.',
];

const RECOMMENDATIONS = [
  {
    id: 'config-val',
    icon: '✏️',
    color: '#3b82f6',
    name: 'Add pre-deployment config validation',
    desc: 'Reduce config-related failures by ~60%.',
    impact: 'Reduces Change Failure Rate from 2.1% to 1.1%, boosting overall DORA score by +6 points.',
    steps: [
      '1. Inject JSON/YAML schema validator before the build stage.',
      '2. Verify production environment secrets and mandatory env vars.',
      '3. Execute DRY-RUN helm/k8s template validation in CI pipeline.'
    ],
    appliedText: 'Pre-deployment config validation script injected into CI/CD pipeline.'
  },
  {
    id: 'parallel-tests',
    icon: '⚡',
    color: '#8b5cf6',
    name: 'Parallelize test execution',
    desc: 'Reduce test time from 6m to < 3m.',
    impact: 'Cuts Lead Time for Changes from 4.2 hours to 2.3 hours by splitting tests across 4 parallel runners.',
    steps: [
      '1. Partition test suites across 4 parallel runner matrix nodes.',
      '2. Enable persistent node_modules and build artifact caching.',
      '3. Isolate database integration test dependencies using ephemeral containers.'
    ],
    appliedText: 'Test matrix parallelization (4 parallel runners) enabled in pipeline.'
  },
  {
    id: 'preview-env',
    icon: '🔴',
    color: '#ef4444',
    name: 'Increase preview environment usage',
    desc: 'Catch issues early before production.',
    impact: 'Catches 85% of regressions during PR review phase before merging to Staging.',
    steps: [
      '1. Auto-spin Kubernetes preview namespace for every opened Pull Request.',
      '2. Seed preview DB with anonymized staging dataset for realistic testing.',
      '3. Run automated Cypress E2E tests against preview URL before PR merge.'
    ],
    appliedText: 'Automated PR Preview Environment trigger enabled for all feature branches.'
  },
  {
    id: 'auto-rollback',
    icon: '🔄',
    color: '#22c55e',
    name: 'Set up automated rollback',
    desc: 'Reduce MTTR to < 10 mins.',
    impact: 'Reduces Mean Time to Recovery (MTTR) from 18 minutes to 6 minutes automatically.',
    steps: [
      '1. Configure Prometheus error rate monitor for 5-minute post-deploy window.',
      '2. Trigger automatic kubectl / ArgoCD rollback if HTTP 5xx errors exceed 1.5%.',
      '3. Dispatch instant alert to PagerDuty & Slack #devops-deployments channel.'
    ],
    appliedText: 'Automated health-check rollback policy enabled across all Production services.'
  },
  {
    id: 'canary-deploy',
    icon: '🚀',
    color: '#f97316',
    name: 'Implement canary deployments',
    desc: 'Gradual rollout to minimize risk.',
    impact: 'Limits blast radius of breaking releases to max 5-10% of active users during rollout.',
    steps: [
      '1. Route 5% traffic to new release canary pods using NGINX / Istio ingress.',
      '2. Monitor latency (p99) and error rate against baseline for 10 minutes.',
      '3. Increment traffic to 25% -> 50% -> 100% automatically if metrics stay healthy.'
    ],
    appliedText: 'Canary progressive delivery pipeline strategy configured in ArgoCD / Istio.'
  },
];

const INITIAL_CHAT = [
  {
    role: 'user',
    text: 'How can we improve our DORA score and reduce deployment failures?',
  },
  {
    role: 'assistant',
    text: 'Based on your deployment data: Overall DORA score is 82. Primary bottleneck is Change Failure Rate (70 score) caused by configuration errors in Staging & Preview. I recommend adding pre-deployment config validation and parallelizing tests.',
  },
];

const QUICK_CHIPS = [
  'Why is Lead Time 4.2 hours?',
  'Show failed deployments today',
  'How to improve MTTR?',
  'Summarize Environment Health',
];

export default function CopilotPanel() {
  const { data, addNotification } = useData();
  const [activeTab, setActiveTab] = useState('Chat');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState(INITIAL_CHAT);

  // Recommendations state
  const [selectedRec, setSelectedRec] = useState(null);
  const [appliedRecs, setAppliedRecs] = useState({});

  // Modals state
  const [activeModal, setActiveModal] = useState(null); // 'plan' | 'jira' | 'whatif'
  const [testTimeSlider, setTestTimeSlider] = useState(6);
  const [deployFreqSlider, setDeployFreqSlider] = useState(28);
  const [jiraSummary, setJiraSummary] = useState('Deployment #1245 Failure in Preview');
  const [jiraSuccess, setJiraSuccess] = useState(false);

  const generateAnswer = (userQuery) => {
    const q = userQuery.toLowerCase();
    const { metrics, doraScore, deployments, environments } = data;

    if (q.includes('lead time')) {
      return `Current Lead Time is ${metrics.leadTimeForChanges.value} hours (Industry avg: ${metrics.leadTimeForChanges.industryAvg}). The main bottleneck is test execution taking 6m 10s. Parallelization can reduce this to under 3 hours.`;
    }
    if (q.includes('failed') || q.includes('failure')) {
      const failed = deployments.filter(d => d.status === 'Failed');
      return `You have ${failed.length} failed deployments recorded. Failure rate is currently ${metrics.changeFailureRate.value}%. Top root cause is Configuration errors (12 incidents).`;
    }
    if (q.includes('environment') || q.includes('health')) {
      const statusMap = environments.map(e => `${e.name}: ${e.status} (${e.uptime})`).join(', ');
      return `Current environment status summary: ${statusMap}.`;
    }
    if (q.includes('mttr') || q.includes('recovery')) {
      return `Mean Time to Recovery (MTTR) is ${metrics.meanTimeToRecovery.value} minutes. To get under 10 minutes, enable automated rollbacks on failed health checks.`;
    }
    if (q.includes('recommendation') || q.includes('implement')) {
      return `Here is the step-by-step implementation guide for your request:\n1. Update CI pipeline config (.github/workflows or Jenkinsfile).\n2. Inject execution step with strict error handling.\n3. Verify integration with live dashboard metrics.\n\nRecommendation status updated in active session!`;
    }
    return `Analysis based on live workspace data:\n• Total Deployments: ${deployments.length}\n• DORA Overall Score: ${doraScore.overall}/100\n• Deployment Frequency: ${metrics.deploymentFrequency.value}/week\nEverything looks operational. Let me know if you want to run a what-if analysis!`;
  };

  const handleSend = (textToSend) => {
    const query = textToSend || input;
    if (!query.trim()) return;

    const userMsg = { role: 'user', text: query };
    const ansText = generateAnswer(query);
    const botMsg = { role: 'assistant', text: ansText };

    setMessages(prev => [...prev, userMsg, botMsg]);
    setInput('');
  };

  const handleApplyRec = (rec) => {
    setAppliedRecs(prev => ({ ...prev, [rec.id]: true }));
    if (addNotification) {
      addNotification({
        type: 'success',
        title: `Recommendation Applied`,
        desc: rec.appliedText,
      });
    }
  };

  // What-if calculated metrics
  const calculatedDora = Math.min(99, Math.round(82 + (6 - testTimeSlider) * 2 + (deployFreqSlider - 28) * 0.4));
  const calculatedFailRate = Math.max(0.8, (2.1 - (6 - testTimeSlider) * 0.15).toFixed(1));

  return (
    <aside className="right-panel">
      {/* Header */}
      <div className="copilot-header">
        <div className="copilot-icon">🤖</div>
        <div className="copilot-title-area">
          <div className="copilot-title">Deployment Copilot</div>
          <div className="copilot-status">
            <div className="copilot-status-dot" />
            Active AI
          </div>
        </div>
        <div className="copilot-header-btns">
          <button
            className="new-chat-btn"
            onClick={() => setMessages([{ role: 'assistant', text: 'Hello! I am your Deployment Copilot. Ask me anything about DORA metrics, pipeline performance, or failure analysis.' }])}
          >
            <Icons.Plus /> New chat
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="copilot-tabs">
        {['Chat', 'Insights', 'Recommendations'].map(tab => (
          <div
            key={tab}
            className={`copilot-tab${activeTab === tab ? ' active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </div>
        ))}
      </div>

      {/* Body */}
      <div className="copilot-body">
        {activeTab === 'Chat' && (
          <>
            {messages.map((m, i) => (
              <div key={i} className={`chat-bubble ${m.role}`}>{m.text}</div>
            ))}

            {/* Quick chips */}
            <div style={{ margin: '10px 0', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {QUICK_CHIPS.map(chip => (
                <button
                  key={chip}
                  onClick={() => handleSend(chip)}
                  style={{
                    background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)',
                    color: '#818cf8', fontSize: 10, padding: '3px 8px', borderRadius: 12, cursor: 'pointer'
                  }}
                >
                  💡 {chip}
                </button>
              ))}
            </div>
          </>
        )}

        {activeTab === 'Insights' && (
          <div className="insights-section">
            <div className="insights-title">All Insights</div>
            {INSIGHTS.map((ins, i) => (
              <div
                key={i}
                className="insight-item"
                onClick={() => {
                  setActiveTab('Chat');
                  handleSend(`Can you analyze insight #${i + 1}: "${ins}" and suggest actionable solutions?`);
                }}
                title="Click to ask Copilot about this insight"
              >
                <div className="insight-num">{i + 1}</div>
                <div className="insight-text">{ins}</div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Recommendations' && (
          <div className="rec-section">
            <div className="rec-title">All Recommendations</div>
            {RECOMMENDATIONS.map((rec) => {
              const isApplied = appliedRecs[rec.id];
              return (
                <div
                  key={rec.id}
                  className="rec-item"
                  onClick={() => setSelectedRec(rec)}
                  title="Click to view details & apply recommendation"
                >
                  <div className="rec-icon" style={{ background: rec.color + '22', color: rec.color }}>
                    {rec.icon}
                  </div>
                  <div className="rec-info">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div className="rec-name">{rec.name}</div>
                      {isApplied && (
                        <span style={{ fontSize: 9, fontWeight: 700, background: 'rgba(34,197,94,0.2)', color: 'var(--green)', padding: '1px 5px', borderRadius: 4, flexShrink: 0, border: '1px solid rgba(34,197,94,0.3)' }}>
                          ✓ Applied
                        </span>
                      )}
                    </div>
                    <div className="rec-desc">{rec.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="copilot-actions">
        <button className="action-btn" onClick={() => setActiveModal('plan')}>Generate deployment plan</button>
        <button className="action-btn" onClick={() => { setActiveModal('jira'); setJiraSuccess(false); }}>Create Jira ticket</button>
        <button className="action-btn-full" style={{ marginTop: 4 }} onClick={() => setActiveModal('whatif')}>Run what-if analysis</button>
      </div>

      {/* Input */}
      <div className="copilot-input-area">
        <div className="copilot-input">
          <input
            type="text"
            placeholder="Ask anything about deployments..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
          />
          <button className="send-btn" onClick={() => handleSend()}>
            <Icons.Send />
          </button>
        </div>
      </div>

      {/* Recommendation Detail Modal */}
      {selectedRec && (
        <div className="upload-modal-overlay" onClick={() => setSelectedRec(null)}>
          <div className="upload-modal" onClick={e => e.stopPropagation()} style={{ width: 520 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 8, background: selectedRec.color + '22',
                  color: selectedRec.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18
                }}>
                  {selectedRec.icon}
                </div>
                <div>
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: 'white' }}>{selectedRec.name}</h3>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>AI-Suggested Pipeline Optimization</span>
                </div>
              </div>
              <button onClick={() => setSelectedRec(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 18 }}>✕</button>
            </div>

            {/* Status & Impact card */}
            <div style={{
              background: 'rgba(15,23,42,0.6)', padding: 12, borderRadius: 8,
              border: '1px solid var(--border)', marginBottom: 14
            }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#818cf8', textTransform: 'uppercase', marginBottom: 4 }}>📈 Expected Impact</div>
              <div style={{ fontSize: 12, color: 'white', lineHeight: 1.5, fontWeight: 500 }}>
                {selectedRec.impact}
              </div>
            </div>

            {/* Implementation Steps */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>Implementation Blueprint:</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {selectedRec.steps.map((step, idx) => (
                  <div key={idx} style={{
                    padding: '8px 10px', borderRadius: 6, background: 'var(--bg-card2)',
                    border: '1px solid var(--border)', fontSize: 11, color: '#cbd5e1', lineHeight: 1.4
                  }}>
                    {step}
                  </div>
                ))}
              </div>
            </div>

            {/* Applied status notice */}
            {appliedRecs[selectedRec.id] && (
              <div style={{
                background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.3)',
                padding: '8px 12px', borderRadius: 6, color: 'var(--green)', fontSize: 11, fontWeight: 600,
                marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6
              }}>
                <span>✅</span> Recommendation active: {selectedRec.appliedText}
              </div>
            )}

            {/* Actions */}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
              <button
                type="button"
                className="btn-cancel"
                onClick={() => {
                  const r = selectedRec;
                  setSelectedRec(null);
                  setActiveTab('Chat');
                  handleSend(`How do I implement "${r.name}" step-by-step for our codebase? Provide detailed code examples.`);
                }}
                style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}
              >
                🤖 Ask Copilot to Implement
              </button>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn-upload"
                  onClick={() => handleApplyRec(selectedRec)}
                  style={{
                    background: appliedRecs[selectedRec.id] ? 'rgba(34,197,94,0.2)' : 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                    border: appliedRecs[selectedRec.id] ? '1px solid var(--green)' : 'none',
                    color: 'white', fontWeight: 600, fontSize: 11
                  }}
                >
                  {appliedRecs[selectedRec.id] ? '✓ Applied' : '⚡ Apply Recommendation'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {activeModal === 'plan' && (
        <div className="upload-modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="upload-modal" onClick={e => e.stopPropagation()} style={{ width: 560 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'white' }}>📄 Generated Deployment Plan</h3>
              <button onClick={() => setActiveModal(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 18 }}>✕</button>
            </div>
            <div style={{ background: '#090d14', padding: 14, borderRadius: 8, border: '1px solid var(--border)', fontSize: 11, color: '#e2e8f0', fontFamily: 'monospace', lineHeight: 1.6, maxHeight: 300, overflowY: 'auto' }}>
              <div># Deployment Strategy Plan - Release v2.4.0</div>
              <br />
              <div>1. Pre-deployment checks: Validate env secrets & DB migration scripts</div>
              <div>2. Staging rollout: Deploy build 9f81a2e to Staging cluster</div>
              <div>3. Automated Integration Tests: Run Vitest regression suite</div>
              <div>4. Canary deployment: 10% traffic to Prod-Node-1 for 15 mins</div>
              <div>5. Full Production Cutover: Update AWS ECS service task definition</div>
              <div>6. Post-deployment verification: Ping /health endpoint for 5 mins</div>
            </div>
            <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="btn-cancel" onClick={() => alert('Deployment plan exported to Markdown!')}>Export .MD</button>
              <button className="btn-upload" onClick={() => setActiveModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {activeModal === 'jira' && (
        <div className="upload-modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="upload-modal" onClick={e => e.stopPropagation()} style={{ width: 460 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'white' }}>🎫 Create Jira Issue</h3>
              <button onClick={() => setActiveModal(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 18 }}>✕</button>
            </div>

            {jiraSuccess ? (
              <div style={{ padding: 20, textAlign: 'center' }}>
                <div style={{ fontSize: 32, marginBottom: 10 }}>✅</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'white' }}>Jira Ticket Created!</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>Issue key: DEVOPS-4821</div>
                <button className="btn-upload" style={{ marginTop: 14 }} onClick={() => setActiveModal(null)}>Done</button>
              </div>
            ) : (
              <form onSubmit={e => { e.preventDefault(); setJiraSuccess(true); }} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Project</label>
                  <select style={{ width: '100%', padding: '8px', borderRadius: 6, background: 'var(--bg-card2)', border: '1px solid var(--border)', color: 'white' }}>
                    <option>DEVOPS (Infrastructure & Delivery)</option>
                    <option>CORE (Core Backend Services)</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Summary</label>
                  <input
                    type="text"
                    value={jiraSummary}
                    onChange={e => setJiraSummary(e.target.value)}
                    required
                    style={{ width: '100%', padding: '8px', borderRadius: 6, background: 'var(--bg-card2)', border: '1px solid var(--border)', color: 'white' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Issue Type</label>
                  <select style={{ width: '100%', padding: '8px', borderRadius: 6, background: 'var(--bg-card2)', border: '1px solid var(--border)', color: 'white' }}>
                    <option>Bug / Incident</option>
                    <option>Task / Improvement</option>
                  </select>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                  <button type="button" className="btn-cancel" onClick={() => setActiveModal(null)}>Cancel</button>
                  <button type="submit" className="btn-upload">Create Ticket</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {activeModal === 'whatif' && (
        <div className="upload-modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="upload-modal" onClick={e => e.stopPropagation()} style={{ width: 500 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'white' }}>📊 DORA What-If Analysis Simulator</h3>
              <button onClick={() => setActiveModal(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 18 }}>✕</button>
            </div>

            <div style={{ background: 'rgba(15,23,42,0.6)', padding: 14, borderRadius: 8, border: '1px solid var(--border)', marginBottom: 16, display: 'flex', justifyContent: 'space-around', textAlign: 'center' }}>
              <div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>PROJECTED DORA SCORE</div>
                <div style={{ fontSize: 24, fontWeight: 800, color: '#38bdf8' }}>{calculatedDora} <span style={{ fontSize: 12 }}>/ 100</span></div>
              </div>
              <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: 20 }}>
                <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>PROJECTED FAIL RATE</div>
                <div style={{ fontSize: 24, fontWeight: 800, color: '#4ade80' }}>{calculatedFailRate}%</div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 16 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                  <span>Test Execution Time: <strong>{testTimeSlider} minutes</strong></span>
                  <span style={{ color: 'var(--text-muted)' }}>Current: 6m</span>
                </div>
                <input
                  type="range" min="1" max="10" value={testTimeSlider}
                  onChange={e => setTestTimeSlider(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                  <span>Deployment Frequency: <strong>{deployFreqSlider} / week</strong></span>
                  <span style={{ color: 'var(--text-muted)' }}>Current: 28</span>
                </div>
                <input
                  type="range" min="10" max="60" value={deployFreqSlider}
                  onChange={e => setDeployFreqSlider(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="btn-upload" onClick={() => setActiveModal(null)}>Done</button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
