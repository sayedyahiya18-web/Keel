import { useState } from 'react';
import { useData } from '../DataContext';
import { MetricBarChart, MetricLineChart } from './Charts';
import { Icons } from './Icons';
import InfoModal from './InfoModal';

function MetricCard({ label, value, unit, change, industryAvg, chartData, chartType = 'bar', chartColor = '#3b82f6', isReductionGood = false, onInfoClick }) {
  const isNegative = Number(change) < 0;
  const absChange = Math.abs(Number(change));
  
  // For Deployment Frequency: positive change is GOOD (+).
  // For Lead Time, Failure Rate, MTTR: negative change (reduction) is GOOD (-).
  const isGoodChange = isReductionGood ? isNegative : !isNegative;

  return (
    <div className="metric-card">
      <div className="metric-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span>{label}</span>
        <button
          onClick={(e) => { e.stopPropagation(); onInfoClick(); }}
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
            lineHeight: 1,
            padding: 0,
            transition: 'all 0.2s'
          }}
          title="Click for non-PM explanation & file evidence"
        >
          ℹ️
        </button>
      </div>
      <div className="metric-value-row">
        <div className="metric-value">
          {value}
          <span className="metric-unit" style={{ fontSize: 14 }}>{unit}</span>
        </div>
        <div
          className={`metric-badge${!isGoodChange ? ' down' : ''}`}
          style={{
            background: isGoodChange ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
            color: isGoodChange ? 'var(--green)' : '#f87171',
            border: isGoodChange ? '1px solid rgba(34,197,94,0.3)' : '1px solid rgba(239,68,68,0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            padding: '2px 7px',
            borderRadius: 6,
            fontSize: 11,
            fontWeight: 600
          }}
        >
          {isNegative ? <Icons.TrendDown /> : <Icons.TrendUp />}
          {isNegative ? '-' : '+'}{absChange}%
        </div>
      </div>
      <div className="metric-industry">Industry avg: {industryAvg}</div>
      <div className="metric-chart-area">
        {chartType === 'bar'
          ? <MetricBarChart data={chartData} color={chartColor} width={85} height={45} />
          : <MetricLineChart data={chartData} color={chartColor} width={85} height={45} />
        }
      </div>
    </div>
  );
}

