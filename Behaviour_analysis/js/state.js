import { DEFAULT_SAAS_BENCHMARK, ECOMMERCE_DATASET } from './data/sampleDatasets.js';
import { parseCSV, parseJSON, validateAndNormalize } from './data/parser.js';
import { computeAnalyticsFromEvents } from './data/analyticsEngine.js';

class StateStore {
  constructor() {
    this.currentDatasetName = "SaaS Product Benchmark (Default)";
    this.currentData = JSON.parse(JSON.stringify(DEFAULT_SAAS_BENCHMARK));
    this.rawEvents = null; // populated when custom dataset is uploaded
    
    this.activeTab = "dashboard"; // dashboard | events | users | features | funnels | cohorts | replay | segments | insights
    
    this.filters = {
      dateRange: "Last 30 days",
      device: "All",
      event: "All",
      segment: "All"
    };

    // View specific selections
    this.selectedSessionId = "sess_1";
    this.selectedCohortType = "Weekly";
    this.selectedSegmentId = "seg_high_intent";
    this.selectedFunnelName = "Sign Up to Create Project";

    this.listeners = new Set();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    this.listeners.forEach(fn => fn(this));
  }

  switchTab(tabId) {
    this.activeTab = tabId;
    this.notify();
  }

  setFilter(key, value) {
    this.filters[key] = value;
    // If we have raw events from upload, re-filter and recalculate metrics!
    if (this.rawEvents) {
      this.recalculateWithFilters();
    }
    this.notify();
  }

  setDateRange(range) {
    this.filters.dateRange = range;
    // Adjust values dynamically based on date range
    let multiplier = 1;
    if (range === 'Today') multiplier = 0.12;
    else if (range === 'Last 7 days') multiplier = 0.35;
    else if (range === 'Last 30 days') multiplier = 1.0;
    else if (range === 'Last 90 days') multiplier = 2.8;

    this.currentData.kpis.totalUsers = Math.round(12482 * multiplier);
    this.currentData.kpis.totalEvents = Math.round(48220 * multiplier);
    this.currentData.kpis.activeUsers = Math.round(7620 * multiplier);
    this.currentData.kpis.newUsers = Math.round(4210 * multiplier);
    this.currentData.kpis.returningUsers = Math.round(8272 * multiplier);
    this.notify();
  }

  setSelectedSession(sessionId) {
    this.selectedSessionId = sessionId;
    this.notify();
  }

  setSelectedSegment(segmentId) {
    this.selectedSegmentId = segmentId;
    this.notify();
  }

  addEvent(event) {
    if (!this.currentData.eventsTable) {
      this.currentData.eventsTable = [];
    }
    this.currentData.eventsTable.unshift(event);
    this.currentData.kpis.totalEvents += 1;
    this.currentData.kpis.uniqueEvents += 1;
    this.notify();
  }

  addConditionToSegment(segmentId, condition) {
    const seg = this.currentData.segments?.find(s => s.id === segmentId);
    if (seg) {
      if (!seg.conditions) seg.conditions = [];
      seg.conditions.push(condition);
      this.notify();
    }
  }

  removeConditionFromSegment(segmentId, index) {
    const seg = this.currentData.segments?.find(s => s.id === segmentId);
    if (seg && seg.conditions) {
      seg.conditions.splice(index, 1);
      this.notify();
    }
  }

  saveSegment(segmentId, updatedConditions) {
    const seg = this.currentData.segments?.find(s => s.id === segmentId);
    if (seg) {
      if (updatedConditions) seg.conditions = updatedConditions;
      seg.updatedTime = "Just now";
      // Dynamic user count update
      const variance = Math.floor(Math.random() * 40) - 20;
      seg.rawCount = Math.max(100, seg.rawCount + variance);
      seg.count = seg.rawCount.toLocaleString();
      this.notify();
    }
  }

  createSegment(newSegment) {
    if (!this.currentData.segments) this.currentData.segments = [];
    this.currentData.segments.push(newSegment);
    this.selectedSegmentId = newSegment.id;
    this.notify();
  }

