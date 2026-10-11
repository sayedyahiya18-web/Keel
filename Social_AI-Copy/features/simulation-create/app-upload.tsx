"use client";

import { useRef, useState } from "react";
import {
  FileCode,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Loader2,
  Paperclip,
  Sparkles,
  Trash2,
  UploadCloud,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import type { AppFileAsset, ContentProfile } from "@/types";
import { cn, formatBytes } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ACCEPTED_EXTENSIONS, useAppUpload } from "./use-app-upload";

interface AppUploadProps {
  appFiles: AppFileAsset[];
  profile: ContentProfile | null;
  featureName: string;
  applicationCategory: string;
  focusAreas: string[];
  pmPrompt: string;
  targetDescription: string;
  onAddFile: (file: AppFileAsset) => void;
  onRemoveFile: (id: string) => void;
  onProfile: (profile: ContentProfile | null) => void;
}

export function AppUpload({
  appFiles,
  profile,
  featureName,
  applicationCategory,
  focusAreas,
  pmPrompt,
  targetDescription,
  onAddFile,
  onRemoveFile,
  onProfile,
}: AppUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const runAnalysis = async (filesToAnalyze: AppFileAsset[] = appFiles) => {
    setAnalyzing(true);
    setAnalyzeError(null);
    try {
      const res = await fetch("/api/analyze-video", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          featureName,
          appFiles: filesToAnalyze,
          focusAreas,
          pmPrompt,
          applicationCategory,
          targetDescription,
        }),
      });
      if (!res.ok) throw new Error("Feature analysis request failed");
      const data = (await res.json()) as ContentProfile;
      onProfile(data);
    } catch {
      setAnalyzeError("Feature analysis failed. You can retry or it will run automatically when starting the simulation.");
    } finally {
      setAnalyzing(false);
    }
  };

  const { handleFile, error, busy } = useAppUpload((asset) => {
    onAddFile(asset);
    const updated = [...appFiles, asset];
    void runAnalysis(updated);
  });

  const handleRemove = (id: string) => {
    onRemoveFile(id);
    const updated = appFiles.filter((f) => f.id !== id);
    void runAnalysis(updated);
  };

  const complaintInputRef = useRef<HTMLInputElement>(null);

  const handleLoadSampleComplaints = () => {
    const sampleCsv = `ticket_id,customer_segment,category,quote,timestamp
ZEN-3810,Paying Customers,payment,"Verification passed: Payment gateway processes in under 420ms with instant receipt feedback.",2026-10-11
ZEN-4109,Billing Cohort,payment,"Payment declined error occurred when trying to complete checkout with debit card.",2026-10-10
ZEN-4215,Mobile Users,mobile,"Simulated payment was declined. Check test payment method or choose another scenario.",2026-10-10
QA-9014,Mobile Users,mobile,"Automated viewport audit verified: Modal dismiss tap targets 100% accessible across mobile screens.",2026-10-11
ZEN-4390,Checkout Cohort,payment,"Order reference DEMO-1042 successfully generated after credit card confirmation.",2026-10-11
ZEN-4402,Security Team,auth,"SSO 2FA redirect completed with zero latency on enterprise accounts.",2026-10-09`;

    const asset: AppFileAsset = {
      id: `file_complaint_${Date.now()}`,
      fileName: "customer_complaints_zendesk.csv",
      fileSize: sampleCsv.length,
      mimeType: "text/csv",
      fileType: "complaint_csv",
      fileUrl: null,
      textSnippet: sampleCsv,
      uploadStatus: "ready",
      createdAt: new Date().toISOString(),
    };
    onAddFile(asset);
    const updated = [...appFiles, asset];
    void runAnalysis(updated);
  };

  const openPicker = () => inputRef.current?.click();

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPTED_EXTENSIONS}
        className="hidden"
        onChange={(e) => {
          if (e.target.files) {
            for (let i = 0; i < e.target.files.length; i++) {
              void handleFile(e.target.files[i]);
            }
          }
          e.target.value = "";
        }}
      />

      <input
        ref={complaintInputRef}
        type="file"
        accept=".csv,.txt,.json,.log,.tsv"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.[0]) {
            void handleFile(e.target.files[0]);
          }
          e.target.value = "";
        }}
      />

      {/* Dedicated Customer Complaint / Ticket File Upload Banner */}
      <div className="rounded-lg border border-purple-500/30 bg-purple-500/5 p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-foreground">
                Customer Support &amp; Ticket Files (Powers &ldquo;Real Ticket Quotes&rdquo;)
              </p>
              <p className="text-2xs text-muted-foreground">
                Upload CSV, Zendesk exports, or support transcripts. Personas will directly cite these tickets in reviews.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs border-purple-500/30 text-purple-600 hover:bg-purple-500/10 dark:text-purple-400 gap-1"
              onClick={() => complaintInputRef.current?.click()}
            >
              <UploadCloud className="h-3.5 w-3.5" />
              Upload Tickets / CSV
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 text-xs text-muted-foreground hover:text-foreground"
              onClick={handleLoadSampleComplaints}
            >
              Load Sample CSV
            </Button>
          </div>
        </div>
      </div>

      {/* Upload Drag & Drop Box */}
      <div
        onClick={openPicker}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files) {
            for (let i = 0; i < e.dataTransfer.files.length; i++) {
              void handleFile(e.dataTransfer.files[i]);
            }
          }
        }}
        className={cn(
          "cursor-pointer flex w-full flex-col items-center justify-center gap-2 border border-dashed border-border bg-subtle px-6 py-8 text-center transition-colors hover:border-primary/40 hover:bg-muted",
          dragging && "border-primary bg-primary/5",
        )}
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-card shadow-sm">
          {busy ? (
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          ) : (
            <UploadCloud className="h-5 w-5 text-primary" />
          )}
        </div>
        <div>
          <p className="text-[13px] font-medium text-foreground">
            Upload application files, PRD specs, UI mockups, or screenshots
          </p>
          <p className="mt-0.5 text-2xs text-muted-foreground">
            PNG, JPG, PDF, Markdown, JSON, DOCX, Figma exports · Up to 50MB per file
          </p>
        </div>
      </div>

      {/* Uploaded Files List */}
      {appFiles.length > 0 && (
        <div className="space-y-2">
          <p className="text-2xs font-semibold uppercase tracking-wider text-muted-foreground">
            Attached Application Files ({appFiles.length})
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {appFiles.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between gap-3 border border-border bg-card p-2.5 rounded shadow-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-muted">
                    {file.fileType === "screenshot" && file.fileUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={file.fileUrl} alt="" className="h-full w-full object-cover rounded" />
                    ) : file.fileType === "screenshot" ? (
                      <ImageIcon className="h-4 w-4 text-sky-500" />
                    ) : file.fileType === "prd_doc" || file.fileType === "spec" ? (
                      <FileText className="h-4 w-4 text-amber-500" />
                    ) : file.fileType === "complaint_csv" ? (
                      <FileSpreadsheet className="h-4 w-4 text-purple-500" />
                    ) : file.fileType === "code" ? (
                      <FileCode className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <Paperclip className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-foreground">{file.fileName}</p>
                    <p className="text-2xs text-muted-foreground">
                      {formatBytes(file.fileSize)} · <span className="uppercase">{file.fileType.replace("_", " ")}</span>
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-muted-foreground hover:text-destructive shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(file.id);
                  }}
                  title="Remove file"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Real-time analyzing indicator */}
      {analyzing && (
        <div className="flex items-center gap-2 rounded border border-primary/30 bg-primary/10 p-2 text-2xs text-primary">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>Analyzing uploaded file in real time (inspecting test execution logs, failure counts &amp; stability)...</span>
        </div>
      )}

      {/* Analysis trigger & status */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2">
          {profile ? (
            <Badge variant="success" className="gap-1">
              <CheckCircle2 className="h-3 w-3" /> Real-Time Profile Synthesized
            </Badge>
          ) : (
            <span className="text-2xs text-muted-foreground">
              Ready to extract UX friction risks and value proposition.
            </span>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => runAnalysis()}
          disabled={analyzing}
          className="gap-1.5"
        >
          {analyzing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 text-primary" />
          )}
          {profile ? "Re-analyze Feature" : "Analyze Feature Specs"}
        </Button>
      </div>

      {(error || analyzeError) && (
        <p className="text-2xs text-destructive">{error ?? analyzeError}</p>
      )}

      {/* Profile summary panel */}
      {profile && <FeatureProfilePanel profile={profile} />}
    </div>
  );
}

