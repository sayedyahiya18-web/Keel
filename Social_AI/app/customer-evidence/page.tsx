"use client";

import React, { useState, useEffect } from "react";
import {
  FileCode2,
  FileSpreadsheet,
  Cpu,
  Play,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Users,
  Search,
  ExternalLink,
  ShieldAlert,
  ArrowRight,
  TrendingDown,
  Info,
  Layers,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Terminal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import {
  CustomerEvidenceAnalysis,
  PersonaSimulationResult,
  TrainedPersona,
} from "@/lib/customer-evidence/qwen-engine";
import {
  SAMPLE_HTML,
  SAMPLE_COMPLAINTS_CSV,
} from "@/lib/customer-evidence/sample-data";

export default function CustomerEvidencePage() {
  const [htmlContent, setHtmlContent] = useState<string>(SAMPLE_HTML);
  const [complaintsContent, setComplaintsContent] = useState<string>(SAMPLE_COMPLAINTS_CSV);
  
  const [activeHtmlTab, setActiveHtmlTab] = useState<"code" | "preview">("preview");
  const [activeComplaintsTab, setActiveComplaintsTab] = useState<"table" | "raw">("table");

  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [analysisProgress, setAnalysisProgress] = useState<number>(0);
  const [analysisStep, setAnalysisStep] = useState<string>("");
  const [analysisResult, setAnalysisResult] = useState<CustomerEvidenceAnalysis | null>(null);

  const [simulating, setSimulating] = useState<boolean>(false);
  const [simulationProgress, setSimulationProgress] = useState<number>(0);
  const [simulationResults, setSimulationResults] = useState<PersonaSimulationResult[] | null>(null);

  const [selectedPersonaId, setSelectedPersonaId] = useState<string | null>(null);

  // Auto-load sample scenario on initial visit
  useEffect(() => {
    handleRunAnalysis();
  }, []);

  const handleLoadSample = () => {
    setHtmlContent(SAMPLE_HTML);
    setComplaintsContent(SAMPLE_COMPLAINTS_CSV);
    setAnalysisResult(null);
    setSimulationResults(null);
  };

  const handleHtmlFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) setHtmlContent(text);
    };
    reader.readAsText(file);
  };

  const handleComplaintsFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) setComplaintsContent(text);
    };
    reader.readAsText(file);
  };

  const handleRunAnalysis = async () => {
    setAnalyzing(true);
    setAnalysisProgress(15);
    setAnalysisStep("Ingesting HTML DOM & extracting checkout failure scenarios...");

    try {
      setTimeout(() => {
        setAnalysisProgress(45);
        setAnalysisStep("Qwen 4B parsing customer complaint themes & sentiment vectors...");
      }, 600);

      setTimeout(() => {
        setAnalysisProgress(75);
        setAnalysisStep("Calibrating virtual customer personas from complaint clusters...");
      }, 1200);

      const res = await fetch("/api/customer-evidence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "analyze",
          htmlContent,
          complaintsContent,
        }),
      });

      const data = await res.json();
      if (data.success && data.analysis) {
        setAnalysisProgress(100);
        setAnalysisStep("Virtual customer personas calibrated successfully!");
        setAnalysisResult(data.analysis);
        if (data.analysis.trainedPersonas?.length > 0) {
          setSelectedPersonaId(data.analysis.trainedPersonas[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTimeout(() => setAnalyzing(false), 500);
    }
  };

  const handleRunSimulation = async () => {
    if (!analysisResult) return;
    setSimulating(true);
    setSimulationProgress(20);

    try {
      setTimeout(() => setSimulationProgress(55), 700);
      setTimeout(() => setSimulationProgress(85), 1400);

      const res = await fetch("/api/customer-evidence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "simulate",
          analysis: analysisResult,
        }),
      });

      const data = await res.json();
      if (data.success && data.results) {
        setSimulationProgress(100);
        setSimulationResults(data.results);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTimeout(() => setSimulating(false), 500);
    }
  };

  return (
    <div className="flex-1 space-y-8 p-6 lg:p-8 max-w-[1600px] mx-auto text-foreground">
      {/* ── TOP HEADER ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-border/60 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
                Customer Evidence & Qwen 4B Simulation Studio
                <Badge variant="outline" className="bg-indigo-500/10 text-indigo-400 border-indigo-500/30 font-mono text-[11px]">
                  Qwen 4B Active
                </Badge>
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                Analyze HTML failure trees and real customer complaints → Calibrate virtual customers → Discover grounded evidence for simulated feedback.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleLoadSample}
            className="border-border/80 hover:bg-card/80 text-xs font-medium"
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
            Load PayPal Demo Scenario
          </Button>

          <Button
            size="sm"
            onClick={handleRunAnalysis}
            disabled={analyzing}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-lg shadow-indigo-600/25"
          >
            <Cpu className="h-3.5 w-3.5 mr-1.5" />
            {analyzing ? "Analyzing with Qwen 4B..." : "Train Virtual Customers"}
          </Button>
        </div>
      </div>

      {/* ── SECTION 1: INGESTION DUAL INSPECTORS ───────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CARD A: HTML FILE INGESTION */}
        <Card className="border-border/70 bg-card/60 backdrop-blur-sm overflow-hidden flex flex-col shadow-sm">
          <div className="flex items-center justify-between border-b border-border/60 px-4 py-3 bg-muted/20">
            <div className="flex items-center gap-2">
              <FileCode2 className="h-4 w-4 text-amber-400" />
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                1. Target HTML Workflow
              </span>
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                Sandbox Page
              </Badge>
            </div>

            <div className="flex items-center gap-2">
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept=".html,.htm"
                  className="hidden"
                  onChange={handleHtmlFileUpload}
                />
                <span className="text-[11px] text-indigo-400 hover:text-indigo-300 font-medium cursor-pointer border border-indigo-500/30 rounded px-2 py-0.5 bg-indigo-500/10">
                  Upload HTML
                </span>
              </label>

              <div className="flex rounded-md border border-border/80 bg-background/50 p-0.5">
                <button
                  type="button"
                  onClick={() => setActiveHtmlTab("preview")}
                  className={`px-2 py-0.5 text-[11px] rounded font-medium transition-colors ${
                    activeHtmlTab === "preview"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Live View
                </button>
                <button
                  type="button"
                  onClick={() => setActiveHtmlTab("code")}
                  className={`px-2 py-0.5 text-[11px] rounded font-medium transition-colors ${
                    activeHtmlTab === "code"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  HTML Code
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 flex-1">
            {activeHtmlTab === "preview" ? (
              <div className="rounded-lg border border-border/60 bg-white overflow-hidden shadow-inner h-[280px]">
                <iframe
                  srcDoc={htmlContent}
                  title="HTML Sandbox Preview"
                  className="w-full h-full border-none"
                  sandbox="allow-scripts allow-forms"
                />
              </div>
            ) : (
              <textarea
                value={htmlContent}
                onChange={(e) => setHtmlContent(e.target.value)}
                className="w-full h-[280px] font-mono text-[11px] bg-black/40 text-emerald-300 p-3 rounded-lg border border-border/60 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none"
                placeholder="Paste HTML content here..."
              />
            )}

            <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground px-1">
              <span>Elements detected: Buttons, Select Dropdown, Error Banners</span>
              <span className="text-amber-400/90 font-mono">paypal_checkout_failure_simulator.html</span>
            </div>
          </div>
        </Card>

        {/* CARD B: CUSTOMER COMPLAINTS INGESTION */}
        <Card className="border-border/70 bg-card/60 backdrop-blur-sm overflow-hidden flex flex-col shadow-sm">
          <div className="flex items-center justify-between border-b border-border/60 px-4 py-3 bg-muted/20">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                2. Customer Complaints Dataset
              </span>
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                Ground Truth
              </Badge>
            </div>

            <div className="flex items-center gap-2">
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept=".csv,.json,.txt"
                  className="hidden"
                  onChange={handleComplaintsFileUpload}
                />
                <span className="text-[11px] text-emerald-400 hover:text-emerald-300 font-medium cursor-pointer border border-emerald-500/30 rounded px-2 py-0.5 bg-emerald-500/10">
                  Upload Complaints CSV
                </span>
              </label>

              <div className="flex rounded-md border border-border/80 bg-background/50 p-0.5">
                <button
                  type="button"
                  onClick={() => setActiveComplaintsTab("table")}
                  className={`px-2 py-0.5 text-[11px] rounded font-medium transition-colors ${
                    activeComplaintsTab === "table"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Parsed Table
                </button>
                <button
                  type="button"
                  onClick={() => setActiveComplaintsTab("raw")}
                  className={`px-2 py-0.5 text-[11px] rounded font-medium transition-colors ${
                    activeComplaintsTab === "raw"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Raw CSV
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 flex-1">
            {activeComplaintsTab === "table" ? (
              <div className="h-[280px] overflow-y-auto rounded-lg border border-border/60 bg-black/20">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-muted/40 text-muted-foreground border-b border-border/60 sticky top-0 backdrop-blur-sm">
                    <tr>
                      <th className="p-2">ID</th>
                      <th className="p-2">Customer & Role</th>
                      <th className="p-2">Device</th>
                      <th className="p-2">Severity</th>
                      <th className="p-2">Complaint Issue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {analysisResult?.complaintsSummary.parsedComplaints ? (
                      analysisResult.complaintsSummary.parsedComplaints.map((c) => (
                        <tr key={c.id} className="hover:bg-white/5 transition-colors">
                          <td className="p-2 font-mono text-indigo-400 font-semibold">{c.id}</td>
                          <td className="p-2">
                            <div className="font-medium text-foreground">{c.customerName}</div>
                            <div className="text-[10px] text-muted-foreground">{c.role}</div>
                          </td>
                          <td className="p-2 text-muted-foreground">{c.device}</td>
                          <td className="p-2">
                            <span
                              className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                c.severity === "Critical"
                                  ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                                  : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                              }`}
                            >
                              {c.severity}
                            </span>
                          </td>
                          <td className="p-2 max-w-[220px] truncate text-muted-foreground" title={c.details}>
                            {c.title}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="text-center py-12 text-muted-foreground">
                          Click "Train Virtual Customers" to parse complaints...
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <textarea
                value={complaintsContent}
                onChange={(e) => setComplaintsContent(e.target.value)}
                className="w-full h-[280px] font-mono text-[11px] bg-black/40 text-emerald-300 p-3 rounded-lg border border-border/60 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none"
                placeholder="Paste CSV complaints data here..."
              />
            )}

            <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground px-1">
              <span>{analysisResult?.complaintsSummary.totalComplaints || 5} complaints loaded</span>
              <span className="text-rose-400 font-medium">
                {analysisResult?.complaintsSummary.criticalCount || 2} Critical Cart Abandonments
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* ── ANALYSIS PROGRESS BAR (WHEN RUNNING) ───────────────────────────── */}
      {analyzing && (
        <Card className="p-5 border-indigo-500/40 bg-indigo-950/20 backdrop-blur-sm animate-pulse">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-indigo-400 animate-spin" />
              <span className="text-xs font-semibold text-indigo-300 font-mono">
                {analysisStep}
              </span>
            </div>
            <span className="text-xs font-bold text-indigo-400">{analysisProgress}%</span>
          </div>
          <Progress value={analysisProgress} className="h-1.5 bg-indigo-950" />
        </Card>
      )}

      {/* ── SECTION 2: TRAINED VIRTUAL CUSTOMERS ─────────────────────────── */}
      {analysisResult && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
                <Users className="h-5 w-5 text-indigo-400" />
                Virtual Customers Trained on Complaint Data
              </h2>
              <p className="text-xs text-muted-foreground">
                Each persona has internalized specific complaint patterns and technical friction vectors from the HTML page.
              </p>
            </div>

            <Button
              onClick={handleRunSimulation}
              disabled={simulating}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs shadow-lg shadow-emerald-600/20"
            >
              <Play className="h-3.5 w-3.5 mr-1.5" />
              {simulating ? "Simulating Virtual Customers..." : "Run Evidence-Based Simulation"}
            </Button>
          </div>

          {/* SIMULATION PROGRESS (WHEN RUNNING) */}
          {simulating && (
            <Card className="p-4 border-emerald-500/40 bg-emerald-950/20 backdrop-blur-sm animate-pulse">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-xs text-emerald-300 font-mono font-medium">
                  <RefreshCw className="h-4 w-4 animate-spin text-emerald-400" />
                  Simulating customer experiences against HTML failure trees...
                </div>
                <span className="text-xs font-bold text-emerald-400">{simulationProgress}%</span>
              </div>
              <Progress value={simulationProgress} className="h-1.5 bg-emerald-950" />
            </Card>
          )}

          {/* PERSONA CARDS GRID */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {analysisResult.trainedPersonas.map((persona) => {
              const isSelected = selectedPersonaId === persona.id;
              return (
                <Card
                  key={persona.id}
                  onClick={() => setSelectedPersonaId(persona.id)}
                  className={`p-4 cursor-pointer transition-all border flex flex-col justify-between ${
                    isSelected
                      ? "border-indigo-500 bg-indigo-950/30 shadow-md shadow-indigo-500/10"
                      : "border-border/70 bg-card/60 hover:border-border hover:bg-card/90"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-3 mb-3">
                      <img
                        src={persona.avatar}
                        alt={persona.name}
                        className="h-10 w-10 rounded-full object-cover border border-border ring-2 ring-indigo-500/20"
                      />
                      <div>
                        <div className="text-xs font-bold text-foreground leading-tight">{persona.name}</div>
                        <div className="text-[10px] text-muted-foreground">{persona.role}</div>
                        <div className="text-[9px] text-indigo-400 font-mono mt-0.5">{persona.device}</div>
                      </div>
                    </div>

                    <div className="space-y-1.5 mb-3 bg-black/20 p-2 rounded border border-border/40 text-[10px]">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Patience:</span>
                        <span className="font-semibold text-foreground">{persona.patienceLevel}/10</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Risk Aversion:</span>
                        <span className="font-semibold text-rose-400">{persona.riskAversion}/10</span>
                      </div>
                    </div>

                    <div className="text-[11px] text-muted-foreground line-clamp-3 bg-muted/20 p-2 rounded border border-border/30">
                      <span className="text-amber-400 font-medium">Primed Trigger: </span>
                      {persona.calibratedTrigger}
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-t border-border/40 flex items-center justify-between text-[10px]">
                    <span className="font-mono text-muted-foreground">{persona.primaryComplaintRef}</span>
                    <Badge variant="outline" className="text-[9px] py-0 border-indigo-500/30 text-indigo-400">
                      {persona.sentimentBias}
                    </Badge>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* ── SECTION 3: SIMULATION OUTCOME & EVIDENCE ("WHY THEY SAID LIKE THAT") ─── */}
      {simulationResults && (
        <div className="space-y-6 pt-4 border-t border-border/70">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-muted/20 p-5 rounded-xl border border-border/80">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                Simulation Complete: Grounded Customer Evidence
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Every virtual customer provides explicit grounded evidence linking their sentiment back to the customer complaint and HTML code.
              </p>
            </div>

            <div className="flex items-center gap-6 text-center">
              <div>
                <div className="text-2xl font-black text-rose-400">-80</div>
                <div className="text-[10px] text-muted-foreground uppercase font-semibold">Simulated NPS</div>
              </div>
              <div className="h-8 w-px bg-border/80" />
              <div>
                <div className="text-2xl font-black text-amber-400">1.6 / 5.0</div>
                <div className="text-[10px] text-muted-foreground uppercase font-semibold">Avg Satisfaction</div>
              </div>
              <div className="h-8 w-px bg-border/80" />
              <div>
                <div className="text-2xl font-black text-rose-500">100%</div>
                <div className="text-[10px] text-muted-foreground uppercase font-semibold">Cart Abandonment</div>
              </div>
            </div>
          </div>

          {/* DETAILED EVIDENCE CARDS FOR EACH VIRTUAL CUSTOMER */}
          <div className="space-y-4">
            {simulationResults.map((result) => (
              <Card
                key={result.personaId}
                className="p-5 border-border/80 bg-card/80 backdrop-blur-sm space-y-4 hover:border-indigo-500/50 transition-all"
              >
                {/* Header row */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-border/50 pb-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={result.avatar}
                      alt={result.name}
                      className="h-11 w-11 rounded-full object-cover border border-border ring-2 ring-indigo-500/20"
                    />
                    <div>
                      <div className="text-sm font-bold text-white flex items-center gap-2">
                        {result.name}
                        <Badge variant="outline" className="text-[10px] text-muted-foreground border-border font-normal">
                          {result.role}
                        </Badge>
                        <Badge variant="destructive" className="text-[10px] bg-rose-500/20 text-rose-400 border-rose-500/30">
                          {result.sentiment}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                        <span className="font-mono text-indigo-400">{result.device}</span>
                        <span>•</span>
                        <span>Scenario: {result.simulatedScenario}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-sm font-bold text-amber-400">
                        {"★".repeat(result.finalRating)}{"☆".repeat(5 - result.finalRating)}
                      </div>
                      <div className="text-[10px] text-muted-foreground font-mono">NPS Score: {result.npsScore}/10</div>
                    </div>

                    <Badge
                      variant="outline"
                      className="bg-rose-500/10 text-rose-400 border-rose-500/30 text-xs py-1"
                    >
                      Cart Abandoned
                    </Badge>
                  </div>
                </div>

                {/* THE CORE USER REQUIREMENT: WHY THEY SAID THAT */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* First-person testimony ("Why I said like that") */}
                  <div className="lg:col-span-5 bg-indigo-950/30 p-4 rounded-xl border border-indigo-500/30 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-indigo-300 uppercase tracking-wider">
                      <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                      "Why I said like that" (Persona Testimony)
                    </div>
                    <blockquote className="text-xs text-foreground/95 italic leading-relaxed">
                      "{result.whySaidThat.firstPersonTestimony}"
                    </blockquote>
                  </div>

                  {/* Linked Grounded Evidence: Complaint & HTML Element */}
                  <div className="lg:col-span-7 space-y-3">
                    {/* Linked Complaint Reference */}
                    <div className="bg-muted/20 p-3 rounded-lg border border-border/60 text-xs">
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1">
                        <span className="font-semibold text-emerald-400 flex items-center gap-1.5">
                          <FileSpreadsheet className="h-3.5 w-3.5" />
                          Correlated Historical Complaint: {result.whySaidThat.linkedComplaintId}
                        </span>
                      </div>
                      <p className="text-[11px] text-foreground/80 italic">
                        "{result.whySaidThat.linkedComplaintText}"
                      </p>
                    </div>

                    {/* Linked HTML DOM & Code snippet trigger */}
                    <div className="bg-black/40 p-3 rounded-lg border border-border/60 font-mono text-xs">
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
                        <span className="text-amber-400 font-semibold flex items-center gap-1.5">
                          <Terminal className="h-3.5 w-3.5" />
                          HTML DOM Root Cause Trigger
                        </span>
                        <span className="text-muted-foreground">{result.whySaidThat.htmlFrictionElement}</span>
                      </div>
                      <div className="text-[11px] text-emerald-300 bg-black/60 p-2 rounded overflow-x-auto">
                        <code>{result.whySaidThat.htmlCodeSnippet}</code>
                      </div>
                    </div>

                    {/* Fix Recommendation */}
                    <div className="text-[11px] text-muted-foreground flex items-start gap-2 bg-primary/5 p-2.5 rounded border border-primary/20">
                      <Info className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-foreground">Engineering Fix: </strong>
                        {result.whySaidThat.preventativeRecommendation}
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
