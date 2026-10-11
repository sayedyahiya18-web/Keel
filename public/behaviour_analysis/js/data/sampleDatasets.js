/**
 * Pre-configured rich datasets for KEEL Behaviour Analysis module.
 * Default matches the attached UI reference numbers precisely!
 */

export const DEFAULT_SAAS_BENCHMARK = {
  name: "SaaS Product Benchmark (Default)",
  description: "Comprehensive SaaS telemetry matching reference metrics (12.4K Users, 48.2K Events)",
  kpis: {
    totalUsers: 12482,
    totalUsersDelta: 12,
    totalEvents: 48220,
    totalEventsDelta: 8,
    avgDurationSec: 272, // 4m 32s
    avgDurationDelta: -8,
    featureAdoption: 62,
    featureAdoptionDelta: 6,
    activeUsers: 12400,
    activeUsersDelta: 12,
    newUsers: 3200,
    newUsersDelta: 18,
    retentionRate: 46,
    retentionRateDelta: 6,
    returningUsers: 8272,
    returningUsersDelta: 4,
    uniqueEvents: 21,
    eventConversion: 12.6,
    avgEventValue: 2.4,
    avgTimeToUse: "1d 4h",
    avgTimeToUseDelta: 12,
    featureEngagement: 78,
    featureEngagementDelta: 5,
    unusedFeatures: "3/12",
    unusedFeaturesDelta: 2
  },
  kpiRow: [
    { label: "Active Users", value: "12.4K", delta: "↑ 12%", deltaType: "green", sparkline: [4, 6, 5, 8, 7, 10, 12, 11, 14], color: "#10b981" },
    { label: "New Users", value: "3.2K", delta: "↑ 18%", deltaType: "green", sparkline: [3, 4, 6, 5, 7, 8, 10, 9, 12], color: "#3b82f6" },
    { label: "Retention Rate", value: "46%", delta: "↑ 6%", deltaType: "green", sparkline: [5, 5, 6, 7, 6, 8, 9, 8, 10], color: "#8b5cf6" },
    { label: "Avg. Session Duration", value: "4m 32s", delta: "↓ 8%", deltaType: "red", sparkline: [12, 10, 11, 9, 8, 8, 7, 7, 6], color: "#ef4444" }
  ],
  userGrowthTrend: {
    dates: ["Oct 1", "Oct 5", "Oct 10", "Oct 15", "Oct 20", "Oct 25", "Oct 30"],
    series: [
      { name: "New Users", color: "#3b82f6", values: [4200, 6800, 8900, 7400, 9600, 11800, 13400] },
      { name: "Returning Users", color: "#94a3b8", values: [2400, 3900, 4800, 5600, 6400, 7800, 8900] }
    ]
  },
  userSegmentsDonut: {
    totalText: "12.4K",
    subText: "Users",
    slices: [
      { label: "New Users", percent: 28, color: "#3b82f6" },
      { label: "Active Core", percent: 34, color: "#06b6d4" },
      { label: "At Risk", percent: 18, color: "#f59e0b" },
      { label: "Power Users", percent: 12, color: "#8b5cf6" },
      { label: "Churned", percent: 8, color: "#ef4444" }
    ]
  },
  featureAdoptionBars: [
    { name: "Payment Flow", percent: 78 },
    { name: "Student Portal", percent: 64 },
    { name: "Attendance", percent: 52 },
    { name: "Notifications", percent: 46 },
    { name: "Analytics", percent: 38 },
    { name: "Assignments", percent: 32 }
  ],
  userFlowSteps: {
    steps: [
      { name: "Homepage", users: "12.4K", pct: "100%" },
      { name: "Sign Up", users: "8.1K", pct: "65%" },
      { name: "Add Details", users: "6.3K", pct: "51%" }
    ],
    branches: [
      { name: "Start Payment", users: "4.2K", pct: "34%", type: "success" },
      { name: "Drop Off", users: "2.1K", pct: "17%", type: "drop" }
    ]
  },
  retentionCohortMini: {
    headers: ["W0", "W1", "W2", "W3", "W4", "W5"],
    rows: [
      { week: "Week 0", values: [100, 72, 61, 48, 40, 34] },
      { week: "Week 1", values: [100, 68, 54, 43, 37, null] },
      { week: "Week 2", values: [100, 62, 49, 41, null, null] },
      { week: "Week 3", values: [100, 58, 46, null, null, null] },
      { week: "Week 4", values: [100, 52, null, null, null, null] }
    ]
  },
  userJourneyInsights: [
    {
      icon: "hexagon",
      color: "#3b82f6",
      title: "High Intent Users",
      change: "↑ 24%",
      changeType: "green",
      users: "2.3K users",
      desc: "Viewed pricing + started payment"
    },
    {
      icon: "target",
      color: "#ef4444",
      title: "Drop-off Point",
      change: "↑ 8%",
      changeType: "red",
      users: "17% users",
      desc: "Mostly at payment method step"
    },
    {
      icon: "shield",
      color: "#06b6d4",
      title: "Power Users",
      change: "↑ 32%",
      changeType: "green",
      users: "1.4K users",
      desc: "Use 5+ core features regularly"
    },
    {
      icon: "alert",
      color: "#f59e0b",
      title: "At Risk Users",
      change: "↑ 12%",
      changeType: "red",
      users: "2.1K users",
      desc: "No activity in last 7 days"
    }
  ],
  topUserActions: [
    { num: 1, event: "view_homepage", users: "12.4K", change: "↑ 12%", changeType: "green" },
    { num: 2, event: "login_success", users: "8.1K", change: "↑ 8%", changeType: "green" },
    { num: 3, event: "view_attendance", users: "6.3K", change: "↑ 18%", changeType: "green" },
    { num: 4, event: "start_payment", users: "4.2K", change: "↓ 6%", changeType: "red" },
    { num: 5, event: "add_student", users: "3.8K", change: "↑ 14%", changeType: "green" }
  ],
  devicePlatformDonut: {
    totalText: "12.4K",
    subText: "Total Users",
    slices: [
      { label: "Mobile", percent: 62, color: "#3b82f6" },
      { label: "Desktop", percent: 28, color: "#06b6d4" },
      { label: "Tablet", percent: 8, color: "#cbd5e1" },
      { label: "Others", percent: 2, color: "#475569" }
    ]
  },
  geographicDistribution: {
    regions: [
      { name: "Karnataka", percent: 28, color: "#3b82f6" },
      { name: "Maharashtra", percent: 18, color: "#06b6d4" },
      { name: "Delhi", percent: 12, color: "#60a5fa" },
      { name: "Tamil Nadu", percent: 10, color: "#93c5fd" },
      { name: "Uttar Pradesh", percent: 8, color: "#bfdbfe" },
      { name: "Others", percent: 24, color: "#64748b" }
    ]
  },
  activityTrend: [
    { date: "Oct 1", activeUsers: 2100, pageViews: 4200 },
    { date: "Oct 5", activeUsers: 2800, pageViews: 5100 },
    { date: "Oct 10", activeUsers: 3400, pageViews: 5900 },
    { date: "Oct 15", activeUsers: 4100, pageViews: 6800 },
    { date: "Oct 20", activeUsers: 4800, pageViews: 7400 },
    { date: "Oct 25", activeUsers: 5400, pageViews: 8200 },
    { date: "Oct 30", activeUsers: 6200, pageViews: 9100 }
  ],
  topUserFlows: [
    { name: "Landing Page", percent: 100, count: "12.4K", raw: 12400 },
    { name: "Sign Up", percent: 62, count: "7.6K", raw: 7600 },
    { name: "Complete Profile", percent: 48, count: "5.8K", raw: 5800 },
    { name: "Create Project", percent: 34, count: "4.2K", raw: 4200 },
    { name: "Use Core Feature", percent: 28, count: "3.5K", raw: 3500 },
    { name: "Return User", percent: 18, count: "2.2K", raw: 2200 }
  ],
  eventsTable: [
    { id: "ev_1", name: "page_view", type: "Autocapture", count: "12,420", rawCount: 12420, uniqueUsers: "8,210", rawUsers: 8210, convRate: "100%", lastSeen: "2 min ago" },
    { id: "ev_2", name: "sign_up", type: "Custom", count: "3,820", rawCount: 3820, uniqueUsers: "3,610", rawUsers: 3610, convRate: "62%", lastSeen: "5 min ago" },
    { id: "ev_3", name: "project_created", type: "Custom", count: "2,140", rawCount: 2140, uniqueUsers: "1,980", rawUsers: 1980, convRate: "34%", lastSeen: "8 min ago" },
    { id: "ev_4", name: "file_uploaded", type: "Custom", count: "1,920", rawCount: 1920, uniqueUsers: "1,600", rawUsers: 1600, convRate: "28%", lastSeen: "12 min ago" },
    { id: "ev_5", name: "generate_prd", type: "Custom", count: "1,480", rawCount: 1480, uniqueUsers: "1,320", rawUsers: 1320, convRate: "24%", lastSeen: "18 min ago" },
    { id: "ev_6", name: "ai_copilot_chat", type: "Custom", count: "1,210", rawCount: 1210, uniqueUsers: "1,050", rawUsers: 1050, convRate: "20%", lastSeen: "25 min ago" }
  ],
  usersDirectory: [
    { id: "usr_1", name: "Yahiya Khadri", initials: "YK", email: "yahiya@example.com", signupDate: "Sep 10, 2026", lastActive: "2 min ago", devices: ["desktop", "mobile"], status: "Active", avatarClass: "avatar-blue" },
    { id: "usr_2", name: "Aarav Mehta", initials: "AM", email: "aarav@example.com", signupDate: "Sep 8, 2026", lastActive: "12 min ago", devices: ["desktop"], status: "Active", avatarClass: "avatar-teal" },
    { id: "usr_3", name: "Priya Sharma", initials: "PS", email: "priya@example.com", signupDate: "Sep 3, 2026", lastActive: "1 hour ago", devices: ["mobile"], status: "Active", avatarClass: "avatar-purple" },
    { id: "usr_4", name: "Rohan Kulkarni", initials: "RK", email: "rohan@example.com", signupDate: "Aug 28, 2026", lastActive: "2 hours ago", devices: ["desktop", "mobile"], status: "Active", avatarClass: "avatar-amber" },
    { id: "usr_5", name: "Sneha Nair", initials: "SN", email: "sneha@example.com", signupDate: "Aug 25, 2026", lastActive: "3 hours ago", devices: ["desktop"], status: "Inactive", avatarClass: "avatar-rose" },
    { id: "usr_6", name: "Vikram Singh", initials: "VS", email: "vikram@example.com", signupDate: "Aug 20, 2026", lastActive: "5 hours ago", devices: ["desktop", "mobile"], status: "Active", avatarClass: "avatar-blue" },
    { id: "usr_7", name: "Ananya Roy", initials: "AR", email: "ananya@example.com", signupDate: "Aug 18, 2026", lastActive: "1 day ago", devices: ["mobile"], status: "Active", avatarClass: "avatar-teal" },
    { id: "usr_8", name: "Kabir Das", initials: "KD", email: "kabir@example.com", signupDate: "Aug 15, 2026", lastActive: "2 days ago", devices: ["desktop"], status: "Active", avatarClass: "avatar-purple" }
  ],
  featuresList: [
    { id: "feat_1", name: "Create Project", icon: "folder-plus", iconColor: "#3b82f6", users: "7,620", rawUsers: 7620, adoption: "62%", engagement: "84%", avgTime: "4m 12s", trend: [10, 14, 18, 22, 26, 32] },
    { id: "feat_2", name: "Upload File", icon: "upload-cloud", iconColor: "#a855f7", users: "6,040", rawUsers: 6040, adoption: "55%", engagement: "70%", avgTime: "3m 12s", trend: [12, 11, 15, 18, 20, 24] },
    { id: "feat_3", name: "Generate PRD", icon: "file-text", iconColor: "#06b6d4", users: "5,420", rawUsers: 5420, adoption: "43%", engagement: "71%", avgTime: "5m 18s", trend: [8, 12, 16, 21, 25, 30] },
    { id: "feat_4", name: "AI Chat / PM Copilot", icon: "message-square", iconColor: "#3b82f6", users: "4,980", rawUsers: 4980, adoption: "40%", engagement: "68%", avgTime: "6m 14s", trend: [14, 18, 22, 26, 31, 35] },
    { id: "feat_5", name: "Export Document", icon: "download", iconColor: "#ec4899", users: "3,240", rawUsers: 3240, adoption: "26%", engagement: "52%", avgTime: "2m 40s", trend: [7, 9, 10, 12, 14, 16] },
    { id: "feat_6", name: "Team Collaboration", icon: "users", iconColor: "#10b981", users: "2,980", rawUsers: 2980, adoption: "24%", engagement: "49%", avgTime: "3m 06s", trend: [6, 8, 9, 11, 13, 15] }
  ],
  funnelSteps: [
    { stepNum: 1, name: "Landing Page", users: "12,482", rawUsers: 12482, percent: 100, convRate: "100%", dropoff: "-39%", avgTime: "2 min 02s" },
    { stepNum: 2, name: "Sign Up", users: "7,620", rawUsers: 7620, percent: 61, convRate: "61%", dropoff: "-10%", avgTime: "2 min 48s" },
    { stepNum: 3, name: "Complete Profile", users: "6,840", rawUsers: 6840, percent: 55, convRate: "55%", dropoff: "-38%", avgTime: "3 min 15s" },
    { stepNum: 4, name: "Create Project", users: "4,210", rawUsers: 4210, percent: 34, convRate: "34%", dropoff: "-16%", avgTime: "2 days" },
    { stepNum: 5, name: "Use Core Feature", users: "3,520", rawUsers: 3520, percent: 28, convRate: "28%", dropoff: "-16%", avgTime: "2m 24s" }
  ],
  cohortHeatmap: {
    headers: ["Cohort", "Week 0", "Week 1", "Week 2", "Week 3", "Week 4", "Week 5", "Week 6", "Week 7", "Week 8", "Week 9", "Week 10", "Week 11"],
    rows: [
      { cohort: "Aug 16, 2026", values: [100, 68, 54, 48, 42, 38, 34, 32, 30, 28, 26, 24] },
      { cohort: "Aug 23, 2026", values: [100, 66, 52, 46, 40, 36, 32, 30, 26, 24, 22, 20] },
      { cohort: "Aug 30, 2026", values: [100, 64, 50, 44, 38, 34, 30, 28, 25, 22, 20, 18] },
      { cohort: "Sep 6, 2026", values: [100, 60, 48, 42, 36, 32, 28, 24, 20, 18, 16, 14] },
      { cohort: "Sep 13, 2026", values: [100, 58, 44, 38, 34, 28, 24, 20, 16, 14, 12, 10] },
      { cohort: "Sep 20, 2026", values: [100, 54, 40, 34, 28, 24, 20, 16, 14, 12, 10, 8] }
    ]
  },
  segmentsList: [
    { id: "seg_all", name: "All Users", count: "12,482", rawCount: 12482, pct: 100, description: "All registered and anonymous users across platforms." },
    { id: "seg_active", name: "Active Users", count: "7,620", rawCount: 7620, pct: 61, description: "Users who visited within the last 30 days." },
    { id: "seg_new", name: "New Users", count: "4,210", rawCount: 4210, pct: 34, description: "Users who signed up within the last 14 days." },
    { id: "seg_returning", name: "Returning Users", count: "8,272", rawCount: 8272, pct: 66, description: "Users with repeat sessions across multiple weeks." },
    { 
      id: "seg_high_intent", 
      name: "High Intent Users", 
      count: "2,840", 
      rawCount: 2840, 
      pct: 23, 
      description: "Users who created a project and used core features within 7 days.",
      updatedTime: "Last updated 2 hours ago",
      conditions: [
        { prefix: "IF", field: "Event performed", operator: "is", value: "Create Project", freq: "at least once" },
        { prefix: "AND", field: "Event performed", operator: "is", value: "Generate PRD", freq: "at least once" },
        { prefix: "AND", field: "Time since signup", operator: "less than", value: "7 days", freq: "" }
      ]
    },
    { id: "seg_churn", name: "Churn Risk", count: "1,120", rawCount: 1120, pct: 9, description: "Users inactive for >14 days after initial onboarding." },
    { id: "seg_power", name: "Power Users", count: "1,960", rawCount: 1960, pct: 16, description: "Top 15% most active users by weekly sessions." },
    { id: "seg_mobile", name: "Mobile Users", count: "5,420", rawCount: 5420, pct: 43, description: "Users primarily accessing via mobile browser or app." }
  ],
  productInsights: {
    keyInsights: [
      { id: "ki_1", type: "growth", title: "Sign-up conversion increased by 12%", description: "More users are completing the sign-up flow this month." },
      { id: "ki_2", type: "critical", title: "Drop-off at profile step", description: "38% of users drop off during profile completion." },
      { id: "ki_3", type: "info", title: "Mobile users are 2.3x more active", description: "Higher engagement across features." }
    ],
    trendingFeedback: [
      { tag: "UX/UI", count: 124 },
      { tag: "Performance", count: 96 },
      { tag: "Feature Request", count: 82 },
      { tag: "Integrations", count: 64 },
      { tag: "Mobile App", count: 58 },
      { tag: "Pricing", count: 42 }
    ],
    aiSummary: "User engagement is up 12% this month, driven by improved onboarding and increased mobile usage. Focus on reducing drop-off at the profile step and addressing performance issues."
  },
  userFlowSankey: {
    steps: [
      { name: "Landing Page", count: "12.4K", raw: 12400 },
      { name: "Sign Up", count: "7.6K", raw: 7600 },
      { name: "Complete Profile", count: "5.1K", raw: 5100 },
      { name: "Create Project", count: "3.4K", raw: 3400 },
      { name: "Use Core Feature", count: "2.8K", raw: 2800 }
    ],
    branches: [
      { from: "Landing Page", to: "Explore", count: "4.2K", pct: "34%" },
      { from: "Landing Page", to: "Drop off", count: "600", pct: "5%" },
      { from: "Sign Up", to: "Complete Profile", count: "5.1K", pct: "67%" },
      { from: "Sign Up", to: "Create Project", count: "3.4K", pct: "38%" },
      { from: "Sign Up", to: "Use Core Feature", count: "2.8K", pct: "31%" }
    ],
    dropoffInsights: [
      { label: "Sign Up → Explore", dropoff: "24% drop-off" },
      { label: "Explore → Create Project", dropoff: "31% drop-off" },
      { label: "Create Project → Core Feature", dropoff: "41% drop-off" },
      { label: "Profile → Core Feature", dropoff: "28% drop-off" },
      { label: "Landing → Sign Up", dropoff: "38% drop-off" }
    ]
  },
  featureUsage: {
    breakdown: [
      { name: "Search", percent: 72, count: "8.4K", sessions: "24.1K", delta: "+12%" },
      { name: "Upload File", percent: 61, count: "7.2K", sessions: "19.4K", delta: "+8%" },
      { name: "Create Project", percent: 48, count: "5.6K", sessions: "14.1K", delta: "+5%" },
      { name: "Share", percent: 34, count: "4.1K", sessions: "9.8K", delta: "+3%" },
      { name: "Integrations", percent: 26, count: "3.2K", sessions: "6.8K", delta: "+1%" },
      { name: "Export", percent: 18, count: "2.1K", sessions: "4.5K", delta: "+4%" },
      { name: "AI Assistant", percent: 15, count: "1.8K", sessions: "3.8K", delta: "+15%" },
      { name: "Settings", percent: 12, count: "1.4K", sessions: "2.9K", delta: "0%" }
    ],
    trendDates: ["Sep 1", "Sep 7", "Sep 14", "Sep 21", "Sep 28"],
    trendSeries: [
      { name: "Search", color: "#f97316", values: [55, 60, 65, 68, 72] },
      { name: "Upload File", color: "#f59e0b", values: [48, 52, 56, 59, 61] },
      { name: "Create Project", color: "#06b6d4", values: [38, 41, 44, 46, 48] },
      { name: "Share", color: "#ec4899", values: [24, 27, 29, 31, 34] },
      { name: "Export", color: "#a855f7", values: [12, 14, 15, 17, 18] }
    ],
    engagementDonut: {
      total: "48.2K",
      slices: [
        { label: "Search", percent: 38, color: "#f97316" },
        { label: "Upload", percent: 28, color: "#f59e0b" },
        { label: "Create", percent: 19, color: "#06b6d4" },
        { label: "Share", percent: 12, color: "#ec4899" },
        { label: "Others", percent: 23, color: "#64748b" }
      ]
    }
  },
  funnels: {
    activeFunnelName: "Sign Up Funnel",
    conversionRate: 23,
    conversionDelta: 5,
    steps: [
      { name: "Landing Page", users: "12,400", rawUsers: 12400, percent: 100, convRate: "100%", dropoff: "-", avgTime: "1m 12s" },
      { name: "Sign Up", users: "7,600", rawUsers: 7600, percent: 61, convRate: "61%", dropoff: "4,800", avgTime: "2m 34s" },
      { name: "Verify Email", users: "5,400", rawUsers: 5400, percent: 44, convRate: "71%", dropoff: "2,200", avgTime: "45s" },
      { name: "Complete Profile", users: "3,100", rawUsers: 3100, percent: 25, convRate: "57%", dropoff: "2,300", avgTime: "3m 18s" },
      { name: "First Project", users: "2,800", rawUsers: 2800, percent: 23, convRate: "90%", dropoff: "300", avgTime: "2m 10s" }
    ],
    variations: [
      { name: "Default Funnel", conversion: "23%", delta: "+5%" },
      { name: "Short Onboarding", conversion: "28%", delta: "+8%" },
      { name: "Social Sign Up", conversion: "31%", delta: "+11%" },
      { name: "Mobile Onboarding", conversion: "19%", delta: "-3%" },
      { name: "A/B Test - New", conversion: "26%", delta: "+4%" }
    ],
    conversionTrend: [
      { date: "Sep 20", value: 18 },
      { date: "Sep 22", value: 19 },
      { date: "Sep 24", value: 21 },
      { date: "Sep 26", value: 20 },
      { date: "Sep 28", value: 22 },
      { date: "Sep 30", value: 23 }
    ]
  },
  cohorts: {
    type: "Weekly",
    headers: ["Cohort", "Users", "W0", "W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8", "W9", "W10", "W11"],
    matrix: [
      { label: "Aug 1", users: "2,140", values: [100, 72, 61, 54, 48, 42, 38, 34, 31, 29, 26, 24] },
      { label: "Aug 8", users: "2,320", values: [100, 68, 58, 50, 45, 39, 35, 32, 28, 25, 22, 19] },
      { label: "Aug 15", users: "2,480", values: [100, 75, 64, 56, 51, 46, 41, 37, 34, 31, 28, null] },
      { label: "Aug 22", users: "2,610", values: [100, 70, 60, 52, 47, 41, 37, 33, 30, 27, null, null] },
      { label: "Aug 29", users: "2,790", values: [100, 73, 63, 55, 49, 43, 39, 35, 31, null, null, null] },
      { label: "Sep 5", users: "2,950", values: [100, 69, 59, 51, 46, 40, 36, null, null, null, null, null] }
    ],
    insights: {
      week1: { value: "68%", delta: "+4%" },
      month1: { value: "42%", delta: "-2%" },
      month3: { value: "28%", delta: "+3%" },
      bestCohort: "Aug 15",
      bestCohortNote: "Highest 3-month retention"
    },
    retentionMetrics: [
      { period: "Day 1", value: "58%" },
      { period: "Day 7", value: "44%" },
      { period: "Week 2", value: "38%" },
      { period: "Week 4", value: "32%" },
      { period: "Week 8", value: "26%" },
      { period: "Week 12", value: "21%" }
    ]
  },
  sessionReplays: [
    {
      id: "sess_1",
      userId: "user_2947",
      duration: "3m 12s",
      durationSec: 192,
      timestamp: "2 min ago",
      device: "Desktop",
      browser: "Chrome 128",
      pagesCount: 4,
      location: "Bengaluru, IN",
      events: [
        { time: "0:00", timeSec: 0, type: "Page View", name: "Dashboard", icon: "monitor" },
        { time: "0:12", timeSec: 12, type: "Click", name: "Create Project Button", icon: "mouse-pointer" },
        { time: "0:35", timeSec: 35, type: "Input", name: "Project Name: 'Fintech Hub'", icon: "edit-3" },
        { time: "1:15", timeSec: 75, type: "Input", name: "Project Description", icon: "edit-3" },
        { time: "2:04", timeSec: 124, type: "Click", name: "Submit Project", icon: "play-circle" }
      ]
    },
    {
      id: "sess_2",
      userId: "user_1120",
      duration: "1m 48s",
      durationSec: 108,
      timestamp: "8 min ago",
      device: "Mobile",
      browser: "Safari Mobile",
      pagesCount: 3,
      location: "San Francisco, US",
      events: [
        { time: "0:00", timeSec: 0, type: "Page View", name: "Mobile Home", icon: "smartphone" },
        { time: "0:22", timeSec: 22, type: "Click", name: "Upload Document", icon: "upload-cloud" },
        { time: "0:58", timeSec: 58, type: "Click", name: "Confirm Upload", icon: "check-circle" }
      ]
    },
    {
      id: "sess_3",
      userId: "user_6721",
      duration: "2m 12s",
      durationSec: 132,
      timestamp: "15 min ago",
      device: "Desktop",
      browser: "Firefox 130",
      pagesCount: 3,
      location: "London, UK",
      events: [
        { time: "0:00", timeSec: 0, type: "Page View", name: "Sign Up Flow", icon: "lock" },
        { time: "0:45", timeSec: 45, type: "Click", name: "Google SSO Auth", icon: "check-circle" },
        { time: "1:40", timeSec: 100, type: "Click", name: "Complete Onboarding", icon: "arrow-right" }
      ]
    },
    {
      id: "sess_4",
      userId: "user_3992",
      duration: "2m 12s",
      durationSec: 132,
      timestamp: "24 min ago",
      device: "Mobile",
      browser: "Chrome Mobile",
      pagesCount: 2,
      location: "Berlin, DE",
      events: [
        { time: "0:00", timeSec: 0, type: "Page View", name: "Features Overview", icon: "monitor" },
        { time: "0:30", timeSec: 30, type: "Click", name: "Explore PRD Generator", icon: "file-text" },
        { time: "1:15", timeSec: 75, type: "Click", name: "Run Sample", icon: "play-circle" }
      ]
    },
    {
      id: "sess_5",
      userId: "user_6810",
      duration: "4m 06s",
      durationSec: 246,
      timestamp: "30 min ago",
      device: "Desktop",
      browser: "Edge 128",
      pagesCount: 5,
      location: "Tokyo, JP",
      events: [
        { time: "0:00", timeSec: 0, type: "Page View", name: "Analytics Canvas", icon: "bar-chart" },
        { time: "1:10", timeSec: 70, type: "Click", name: "Filter by Date Range", icon: "calendar" },
        { time: "2:20", timeSec: 140, type: "Click", name: "Export CSV Report", icon: "download" }
      ]
    },
    {
      id: "sess_6",
      userId: "user_4431",
      duration: "3m 30s",
      durationSec: 210,
      timestamp: "1 hour ago",
      device: "Desktop",
      browser: "Chrome 128",
      pagesCount: 4,
      location: "Sydney, AU",
      events: [
        { time: "0:00", timeSec: 0, type: "Page View", name: "Team Settings", icon: "users" },
        { time: "0:45", timeSec: 45, type: "Click", name: "Invite Teammate", icon: "user-plus" },
        { time: "1:55", timeSec: 115, type: "Click", name: "Assign Admin Role", icon: "shield" }
      ]
    }
  ],
  segments: [
    {
      id: "seg_all",
      name: "All Users",
      count: "12,482",
      rawCount: 12482,
      pct: 100,
      description: "All registered and active user accounts across all platforms.",
      avgSession: "2m 14s",
      adoption: "62%",
      conditions: [
        { prefix: "IF", field: "User status", operator: "is", value: "Registered", freq: "" }
      ]
    },
    {
      id: "seg_active",
      name: "Active Users",
      count: "7,620",
      rawCount: 7620,
      pct: 61,
      description: "Users who visited and triggered events in the last 30 days.",
      avgSession: "3m 45s",
      adoption: "74%",
      conditions: [
        { prefix: "IF", field: "Last active", operator: "less than", value: "30 days", freq: "" }
      ]
    },
    {
      id: "seg_new",
      name: "New Users",
      count: "4,210",
      rawCount: 4210,
      pct: 34,
      description: "Users who signed up in the last 14 days and completed initial onboarding.",
      avgSession: "2m 50s",
      adoption: "55%",
      conditions: [
        { prefix: "IF", field: "Signup date", operator: "less than", value: "14 days", freq: "" }
      ]
    },
    {
      id: "seg_returning",
      name: "Returning Users",
      count: "8,272",
      rawCount: 8272,
      pct: 66,
      description: "Users who have multiple recorded sessions across more than one week.",
      avgSession: "4m 10s",
      adoption: "81%",
      conditions: [
        { prefix: "IF", field: "Total sessions", operator: "greater than", value: "3", freq: "" }
      ]
    },
    {
      id: "seg_high_intent",
      name: "High Intent Users",
      count: "2,840",
      rawCount: 2840,
      pct: 23,
      description: "Users who created a project and used core features within 7 days.",
      avgSession: "5m 12s",
      adoption: "89%",
      updatedTime: "Last updated 2 hours ago",
      conditions: [
        { prefix: "IF", field: "Event performed", operator: "is", value: "Create Project", freq: "at least once" },
        { prefix: "AND", field: "Event performed", operator: "is", value: "Generate PRD", freq: "at least once" },
        { prefix: "AND", field: "Time since signup", operator: "less than", value: "7 days", freq: "" }
      ]
    },
    {
      id: "seg_churn",
      name: "Churn Risk",
      count: "1,120",
      rawCount: 1120,
      pct: 9,
      description: "Users whose activity dropped by >50% over the last 14 days.",
      avgSession: "1m 15s",
      adoption: "28%",
      conditions: [
        { prefix: "IF", field: "Days inactive", operator: "greater than", value: "14 days", freq: "" }
      ]
    },
    {
      id: "seg_power",
      name: "Power Users",
      count: "1,960",
      rawCount: 1960,
      pct: 16,
      description: "Top cohort of users with >15 sessions per week creating collaborative assets.",
      avgSession: "7m 30s",
      adoption: "95%",
      conditions: [
        { prefix: "IF", field: "Weekly sessions", operator: "greater than", value: "15", freq: "" },
        { prefix: "AND", field: "Projects created", operator: "greater than", value: "5", freq: "" }
      ]
    },
    {
      id: "seg_mobile",
      name: "Mobile Users",
      count: "5,420",
      rawCount: 5420,
      pct: 43,
      description: "Users who primarily log in and perform actions via iOS or Android devices.",
      avgSession: "2m 30s",
      adoption: "60%",
      conditions: [
        { prefix: "IF", field: "Primary device", operator: "is", value: "Mobile", freq: "" }
      ]
    }
  ],
  insights: [
    {
      id: "ins_1",
      priority: "High",
      title: "High drop-off after sign up",
      description: "38% of users drop off after the signup step without completing onboarding.",
      metric: "38% drop-off",
      category: "Conversion Friction",
      recommendationId: "opp_1"
    },
    {
      id: "ins_2",
      priority: "High",
      title: "Low usage of core feature",
      description: "Only 28% of active users use the core feature within their first 7 days.",
      metric: "28% adoption",
      category: "Feature Adoption",
      recommendationId: "opp_2"
    },
    {
      id: "ins_3",
      priority: "Medium",
      title: "Mobile users have lower retention",
      description: "Mobile retention is 20% lower than desktop across cohorts.",
      metric: "-20% mobile retention",
      category: "Platform Disparity",
      recommendationId: "opp_3"
    },
    {
      id: "ins_4",
      priority: "Medium",
      title: "Inactive users increasing",
      description: "20% of users became inactive within 2 weeks of sign up.",
      metric: "20% inactive",
      category: "Churn Risk",
      recommendationId: "opp_4"
    },
    {
      id: "ins_5",
      priority: "Low",
      title: "Strong engagement from power users",
      description: "Power users create 5x more projects and upload 4x more datasets.",
      metric: "5x project creation",
      category: "Expansion Opportunity",
      recommendationId: "opp_5"
    }
  ],
  opportunities: [
    {
      id: "opp_1",
      priority: "High",
      title: "Simplify onboarding flow",
      description: "Reduce sign up steps, eliminate redundant fields, and add an interactive progress checklist.",
      potentialLift: "+14% onboarding completion",
      action: "Streamline Registration Steps"
    },
    {
      id: "opp_2",
      priority: "High",
      title: "Improve core feature discoverability",
      description: "Surface core feature onboarding and guided templates directly on the dashboard home screen.",
      potentialLift: "+18% feature adoption",
      action: "Add Interactive Walkthrough"
    },
    {
      id: "opp_3",
      priority: "Medium",
      title: "Optimize mobile experience",
      description: "Fix viewport overflow and touch target latency in navigation drawer and data tables.",
      potentialLift: "+11% mobile retention",
      action: "Mobile UX Responsive Audit"
    },
    {
      id: "opp_4",
      priority: "Medium",
      title: "Re-engagement campaign",
      description: "Trigger automated nudges and personalized email digests to inactive users at Day 7.",
      potentialLift: "+8% user resurrection",
      action: "Setup Triggered Lifecycle Emails"
    },
    {
      id: "opp_5",
      priority: "Low",
      title: "Expand power user features",
      description: "Introduce custom keyboard shortcuts, saved view filters, and batch file export.",
      potentialLift: "+15% power user NPS",
      action: "Deploy Advanced Pro Tools"
    }
  ]
};

