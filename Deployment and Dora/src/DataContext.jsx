import { createContext, useContext, useState, useCallback } from 'react';

const DataContext = createContext(null);

export const defaultData = {
  metrics: {
    deploymentFrequency: { value: 28, unit: '/week', change: 40, trend: [18, 22, 20, 28, 24, 30, 28], industryAvg: '7 / week' },
    leadTimeForChanges: { value: 4.2, unit: ' hours', change: -47, trend: [8, 6, 7, 5, 4, 4.5, 4.2], industryAvg: '2.5 days' },
    changeFailureRate: { value: 2.1, unit: '%', change: -58, trend: [5, 4, 3.5, 3, 2.5, 2.2, 2.1], industryAvg: '15%' },
    meanTimeToRecovery: { value: 18, unit: ' minutes', change: -48, trend: [35, 30, 28, 25, 22, 20, 18], industryAvg: '4.2 hours' },
  },
  doraScore: {
    overall: 82,
    delta: 16,
    breakdown: [
      { label: 'Deployment Frequency', value: 90, color: '#3b82f6' },
      { label: 'Lead Time for Changes', value: 78, color: '#8b5cf6' },
      { label: 'Change Failure Rate', value: 70, color: '#22c55e' },
      { label: 'Mean Time to Recovery', value: 88, color: '#f97316' },
    ],
  },
  pipeline: {
    branch: 'main',
    status: 'Passed',
    stages: [
      { name: 'Code Push', time: '2m 14s', status: 'success' },
      { name: 'Build', time: '3m 22s', status: 'success' },
      { name: 'Test', time: '6m 10s', status: 'success' },
      { name: 'Security Scan', time: '1m 45s', status: 'success' },
      { name: 'Deploy', time: '1m 12s', status: 'success' },
    ],
  },
  deployments: [
    { id: 1247, commit: 'a9f2c1e', branch: 'main', environment: 'Production', triggeredBy: 'sharad', status: 'Success', duration: '12m', time: '2026-10-10T13:24:00' },
    { id: 1246, commit: 'b7d9e2a', branch: 'develop', environment: 'Staging', triggeredBy: 'fatasha', status: 'Success', duration: '11m', time: '2026-10-10T11:02:00' },
    { id: 1245, commit: 'c9a1f3d', branch: 'feature/auth', environment: 'Preview', triggeredBy: 'arjun', status: 'Failed', duration: '8m', time: '2026-10-10T09:14:00' },
    { id: 1244, commit: 'd5e8c4b', branch: 'main', environment: 'Production', triggeredBy: 'sharad', status: 'Success', duration: '10m', time: '2026-10-09T18:41:00' },
    { id: 1243, commit: 'e1b2d7f', branch: 'feature/ui', environment: 'Staging', triggeredBy: 'kavya', status: 'Success', duration: '9m', time: '2026-10-09T14:18:00' },
    { id: 1242, commit: 'f4c3b2a', branch: 'main', environment: 'Production', triggeredBy: 'ravi', status: 'Success', duration: '14m', time: '2026-10-08T10:05:00' },
    { id: 1241, commit: 'g7d8e9f', branch: 'develop', environment: 'Development', triggeredBy: 'arjun', status: 'Running', duration: '—', time: '2026-10-08T08:30:00' },
    { id: 1240, commit: 'h2a3b4c', branch: 'feature/payments', environment: 'Preview', triggeredBy: 'kavya', status: 'Failed', duration: '5m', time: '2026-10-07T17:45:00' },
    { id: 1239, commit: 'i5f6g7h', branch: 'main', environment: 'Production', triggeredBy: 'sharad', status: 'Success', duration: '11m', time: '2026-10-07T15:00:00' },
    { id: 1238, commit: 'j8h9i0j', branch: 'develop', environment: 'Staging', triggeredBy: 'fatasha', status: 'Success', duration: '13m', time: '2026-10-06T12:30:00' },
  ],
  doraTrends: {
    labels: ['Jul 10', 'Jul 24', 'Aug 07', 'Aug 21', 'Sep 04', 'Sep 18', 'Oct 10'],
    deploymentFrequency: [18, 22, 20, 28, 24, 30, 28],
    leadTime: [8, 6, 7, 5, 4, 4.5, 4.2],
    changeFailureRate: [5, 4, 3.5, 3, 2.5, 2.2, 2.1],
  },
  environments: [
    { name: 'Production', status: 'Healthy', uptime: '99.98%', trend: [100, 99.9, 99.95, 99.98, 100, 99.97, 99.98] },
    { name: 'Staging', status: 'Healthy', uptime: '99.9%', trend: [99.8, 99.9, 100, 99.9, 99.85, 99.9, 99.9] },
    { name: 'Development', status: 'Degraded', uptime: '97.12%', trend: [99, 98, 97.5, 96, 97, 97.5, 97.12] },
    { name: 'Preview', status: 'Healthy', uptime: '99.87%', trend: [99.8, 99.9, 99.85, 99.9, 99.8, 99.87, 99.87] },
  ],
  services: [
    { name: 'Frontend', uptime: '99.9%', trend: [100, 99.9, 100, 99.9, 99.95, 99.9, 99.9] },
    { name: 'Backend', uptime: '99.8%', trend: [99.8, 99.85, 99.9, 99.8, 99.75, 99.8, 99.8] },
    { name: 'Database', uptime: '99.7%', trend: [99.6, 99.7, 99.8, 99.7, 99.65, 99.7, 99.7] },
    { name: 'Auth Service', uptime: '99.9%', trend: [99.9, 100, 99.9, 99.95, 99.9, 99.9, 99.9] },
    { name: 'Payment Service', uptime: '99.5%', trend: [99.4, 99.5, 99.6, 99.5, 99.45, 99.5, 99.5] },
  ],
  deploymentsByEnvironment: { Production: 42, Staging: 58, Preview: 36, Development: 20 },
  changeFailureAnalysis: {
    labels: ['Config', 'Code', 'Dependencies', 'Infra', 'Tests'],
    values: [12, 8, 6, 4, 5],
  },
};
export const DATE_RANGES = [
  'Last 7 days',
  'Last 15 days',
  'Last 30 days',
  'Last 60 days',
  'Last 90 days',
  'Last 6 months',
  'Last 1 year',
  'All time'
];