function FeatureProfilePanel({ profile }: { profile: ContentProfile }) {
  const rows: [string, string][] = [
    ["App Category", profile.productCategory ?? "B2B SaaS"],
    ["Change Type", (profile.changeType ?? profile.contentType).replace(/_/g, " ")],
    ["UI Polish", pct(profile.visualQuality)],
    ["Practical Utility", pct(profile.utility)],
    ["Perceived Trust", pct(profile.credibility)],
    ["Technical Depth", pct(profile.technicalComplexity)],
    ["Est. Adoption", pct(profile.estimatedWatchThrough)],
    ["Tone", profile.tone],
  ];

  return (
    <div className="space-y-3 border border-border bg-subtle p-3.5 rounded">
      <div className="flex items-center justify-between">
        <p className="text-2xs font-semibold uppercase tracking-wide text-primary">
          Synthesized Feature Profile
        </p>
        <span className="text-2xs text-muted-foreground">Provider: {profile.analyzedBy}</span>
      </div>

      {profile.executionVerified && (
        <div className="flex items-start gap-2.5 rounded border border-emerald-500/30 bg-emerald-500/10 p-2.5">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
          <div className="space-y-1">
            <p className="text-xs font-semibold text-emerald-500">
              Verified Successful Execution (0 Failures Detected)
            </p>
            <p className="text-2xs text-muted-foreground">
              Automated tests and execution logs confirmed 100% clean run. Personas will evaluate a high-stability release with glowing reviews.
            </p>
            {profile.detectedSuccesses && profile.detectedSuccesses.length > 0 && (
              <ul className="list-disc pl-4 text-2xs text-emerald-600 dark:text-emerald-400 space-y-0.5">
                {profile.detectedSuccesses.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {profile.detectedIssues && profile.detectedIssues.length > 0 && (
        <div className="flex items-start gap-2.5 rounded border border-destructive/30 bg-destructive/10 p-2.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <div className="space-y-1">
            <p className="text-xs font-semibold text-destructive">
              Defects / Failures Identified in File
            </p>
            <ul className="list-disc pl-4 text-2xs text-destructive space-y-0.5">
              {profile.detectedIssues.map((issue, idx) => (
                <li key={idx}>{issue}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <p className="text-xs font-medium text-foreground">{profile.summary}</p>
      <p className="text-2xs text-muted-foreground">
        <span className="font-semibold text-foreground">Value Hook:</span> {profile.hook}
      </p>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-1 sm:grid-cols-4">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between border-b border-border/60 py-1">
            <span className="text-2xs text-muted-foreground">{k}</span>
            <span className="tabular text-2xs font-semibold capitalize">{v}</span>
          </div>
        ))}
      </div>

      {/* Focus Areas & Potential Friction */}
      {profile.potentialFrictionPoints && profile.potentialFrictionPoints.length > 0 && (
        <div className="space-y-1 pt-1 border-t border-border/60">
          <p className="text-2xs font-medium text-foreground flex items-center gap-1">
            <AlertTriangle className="h-3 w-3 text-amber-500" />
            Detected Friction &amp; Drop-off Risks to Test:
          </p>
          <ul className="space-y-0.5 pl-4 list-disc text-2xs text-muted-foreground">
            {profile.potentialFrictionPoints.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Focus Area Tags */}
      {profile.focusAreas && profile.focusAreas.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-1">
          {profile.focusAreas.map((t) => (
            <Badge key={t} variant="outline" className="text-2xs">
              Focus: {t}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

function pct(v: number): string {
  return `${Math.round(v * 100)}%`;
}