export const ECOMMERCE_DATASET = {
  name: "E-Commerce Funnel & Checkout Flow",
  description: "Retail analytics tracking product discovery, cart conversion, checkout drop-off and repeats",
  kpis: {
    totalUsers: 18450,
    totalUsersDelta: 16,
    totalEvents: 68400,
    totalEventsDelta: 14,
    avgDurationSec: 168,
    avgDurationDelta: 6,
    featureAdoption: 54,
    featureAdoptionDelta: 4,
    eventTimeMs: 290,
    eventTimeDelta: -5,
    uniqueUsers: 14200,
    uniqueUsersDelta: 12,
    keyEventsCount: 9,
    keyEventsDelta: 10
  },
  activityTrend: [
    { date: "Day 1", activeUsers: 3400, pageViews: 8200 },
    { date: "Day 7", activeUsers: 4200, pageViews: 10500 },
    { date: "Day 14", activeUsers: 4800, pageViews: 11900 },
    { date: "Day 21", activeUsers: 5600, pageViews: 13800 },
    { date: "Day 28", activeUsers: 6400, pageViews: 15400 }
  ],
  topUserFlows: [
    { name: "Storefront Home", percent: 100, count: "18.4K", raw: 18450 },
    { name: "Product Page View", percent: 74, count: "13.6K", raw: 13600 },
    { name: "Add to Cart", percent: 42, count: "7.7K", raw: 7700 },
    { name: "Initiate Checkout", percent: 28, count: "5.1K", raw: 5100 },
    { name: "Payment Completed", percent: 21, count: "3.8K", raw: 3800 },
    { name: "Repeat Purchase", percent: 9, count: "1.6K", raw: 1600 }
  ],
  recentEvents: [
    { event: "Order Completed", user: "cust_9012", time: "1m ago", device: "Desktop", icon: "check-circle" },
    { event: "Add to Cart", user: "cust_4321", time: "3m ago", device: "Mobile", icon: "shopping-cart" },
    { event: "Product Searched", user: "cust_7890", time: "6m ago", device: "Desktop", icon: "search" },
    { event: "Coupon Applied", user: "cust_5561", time: "12m ago", device: "Mobile", icon: "tag" },
    { event: "Product Reviewed", user: "cust_2214", time: "19m ago", device: "Desktop", icon: "star" }
  ],
  deviceDistribution: [
    { label: "Mobile", percent: 64, count: 11808, color: "#f97316" },
    { label: "Desktop", percent: 30, count: 5535, color: "#f59e0b" },
    { label: "Tablet", percent: 6, count: 1107, color: "#3b82f6" }
  ],
  topDropoffs: [
    { step: "Shipping Address Form", users: "2.6K", dropoff: 33 },
    { step: "Payment Selection", users: "1.8K", dropoff: 26 },
    { step: "Cart Drawer", users: "1.4K", dropoff: 18 },
    { step: "Product Options", users: "900", dropoff: 12 },
    { step: "Review Order", users: "450", dropoff: 8 }
  ],
  eventsOverTime: {
    dates: ["Day 1", "Day 7", "Day 14", "Day 21", "Day 28"],
    series: [
      { name: "product_view", color: "#f97316", values: [11000, 13400, 15200, 17800, 19500] },
      { name: "add_to_cart", color: "#f59e0b", values: [4200, 5100, 6200, 7100, 7700] },
      { name: "checkout_step", color: "#06b6d4", values: [2800, 3400, 4100, 4700, 5100] },
      { name: "purchase_success", color: "#10b981", values: [1900, 2400, 2900, 3400, 3800] }
    ]
  },
  topEvents: [
    { name: "product_view", count: "58.4K", raw: 58400, color: "#f97316" },
    { name: "add_to_cart", count: "21.6K", raw: 21600, color: "#f59e0b" },
    { name: "search_query", count: "14.2K", raw: 14200, color: "#06b6d4" },
    { name: "checkout_step", count: "9.8K", raw: 9800, color: "#a855f7" },
    { name: "purchase_success", count: "5.4K", raw: 5400, color: "#10b981" },
    { name: "apply_coupon", count: "3.2K", raw: 3200, color: "#ec4899" }
  ],
  eventProperties: [
    { event: "purchase_success", property: "payment_method", value: "credit_card", count: "3.1K" },
    { event: "purchase_success", property: "payment_method", value: "apple_pay", count: "1.8K" },
    { event: "add_to_cart", property: "category", value: "electronics", count: "4.5K" },
    { event: "product_view", property: "source", value: "google_ads", count: "8.9K" }
  ],
  userFlowSankey: {
    steps: [
      { name: "Storefront Home", count: "18.4K", raw: 18450 },
      { name: "Product Page", count: "13.6K", raw: 13600 },
      { name: "Add to Cart", count: "7.7K", raw: 7700 },
      { name: "Checkout", count: "5.1K", raw: 5100 },
      { name: "Payment Success", count: "3.8K", raw: 3800 }
    ],
    branches: [
      { from: "Storefront Home", to: "Product Page", count: "13.6K", pct: "74%" },
      { from: "Product Page", to: "Add to Cart", count: "7.7K", pct: "56%" },
      { from: "Add to Cart", to: "Checkout", count: "5.1K", pct: "66%" },
      { from: "Checkout", to: "Payment Success", count: "3.8K", pct: "75%" }
    ],
    dropoffInsights: [
      { label: "Product Page → Add to Cart", dropoff: "44% drop-off" },
      { label: "Add to Cart → Checkout", dropoff: "34% drop-off" },
      { label: "Checkout → Payment Success", dropoff: "25% drop-off" },
      { label: "Home → Product Page", dropoff: "26% drop-off" }
    ]
  },
  featureUsage: {
    breakdown: [
      { name: "Product Search", percent: 84, count: "15.4K", sessions: "38.2K", delta: "+9%" },
      { name: "Filter by Price/Brand", percent: 68, count: "12.5K", sessions: "29.1K", delta: "+14%" },
      { name: "Customer Reviews", percent: 52, count: "9.5K", sessions: "18.4K", delta: "+7%" },
      { name: "Wishlist Save", percent: 38, count: "7.0K", sessions: "12.8K", delta: "+5%" },
      { name: "1-Click Checkout", percent: 24, count: "4.4K", sessions: "8.2K", delta: "+22%" }
    ],
    trendDates: ["W1", "W2", "W3", "W4"],
    trendSeries: [
      { name: "Product Search", color: "#f97316", values: [75, 78, 81, 84] },
      { name: "Filter by Price", color: "#f59e0b", values: [58, 62, 65, 68] },
      { name: "Reviews", color: "#06b6d4", values: [46, 48, 50, 52] }
    ],
    engagementDonut: {
      total: "68.4K",
      slices: [
        { label: "Product Search", percent: 45, color: "#f97316" },
        { label: "Filters", percent: 28, color: "#f59e0b" },
        { label: "Reviews", percent: 17, color: "#06b6d4" },
        { label: "Wishlist", percent: 10, color: "#64748b" }
      ]
    }
  },
  funnels: {
    activeFunnelName: "Checkout Conversion Funnel",
    conversionRate: 21,
    conversionDelta: 4,
    steps: [
      { name: "Storefront Home", users: "18,450", rawUsers: 18450, percent: 100, convRate: "100%", dropoff: "-", avgTime: "45s" },
      { name: "Product Page", users: "13,600", rawUsers: 13600, percent: 74, convRate: "74%", dropoff: "4,850", avgTime: "1m 30s" },
      { name: "Add to Cart", users: "7,700", rawUsers: 7700, percent: 42, convRate: "56%", dropoff: "5,900", avgTime: "48s" },
      { name: "Checkout Form", users: "5,100", rawUsers: 5100, percent: 28, convRate: "66%", dropoff: "2,600", avgTime: "2m 15s" },
      { name: "Order Paid", users: "3,800", rawUsers: 3800, percent: 21, convRate: "75%", dropoff: "1,300", avgTime: "1m 05s" }
    ],
    variations: [
      { name: "Standard 3-Step Checkout", conversion: "21%", delta: "+4%" },
      { name: "1-Page Express Checkout", conversion: "29%", delta: "+8%" },
      { name: "Apple Pay Instant", conversion: "34%", delta: "+13%" },
      { name: "Guest Checkout Mode", conversion: "26%", delta: "+5%" }
    ],
    conversionTrend: [
      { date: "Day 1", value: 17 },
      { date: "Day 7", value: 18 },
      { date: "Day 14", value: 19 },
      { date: "Day 21", value: 20 },
      { date: "Day 28", value: 21 }
    ]
  },
  cohorts: {
    type: "Weekly",
    headers: ["Cohort", "Users", "W0", "W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8"],
    matrix: [
      { label: "Aug 4", users: "3,400", values: [100, 52, 41, 35, 30, 26, 23, 21, 19] },
      { label: "Aug 11", users: "3,800", values: [100, 56, 44, 38, 33, 29, 25, 23, null] },
      { label: "Aug 18", users: "4,100", values: [100, 58, 47, 40, 35, 31, 28, null, null] },
      { label: "Aug 25", users: "4,500", values: [100, 61, 49, 43, 37, 33, null, null, null] }
    ],
    insights: {
      week1: { value: "56%", delta: "+5%" },
      month1: { value: "34%", delta: "+3%" },
      month3: { value: "21%", delta: "+2%" },
      bestCohort: "Aug 25",
      bestCohortNote: "Summer Sale Repeat Buyers"
    },
    retentionMetrics: [
      { period: "Day 1", value: "48%" },
      { period: "Day 7", value: "35%" },
      { period: "Week 2", value: "29%" },
      { period: "Week 4", value: "24%" }
    ]
  },
  sessionReplays: [
    {
      id: "sess_ec_1",
      userId: "cust_9012",
      duration: "9m 30s",
      durationSec: 570,
      timestamp: "Oct 01, 10:14 AM",
      device: "Mobile",
      browser: "Mobile Safari",
      pagesCount: 5,
      location: "New York, US",
      events: [
        { time: "0:00", timeSec: 0, type: "Page View", name: "Footwear Catalog", icon: "monitor" },
        { time: "0:40", timeSec: 40, type: "Click", name: "Filter Size 10", icon: "filter" },
        { time: "1:25", timeSec: 85, type: "Click", name: "Product View", icon: "eye" },
        { time: "2:10", timeSec: 130, type: "Click", name: "Add To Cart", icon: "shopping-bag" },
        { time: "3:40", timeSec: 220, type: "Payment", name: "Apple Pay Success", icon: "check-circle" }
      ],
      wireframeScreens: [
        { title: "Catalog Filter View", subtitle: "Filtered running shoes by size and color", action: "Opened item modal" },
        { title: "One-Click Apple Pay", subtitle: "Instant biometric checkout", action: "Order confirmed #88412" }
      ]
    }
  ],
  segments: [
    {
      id: "seg_ec_repeat",
      name: "Repeat VIP Buyers",
      pct: 18,
      count: "3.3K",
      rawCount: 3300,
      description: "Shoppers with >= 3 purchases and average order value > $120.",
      avgSession: "6m 10s",
      adoption: "88%",
      trend: [{ date: "W1", value: 240 }, { date: "W2", value: 310 }, { date: "W3", value: 390 }, { date: "W4", value: 440 }],
      sampleUsers: [{ id: "cust_9012", registered: "Jun 14", sessions: 18, device: "Mobile", status: "VIP" }]
    },
    {
      id: "seg_ec_abandon",
      name: "Cart Abandoners",
      pct: 32,
      count: "5.9K",
      rawCount: 5900,
      description: "Users who added items to cart but left before completing shipping address.",
      avgSession: "2m 45s",
      adoption: "42%",
      trend: [{ date: "W1", value: 510 }, { date: "W2", value: 580 }, { date: "W3", value: 620 }, { date: "W4", value: 690 }],
      sampleUsers: [{ id: "cust_4321", registered: "Sep 22", sessions: 2, device: "Mobile", status: "Abandoned" }]
    }
  ],
  insights: [
    {
      id: "ins_ec_1",
      priority: "High",
      title: "High abandonment at shipping calculation",
      description: "33% of shoppers exit when unexpected shipping rates appear.",
      metric: "33% exit rate",
      category: "Checkout Friction",
      recommendationId: "opp_ec_1"
    },
    {
      id: "ins_ec_2",
      priority: "Medium",
      title: "Mobile conversion lags desktop by 18%",
      description: "Mobile form field validation causes multiple retry errors.",
      metric: "18% mobile gap",
      category: "Mobile UX",
      recommendationId: "opp_ec_2"
    }
  ],
  opportunities: [
    {
      id: "opp_ec_1",
      priority: "High",
      title: "Display transparent shipping thresholds",
      description: "Add a free shipping threshold progress bar inside the mini-cart.",
      potentialLift: "+12% completed orders",
      action: "Enable Free Shipping Bar"
    },
    {
      id: "opp_ec_2",
      priority: "Medium",
      title: "Enable Apple Pay / Google Pay on product pages",
      description: "Allow buyers to skip standard checkout directly to biometric payment.",
      potentialLift: "+22% mobile conversion",
      action: "Integrate Instant Express Wallets"
    }
  ]
};
