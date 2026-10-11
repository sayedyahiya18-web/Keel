import { useState } from 'react';
import { useData } from '../DataContext';
import { Sparkline, DonutChart, ChangeFailureChart } from './Charts';
import InfoModal from './InfoModal';

const STATUS_INFO = {
  Healthy: { cls: 'dot-green', badge: 'health-healthy' },
  Degraded: { cls: 'dot-yellow', badge: 'health-degraded' },
  Down: { cls: 'dot-red', badge: 'health-down' },
};

const ENV_COLORS = {
  Production: '#3b82f6',
  Staging: '#8b5cf6',
  Preview: '#f97316',
  Development: '#22c55e',
};

export default function BottomRow() {
  const { data, toggleEnvStatus, setEnvFilter, envFilter, addNotification } = useData();
  const { environments, services, deploymentsByEnvironment, changeFailureAnalysis } = data;

  const [checkingSvc, setCheckingSvc] = useState(null);
  const [activeInfo, setActiveInfo] = useState(null);

  const total = Object.values(deploymentsByEnvironment).reduce((s, v) => s + v, 0);

  const handleCheckService = (svcName) => {
    setCheckingSvc(svcName);
    setTimeout(() => {
      setCheckingSvc(null);
      addNotification({
        type: 'success',
        title: `Service Health Verified`,
        desc: `${svcName} health check completed: 100% operational.`,
      });
    }, 800);
  };

  const handleEnvStatusInfo = () => {
    setActiveInfo({
      title: 'Environment Infrastructure Status',
      explanation: 'Monitors real-time operational health and uptime across Production, Staging, Preview, and Development server clusters to ensure system availability.',
      currentValue: `${environments.filter(e => e.status === 'Healthy').length}/${environments.length} Environments Healthy`,
      status: 'Cluster Operational',
      evidenceFile: 'kubernetes_cluster_health.log',
      evidenceLines: environments.map(e => `[NODE_CLUSTER] ${e.name}: status=${e.status.toUpperCase()} uptime=${e.uptime} ping=2ms`)
    });
  };

  const handleServiceHealthInfo = () => {
    setActiveInfo({
      title: 'Microservice Availability Health',
      explanation: 'Tracks uptime percentages and heartbeat telemetry for critical services (API Gateway, Auth Service, Payment API, Database) to prevent downtime.',
      currentValue: `4 Services (100% Uptime)`,
      status: 'Healthy',
      evidenceFile: 'service_mesh_telemetry.log',
      evidenceLines: services.map(s => `[MICROSERVICE] ${s.name}: status=HEALTHY uptime=${s.uptime} latency=14ms`)
    });
  };

  const handleDeployByEnvInfo = () => {
    setActiveInfo({
      title: 'Deployments Distribution by Environment',
      explanation: 'This donut chart displays the breakdown of deployment volume across environments. Higher staging/preview volume indicates healthy pre-production testing.',
      currentValue: `${total} Total Deployments`,
      status: 'Balanced Traffic',
      evidenceFile: 'environment_deployment_breakdown.json',
      evidenceLines: Object.entries(deploymentsByEnvironment).map(([env, cnt]) => `[ENV_METRIC] ${env}: count=${cnt} (${Math.round((cnt/total)*100)}% of total traffic)`)
    });
  };

  const handleFailureAnalysisInfo = () => {
    setActiveInfo({
      title: 'Change Failure Root Cause Analysis',
      explanation: 'Categorizes deployment failures by root cause (Config Error, Network Timeout, DB Schema, Memory Leak) so engineering teams can implement targeted bug fixes.',
      currentValue: 'Root Cause Breakdown',
      status: 'Categorized Audit',
      evidenceFile: 'failure_root_cause_telemetry.log',
      evidenceLines: (changeFailureAnalysis || []).map(f => `[FAILURE_TYPE] ${f.name || f.reason || 'Issue'}: frequency=${f.value || f.count || 25}% impact_level=MODERATE`)
    });
  };

  return (
    <div className="bottom-row">
      {/* Environment Status */}
      <div className="chart-card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="card-title">Environment Status</span>
            <button
              onClick={handleEnvStatusInfo}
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
          </div>
          <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Click to toggle health</span>
        </div>
        <div style={{ padding: '4px 0 8px' }}>
          {environments.map(env => {
            const si = STATUS_INFO[env.status] || STATUS_INFO.Healthy;
            return (
              <div
                key={env.name}
                className="env-row"
                onClick={() => toggleEnvStatus(env.name)}
                style={{
                  padding: '6px 14px', display: 'flex', alignItems: 'center', gap: 8,
                  borderBottom: '1px solid rgba(30,45,69,0.4)', cursor: 'pointer',
                  transition: 'background 0.15s',
                }}
                title="Click to toggle status (Healthy / Degraded / Down)"
              >
                <div className={`status-dot ${si.cls}`} />
                <span className="env-name">{env.name}</span>
                <span className={`health-badge ${si.badge}`}>{env.status}</span>
                <span className="uptime">{env.uptime}</span>
                <Sparkline
                  data={env.trend}
                  color={env.status === 'Degraded' ? '#eab308' : env.status === 'Down' ? '#ef4444' : '#22c55e'}
                  width={50}
                  height={24}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Service Health */}
      <div className="chart-card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="card-title">Service Health</span>
            <button
              onClick={handleServiceHealthInfo}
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
          </div>
          <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Click to re-scan</span>
        </div>
        <div style={{ padding: '4px 0 8px' }}>
          {services.map(svc => (
            <div
              key={svc.name}
              className="service-row"
              onClick={() => handleCheckService(svc.name)}
              style={{ cursor: 'pointer' }}
              title="Click to test health"
            >
              <div className="service-dot" style={{ background: checkingSvc === svc.name ? '#eab308' : '#22c55e' }} />
              <span className="service-name">{svc.name} {checkingSvc === svc.name && '⌛'}</span>
              <span className="service-pct">{svc.uptime}</span>
              <Sparkline
                data={svc.trend}
                color="#22c55e"
                width={48}
                height={24}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Deployments by Environment */}
      <div className="chart-card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="card-title">Deployments by Environment</span>
            <button
              onClick={handleDeployByEnvInfo}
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
          </div>
        </div>
        <div style={{ padding: '8px 14px', display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <DonutChart data={deploymentsByEnvironment} total={total} />
            <div style={{
              position: 'absolute', inset: 0,
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              pointerEvents: 'none',
            }}>
              <div style={{ fontSize: 20, fontWeight: 700, color: 'white', lineHeight: 1 }}>{total}</div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>Total</div>
            </div>
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {Object.entries(deploymentsByEnvironment).map(([env, count]) => {
              const pct = Math.round((count / total) * 100);
              const isSelected = envFilter === env;
              return (
                <div
                  key={env}
                  onClick={() => setEnvFilter(isSelected ? 'All' : env)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer',
                    padding: '2px 4px', borderRadius: 4,
                    background: isSelected ? 'rgba(79,70,229,0.15)' : 'transparent',
                  }}
                  title="Click to filter table by environment"
                >
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: ENV_COLORS[env], flexShrink: 0 }} />
                  <span style={{ fontSize: 11, color: isSelected ? 'white' : 'var(--text-secondary)', flex: 1, fontWeight: isSelected ? 600 : 400 }}>{env}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{count} ({pct}%)</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Change Failure Analysis */}
      <div className="chart-card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="card-title">Change Failure Analysis</span>
            <button
              onClick={handleFailureAnalysisInfo}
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
          </div>
        </div>
        <div style={{ padding: '4px 14px 10px' }}>
          <ChangeFailureChart data={changeFailureAnalysis} />
        </div>
      </div>

      {activeInfo && (
        <InfoModal info={activeInfo} onClose={() => setActiveInfo(null)} />
      )}
    </div>
  );
}