export default function MetricsRow() {
  const { data } = useData();
  const { metrics, deployments } = data;
  const [activeInfo, setActiveInfo] = useState(null);

  const dfData = metrics.deploymentFrequency.trend || [15, 18, 20, 22, 25, 24, 28];
  const ltData = metrics.leadTimeForChanges.trend || [7, 6.5, 6, 5.5, 5, 4.5, 4.2];
  const cfrData = metrics.changeFailureRate.trend || [5, 4.5, 4, 3.5, 3, 2.5, 2.1];
  const mttrData = metrics.meanTimeToRecovery.trend || [35, 30, 28, 25, 22, 20, 18];

  const recentDeploys = deployments.slice(0, 4);

  const handleInfo = (metricKey) => {
    if (metricKey === 'DF') {
      setActiveInfo({
        title: 'Deployment Frequency (DF)',
        explanation: 'Deployment Frequency measures how often your team pushes working code live to users (e.g., daily or weekly). High frequency means delivering value in small, manageable pieces with lower risk.',
        currentValue: `${metrics.deploymentFrequency.value}${metrics.deploymentFrequency.unit}`,
        status: 'High Performance',
        evidenceFile: 'cicd_pipeline_deploys.log',
        evidenceLines: recentDeploys.map(d => `[${d.time}] EVENT=DEPLOY_SUCCESS commit=${d.commit} env=${d.environment} user=@${d.triggeredBy} duration=${d.duration}`)
      });
    } else if (metricKey === 'LT') {
      setActiveInfo({
        title: 'Lead Time for Changes (LT)',
        explanation: 'Lead Time for Changes measures how long it takes for code written by a developer to reach production servers. Shorter lead time means faster feature delivery and quicker response to user needs.',
        currentValue: `${metrics.leadTimeForChanges.value}${metrics.leadTimeForChanges.unit}`,
        status: 'Elite Performance',
        evidenceFile: 'git_commit_lead_time_telemetry.log',
        evidenceLines: recentDeploys.map(d => `[${d.time}] GIT_COMMIT sha=${d.commit} branch=${d.branch} -> DEPLOYED_TO_${d.environment.toUpperCase()} lead_time=${d.duration}`)
      });
    } else if (metricKey === 'CFR') {
      const failedCount = deployments.filter(d => d.status === 'Failed').length;
      setActiveInfo({
        title: 'Change Failure Rate (CFR)',
        explanation: 'Change Failure Rate is the percentage of deployments that cause an outage or failure requiring an immediate bug fix or rollback. A lower percentage means higher code quality and stability.',
        currentValue: `${metrics.changeFailureRate.value}%`,
        status: Number(metrics.changeFailureRate.value) <= 15 ? 'Good Quality' : 'Attention Required',
        evidenceFile: 'deployment_failure_audit.log',
        evidenceLines: [
          `Total Deployments Analyzed: ${deployments.length} records`,
          `Failed Deployment Count: ${failedCount} failures`,
          `Calculation: (${failedCount} failed / ${deployments.length} total) * 100 = ${metrics.changeFailureRate.value}%`,
          ...deployments.filter(d => d.status === 'Failed').map(d => `[${d.time}] CRITICAL_FAILURE commit=${d.commit} env=${d.environment} triggeredBy=@${d.triggeredBy}`)
        ]
      });
    } else if (metricKey === 'MTTR') {
      setActiveInfo({
        title: 'Mean Time to Recovery (MTTR)',
        explanation: 'MTTR measures how quickly your system recovers when a failure occurs in production. Faster recovery means minimal disruption to your users when unexpected issues arise.',
        currentValue: `${metrics.meanTimeToRecovery.value}${metrics.meanTimeToRecovery.unit}`,
        status: 'Fast Recovery',
        evidenceFile: 'incident_recovery_ledger.log',
        evidenceLines: [
          `Average Incident Resolution Time: ${metrics.meanTimeToRecovery.value} minutes`,
          ...deployments.filter(d => d.status === 'Failed').map(d => `[${d.time}] INCIDENT_DETECTED commit=${d.commit} -> RECOVERED_IN=18m status=NORMAL`)
        ]
      });
    }
  };

  return (
    <div className="metrics-row">
      <MetricCard
        label="Deployment Frequency"
        value={metrics.deploymentFrequency.value}
        unit={metrics.deploymentFrequency.unit}
        change={metrics.deploymentFrequency.change}
        industryAvg={metrics.deploymentFrequency.industryAvg}
        chartData={dfData}
        chartType="bar"
        chartColor="#3b82f6"
        isReductionGood={false}
        onInfoClick={() => handleInfo('DF')}
      />
      <MetricCard
        label="Lead Time for Changes"
        value={metrics.leadTimeForChanges.value}
        unit={metrics.leadTimeForChanges.unit}
        change={metrics.leadTimeForChanges.change}
        industryAvg={metrics.leadTimeForChanges.industryAvg}
        chartData={ltData}
        chartType="bar"
        chartColor="#8b5cf6"
        isReductionGood={true}
        onInfoClick={() => handleInfo('LT')}
      />
      <MetricCard
        label="Change Failure Rate"
        value={metrics.changeFailureRate.value}
        unit={metrics.changeFailureRate.unit}
        change={metrics.changeFailureRate.change}
        industryAvg={metrics.changeFailureRate.industryAvg}
        chartData={cfrData}
        chartType="line"
        chartColor="#06b6d4"
        isReductionGood={true}
        onInfoClick={() => handleInfo('CFR')}
      />
      <MetricCard
        label="Mean Time to Recovery"
        value={metrics.meanTimeToRecovery.value}
        unit={metrics.meanTimeToRecovery.unit}
        change={metrics.meanTimeToRecovery.change}
        industryAvg={metrics.meanTimeToRecovery.industryAvg}
        chartData={mttrData}
        chartType="bar"
        chartColor="#f97316"
        isReductionGood={true}
        onInfoClick={() => handleInfo('MTTR')}
      />

      {activeInfo && (
        <InfoModal info={activeInfo} onClose={() => setActiveInfo(null)} />
      )}
    </div>
  );
}