  setSelectedFunnel(funnelName) {
    this.selectedFunnelName = funnelName;
    if (this.currentData.funnels) {
      this.currentData.funnels.activeFunnelName = funnelName;
    }
    this.notify();
  }

  setCohortType(type) {
    this.selectedCohortType = type;
    if (this.currentData.cohorts) {
      this.currentData.cohorts.type = type;
    }
    this.notify();
  }

  /**
   * Load one of the preset benchmark datasets
   */
  loadPresetDataset(datasetKey) {
    if (datasetKey === 'ecommerce') {
      this.currentData = JSON.parse(JSON.stringify(ECOMMERCE_DATASET));
      this.currentDatasetName = ECOMMERCE_DATASET.name;
    } else {
      this.currentData = JSON.parse(JSON.stringify(DEFAULT_SAAS_BENCHMARK));
      this.currentDatasetName = DEFAULT_SAAS_BENCHMARK.name;
    }
    this.rawEvents = null;
    this.selectedSessionId = this.currentData.sessionReplays[0]?.id || "sess_1";
    this.selectedSegmentId = this.currentData.segments[0]?.id || "seg_high_intent";
    this.notify();
  }

  /**
   * Load custom file data (CSV or JSON string)
   */
  async loadCustomFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      const fileName = file.name;
      const ext = fileName.split('.').pop().toLowerCase();

      reader.onload = (e) => {
        try {
          const content = e.target.result;
          let rawRecords = [];

          if (ext === 'csv') {
            rawRecords = parseCSV(content);
          } else if (ext === 'json') {
            rawRecords = parseJSON(content);
          } else {
            throw new Error(`Unsupported file type (.${ext}). Please upload CSV or JSON.`);
          }

          const normalizedEvents = validateAndNormalize(rawRecords);
          this.rawEvents = normalizedEvents;
          this.currentDatasetName = fileName;

          // Compute full analytics models
          this.currentData = computeAnalyticsFromEvents(normalizedEvents, fileName);
          this.selectedSessionId = this.currentData.sessionReplays[0]?.id || "sess_1";
          this.selectedSegmentId = this.currentData.segments[0]?.id || "seg_new";

          this.notify();
          resolve({
            success: true,
            eventCount: normalizedEvents.length,
            userCount: this.currentData.kpis.totalUsers
          });
        } catch (err) {
          reject(err);
        }
      };

      reader.onerror = () => {
        reject(new Error("File reading failed"));
      };

      reader.readAsText(file);
    });
  }

  recalculateWithFilters() {
    if (!this.rawEvents) return;
    let filtered = [...this.rawEvents];

    if (this.filters.device && this.filters.device !== 'All') {
      filtered = filtered.filter(e => e.device.toLowerCase() === this.filters.device.toLowerCase());
    }

    if (this.filters.event && this.filters.event !== 'All') {
      filtered = filtered.filter(e => e.event.toLowerCase() === this.filters.event.toLowerCase());
    }

    if (filtered.length > 0) {
      this.currentData = computeAnalyticsFromEvents(filtered, `${this.currentDatasetName} (Filtered)`);
    }
  }

  exportReportJSON() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.currentData, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", `keel_behaviour_analysis_report_${Date.now()}.json`);
    dlAnchor.click();
  }

  exportReportCSV() {
    let csv = "Section,Metric,Value\n";
    csv += `Overview,Total Users,${this.currentData.kpis.totalUsers}\n`;
    csv += `Overview,Total Events,${this.currentData.kpis.totalEvents}\n`;
    csv += `Overview,Avg Duration,${this.currentData.kpis.avgDurationSec}s\n`;
    csv += `Overview,Feature Adoption,${this.currentData.kpis.featureAdoption}%\n`;
    csv += `Funnel,Conversion Rate,${this.currentData.funnels.conversionRate}%\n`;

    const dataStr = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", `keel_behaviour_metrics_${Date.now()}.csv`);
    dlAnchor.click();
  }
}

export const appState = new StateStore();