function getDateRangeMs(range) {
  const map = {
    'Last 7 days': 7,
    'Last 15 days': 15,
    'Last 30 days': 30,
    'Last 60 days': 60,
    'Last 90 days': 90,
    'Last 6 months': 180,
    'Last 1 year': 365,
    'All time': Infinity
  };
  const days = map[range] ?? 30;
  return days === Infinity ? Infinity : days * 24 * 60 * 60 * 1000;
}

export function DataProvider({ children }) {
  const [baseData, setBaseData] = useState(defaultData);
  const [customData, setCustomData] = useState(null);
  const [hasData, setHasData] = useState(true);
  const [dateRange, setDateRange] = useState('Last 30 days');
  const [searchQuery, setSearchQuery] = useState('');
  const [envFilter, setEnvFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [notifications, setNotifications] = useState([
    { id: 1, type: 'alert', title: 'Deployment #1245 Failed', desc: 'feature/auth deployment to Preview environment failed.', time: '10 mins ago', unread: true },
    { id: 2, type: 'warning', title: 'Development Env Degraded', desc: 'Development environment uptime dropped to 97.12%.', time: '1 hour ago', unread: true },
    { id: 3, type: 'success', title: 'Deployment #1247 Succeeded', desc: 'Main branch successfully deployed to Production.', time: '4 hours ago', unread: false },
    { id: 4, type: 'info', title: 'DORA Benchmark Update', desc: 'Deployment frequency improved by 40% this week.', time: '1 day ago', unread: false },
  ]);

  const loadData = useCallback((parsedData) => {
    setCustomData(parsedData);
    if (parsedData.deployments) {
      setBaseData(prev => ({
        ...prev,
        deployments: [...parsedData.deployments, ...prev.deployments],
      }));
    }
    setHasData(true);
  }, []);

  const loadDefault = useCallback(() => {
    setCustomData(null);
    setBaseData(defaultData);
    setHasData(true);
  }, []);

  const clearData = useCallback(() => {
    setCustomData(null);
    setBaseData(defaultData);
    setHasData(false);
  }, []);

  const changeDateRange = useCallback((r) => {
    setDateRange(r);
  }, []);

  const addNotification = useCallback((notif) => {
    setNotifications(prev => [
      { id: Date.now(), unread: true, time: 'Just now', ...notif },
      ...prev
    ]);
  }, []);

  const dismissNotification = useCallback((id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, unread: false })));
  }, []);

  const markNotificationRead = useCallback((id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, unread: false } : n));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const addDeployment = useCallback((entry) => {
    setBaseData(prev => {
      const newDeploy = {
        id: Math.max(0, ...prev.deployments.map(d => Number(d.id) || 0)) + 1,
        commit: entry.commit || Math.random().toString(36).slice(2, 9),
        branch: entry.branch || 'main',
        environment: entry.environment || 'Production',
        triggeredBy: entry.triggeredBy || 'sharad',
        status: entry.status || 'Success',
        duration: entry.duration || '8m',
        time: new Date().toISOString().replace('T', ' ').slice(0, 16),
      };
      return {
        ...prev,
        deployments: [newDeploy, ...prev.deployments],
        deploymentsByEnvironment: {
          ...prev.deploymentsByEnvironment,
          [newDeploy.environment]: (prev.deploymentsByEnvironment[newDeploy.environment] || 0) + 1,
        },
      };
    });
  }, []);

  const removeDeployment = useCallback((id) => {
    setBaseData(prev => ({ ...prev, deployments: prev.deployments.filter(d => d.id !== id) }));
  }, []);

  const toggleEnvStatus = useCallback((envName) => {
    setBaseData(prev => ({
      ...prev,
      environments: prev.environments.map(e =>
        e.name === envName
          ? {
              ...e,
              status: e.status === 'Healthy' ? 'Degraded' : e.status === 'Degraded' ? 'Down' : 'Healthy',
              uptime: e.status === 'Healthy' ? '97.12%' : e.status === 'Degraded' ? '92.40%' : '99.98%'
            }
          : e
      ),
    }));
  }, []);

  const rollbackDeployment = useCallback((deploy) => {
    addDeployment({
      commit: `rollback-to-${deploy.commit}`,
      branch: deploy.branch,
      environment: deploy.environment,
      triggeredBy: 'sharad (rollback)',
      status: 'Success',
      duration: '4m',
    });
    addNotification({
      type: 'warning',
      title: `Rollback Triggered`,
      desc: `Environment ${deploy.environment} rolled back to commit ${deploy.commit}.`,
    });
  }, [addDeployment, addNotification]);

  // Filtered deployments based on date range + search + envFilter + statusFilter
  const rangeMs = getDateRangeMs(dateRange);
  const now = Date.now();
  const q = searchQuery.toLowerCase().trim();

  // Dynamic metrics & trends based on date range
  const dateRangePresets = {
    'Last 7 days': {
      labels: ['Oct 04', 'Oct 05', 'Oct 06', 'Oct 07', 'Oct 08', 'Oct 09', 'Oct 10'],
      df: [26, 28, 30, 32, 34, 30, 34],
      lt: [4.5, 4.2, 4.0, 3.8, 3.6, 3.5, 3.5],
      cfr: [2.5, 2.3, 2.1, 2.0, 1.9, 1.8, 1.8],
      metrics: {
        deploymentFrequency: { value: 34, unit: '/week', change: 30, trend: [26, 28, 30, 32, 34, 30, 34], industryAvg: '7 / week' },
        leadTimeForChanges: { value: 3.5, unit: ' hours', change: -22, trend: [4.5, 4.2, 4.0, 3.8, 3.6, 3.5, 3.5], industryAvg: '2.5 days' },
        changeFailureRate: { value: 1.8, unit: '%', change: -28, trend: [2.5, 2.3, 2.1, 2.0, 1.9, 1.8, 1.8], industryAvg: '15%' },
        meanTimeToRecovery: { value: 15, unit: ' minutes', change: -32, trend: [22, 20, 18, 17, 16, 15, 15], industryAvg: '4.2 hours' },
      },
      overallScore: 88,
    },
    'Last 15 days': {
      labels: ['Sep 26', 'Sep 28', 'Sep 30', 'Oct 02', 'Oct 05', 'Oct 08', 'Oct 10'],
      df: [24, 26, 28, 30, 32, 30, 32],
      lt: [4.8, 4.4, 4.2, 4.0, 3.8, 3.7, 3.6],
      cfr: [2.8, 2.5, 2.3, 2.1, 2.0, 1.9, 1.9],
      metrics: {
        deploymentFrequency: { value: 32, unit: '/week', change: 33, trend: [24, 26, 28, 30, 32, 30, 32], industryAvg: '7 / week' },
        leadTimeForChanges: { value: 3.6, unit: ' hours', change: -25, trend: [4.8, 4.4, 4.2, 4.0, 3.8, 3.7, 3.6], industryAvg: '2.5 days' },
        changeFailureRate: { value: 1.9, unit: '%', change: -32, trend: [2.8, 2.5, 2.3, 2.1, 2.0, 1.9, 1.9], industryAvg: '15%' },
        meanTimeToRecovery: { value: 16, unit: ' minutes', change: -33, trend: [24, 22, 20, 18, 17, 16, 16], industryAvg: '4.2 hours' },
      },
      overallScore: 86,
    },
    'Last 30 days': {
      labels: ['Sep 10', 'Sep 15', 'Sep 20', 'Sep 25', 'Oct 01', 'Oct 05', 'Oct 10'],
      df: [22, 24, 26, 28, 30, 28, 30],
      lt: [5.2, 4.8, 4.5, 4.3, 4.1, 4.0, 4.0],
      cfr: [3.2, 2.9, 2.6, 2.4, 2.2, 2.0, 2.0],
      metrics: {
        deploymentFrequency: { value: 30, unit: '/week', change: 36, trend: [22, 24, 26, 28, 30, 28, 30], industryAvg: '7 / week' },
        leadTimeForChanges: { value: 4.0, unit: ' hours', change: -23, trend: [5.2, 4.8, 4.5, 4.3, 4.1, 4.0, 4.0], industryAvg: '2.5 days' },
        changeFailureRate: { value: 2.0, unit: '%', change: -38, trend: [3.2, 2.9, 2.6, 2.4, 2.2, 2.0, 2.0], industryAvg: '15%' },
        meanTimeToRecovery: { value: 17, unit: ' minutes', change: -35, trend: [26, 24, 22, 20, 19, 18, 17], industryAvg: '4.2 hours' },
      },
      overallScore: 85,
    },
    'Last 60 days': {
      labels: ['Aug 10', 'Aug 20', 'Aug 30', 'Sep 10', 'Sep 20', 'Sep 30', 'Oct 10'],
      df: [20, 22, 24, 26, 28, 30, 29],
      lt: [6.5, 5.8, 5.2, 4.8, 4.5, 4.2, 4.1],
      cfr: [4.0, 3.5, 3.0, 2.6, 2.3, 2.1, 2.1],
      metrics: {
        deploymentFrequency: { value: 29, unit: '/week', change: 45, trend: [20, 22, 24, 26, 28, 30, 29], industryAvg: '7 / week' },
        leadTimeForChanges: { value: 4.1, unit: ' hours', change: -37, trend: [6.5, 5.8, 5.2, 4.8, 4.5, 4.2, 4.1], industryAvg: '2.5 days' },
        changeFailureRate: { value: 2.1, unit: '%', change: -47, trend: [4.0, 3.5, 3.0, 2.6, 2.3, 2.1, 2.1], industryAvg: '15%' },
        meanTimeToRecovery: { value: 18, unit: ' minutes', change: -40, trend: [30, 26, 24, 22, 20, 18, 18], industryAvg: '4.2 hours' },
      },
      overallScore: 82,
    },
    'Last 90 days': {
      labels: ['Jul 10', 'Jul 24', 'Aug 07', 'Aug 21', 'Sep 04', 'Sep 18', 'Oct 10'],
      df: [18, 22, 20, 28, 24, 30, 28],
      lt: [8.0, 6.0, 7.0, 5.0, 4.0, 4.5, 4.2],
      cfr: [5.0, 4.0, 3.5, 3.0, 2.5, 2.2, 2.1],
      metrics: {
        deploymentFrequency: { value: 28, unit: '/week', change: 55, trend: [18, 22, 20, 28, 24, 30, 28], industryAvg: '7 / week' },
        leadTimeForChanges: { value: 4.2, unit: ' hours', change: -47, trend: [8.0, 6.0, 7.0, 5.0, 4.0, 4.5, 4.2], industryAvg: '2.5 days' },
        changeFailureRate: { value: 2.1, unit: '%', change: -58, trend: [5.0, 4.0, 3.5, 3.0, 2.5, 2.2, 2.1], industryAvg: '15%' },
        meanTimeToRecovery: { value: 18, unit: ' minutes', change: -48, trend: [35, 30, 28, 25, 22, 20, 18], industryAvg: '4.2 hours' },
      },
      overallScore: 82,
    },
    'Last 6 months': {
      labels: ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
      df: [14, 16, 18, 22, 26, 28],
      lt: [9.5, 8.2, 7.0, 5.8, 4.6, 4.2],
      cfr: [6.2, 5.4, 4.5, 3.6, 2.8, 2.4],
      metrics: {
        deploymentFrequency: { value: 28, unit: '/week', change: 100, trend: [14, 16, 18, 22, 26, 28], industryAvg: '7 / week' },
        leadTimeForChanges: { value: 4.2, unit: ' hours', change: -56, trend: [9.5, 8.2, 7.0, 5.8, 4.6, 4.2], industryAvg: '2.5 days' },
        changeFailureRate: { value: 2.4, unit: '%', change: -61, trend: [6.2, 5.4, 4.5, 3.6, 2.8, 2.4], industryAvg: '15%' },
        meanTimeToRecovery: { value: 18, unit: ' minutes', change: -55, trend: [40, 34, 28, 24, 20, 18], industryAvg: '4.2 hours' },
      },
      overallScore: 78,
    },
    'Last 1 year': {
      labels: ['Nov', 'Jan', 'Mar', 'May', 'Jul', 'Sep', 'Oct'],
      df: [10, 12, 15, 18, 22, 26, 28],
      lt: [12.0, 10.5, 9.0, 7.2, 5.5, 4.5, 4.2],
      cfr: [8.5, 7.2, 6.0, 4.8, 3.5, 2.5, 2.1],
      metrics: {
        deploymentFrequency: { value: 28, unit: '/week', change: 180, trend: [10, 12, 15, 18, 22, 26, 28], industryAvg: '7 / week' },
        leadTimeForChanges: { value: 4.2, unit: ' hours', change: -65, trend: [12.0, 10.5, 9.0, 7.2, 5.5, 4.5, 4.2], industryAvg: '2.5 days' },
        changeFailureRate: { value: 2.1, unit: '%', change: -75, trend: [8.5, 7.2, 6.0, 4.8, 3.5, 2.5, 2.1], industryAvg: '15%' },
        meanTimeToRecovery: { value: 18, unit: ' minutes', change: -64, trend: [50, 42, 34, 28, 22, 20, 18], industryAvg: '4.2 hours' },
      },
      overallScore: 72,
    },
    'All time': {
      labels: ['2023', '2024 Q1', '2024 Q2', '2024 Q3', '2024 Q4', '2025', '2026'],
      df: [8, 12, 16, 20, 24, 26, 28],
      lt: [14.0, 11.0, 8.5, 6.8, 5.2, 4.5, 4.2],
      cfr: [10.0, 8.0, 6.2, 4.5, 3.2, 2.4, 2.1],
      metrics: {
        deploymentFrequency: { value: 28, unit: '/week', change: 250, trend: [8, 12, 16, 20, 24, 26, 28], industryAvg: '7 / week' },
        leadTimeForChanges: { value: 4.2, unit: ' hours', change: -70, trend: [14.0, 11.0, 8.5, 6.8, 5.2, 4.5, 4.2], industryAvg: '2.5 days' },
        changeFailureRate: { value: 2.1, unit: '%', change: -79, trend: [10.0, 8.0, 6.2, 4.5, 3.2, 2.4, 2.1], industryAvg: '15%' },
        meanTimeToRecovery: { value: 18, unit: ' minutes', change: -70, trend: [60, 48, 38, 30, 24, 20, 18], industryAvg: '4.2 hours' },
      },
      overallScore: 75,
    },
  };

  const preset = dateRangePresets[dateRange] || dateRangePresets['Last 30 days'];


  const filteredDeployments = baseData.deployments.filter(d => {
    if (rangeMs !== Infinity && now - new Date(d.time).getTime() > rangeMs) return false;
    if (envFilter !== 'All' && d.environment !== envFilter) return false;
    if (statusFilter !== 'All' && d.status !== statusFilter) return false;
    if (q) {
      return (
        String(d.id).includes(q) ||
        d.commit.toLowerCase().includes(q) ||
        d.branch.toLowerCase().includes(q) ||
        d.environment.toLowerCase().includes(q) ||
        d.triggeredBy.toLowerCase().includes(q) ||
        d.status.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredEnvironments = baseData.environments.filter(e => {
    if (!q) return true;
    return e.name.toLowerCase().includes(q) || e.status.toLowerCase().includes(q);
  });

  const filteredServices = baseData.services.filter(s => {
    if (!q) return true;
    return s.name.toLowerCase().includes(q) || s.uptime.toLowerCase().includes(q);
  });

  const data = {
    ...baseData,
    deployments: filteredDeployments,
    environments: filteredEnvironments,
    services: filteredServices,
    metrics: customData?.metrics || preset.metrics || baseData.metrics,
    doraScore: customData?.doraScore || {
      ...baseData.doraScore,
      overall: preset.overallScore ?? baseData.doraScore.overall,
    },
    doraTrends: customData?.doraTrends || {
      labels: preset.labels,
      deploymentFrequency: preset.df,
      leadTime: preset.lt,
      changeFailureRate: preset.cfr,
    },
  };

  return (
    <DataContext.Provider value={{
      data,
      baseData,
      hasData,
      dateRange,
      setDateRange: changeDateRange,
      searchQuery,
      setSearchQuery,
      envFilter,
      setEnvFilter,
      statusFilter,
      setStatusFilter,
      notifications,
      addNotification,
      dismissNotification,
      markAllNotificationsRead,
      markNotificationRead,
      clearAllNotifications,
      loadData,
      loadDefault,
      clearData,
      addDeployment,
      removeDeployment,
      toggleEnvStatus,
      rollbackDeployment,
    }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  return useContext(DataContext);
}

