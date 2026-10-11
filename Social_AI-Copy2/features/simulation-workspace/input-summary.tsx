"use client";

import type { Simulation } from "@/types";
import { cn, formatBytes, formatPct } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PERSONA_DIMENSIONS } from "@/lib/simulation/constants";
import {
  CONTENT_SIGNAL_KEYS,
  CONTENT_SIGNAL_LABELS,
} from "@/lib/simulation/estimation/content-signals";
import { FileCode, FileText, Image as ImageIcon, Paperclip } from "lucide-react";

export function InputSummary({ simulation }: { simulation: Simulation }) {
  const { appFiles = [], video, contentProfile, audience, config, focusAreas, pmPrompt } = simulation;

  const allFiles = appFiles.length > 0 ? appFiles : video ? [video] : [];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Feature & Focus Areas */}
      <Card>
        <CardHeader>
          <CardTitle>Feature Specification &amp; Focus Areas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          {contentProfile?.featureName && (
            <Row k="Feature Name" v={contentProfile.featureName} />
          )}
          {contentProfile?.productCategory && (
            <Row k="Application Category" v={contentProfile.productCategory} />
          )}

          {focusAreas && focusAreas.length > 0 && (
            <div className="space-y-1 pt-1">
              <span className="text-2xs font-semibold text-muted-foreground uppercase">
                Product Manager Focus Areas
              </span>
              <div className="flex flex-wrap gap-1">
                {focusAreas.map((fa) => (
                  <Badge key={fa} variant="outline" className="text-2xs">
                    {fa}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {pmPrompt && (
            <div className="space-y-1 rounded border border-border bg-subtle p-2.5">
              <span className="text-2xs font-semibold text-muted-foreground uppercase">
                PM Instructions to Customer Personas
              </span>
              <p className="text-xs text-foreground italic">&ldquo;{pmPrompt}&rdquo;</p>
            </div>
          )}

          {/* Attached Files */}
          {allFiles.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-border">
              <span className="text-2xs font-semibold text-muted-foreground uppercase">
                Attached Application Files ({allFiles.length})
              </span>
              <div className="grid gap-2 sm:grid-cols-2">
                {allFiles.map((f) => (
                  <div key={f.id} className="flex items-center gap-2 border border-border/80 bg-subtle p-2 rounded">
                    {f.fileType === "screenshot" ? (
                      <ImageIcon className="h-4 w-4 text-sky-500 shrink-0" />
                    ) : f.fileType === "prd_doc" || f.fileType === "spec" ? (
                      <FileText className="h-4 w-4 text-amber-500 shrink-0" />
                    ) : (
                      <Paperclip className="h-4 w-4 text-muted-foreground shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-foreground">{f.fileName}</p>
                      <p className="text-3xs text-muted-foreground">{formatBytes(f.fileSize)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Feature Profile */}
      <Card>
        <CardHeader>
          <CardTitle>Feature Profile &amp; Signals</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {contentProfile ? (
            <div className="space-y-2">
              <p className="text-foreground">{contentProfile.summary}</p>
              <p className="text-2xs text-muted-foreground">
                <span className="font-medium text-foreground">Value Hook:</span> {contentProfile.hook}
              </p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 pt-1 sm:grid-cols-3">
                <Row k="Change Type" v={contentProfile.contentType.replace(/_/g, " ")} />
                <Row k="UI Polish" v={formatPct(contentProfile.visualQuality)} />
                <Row k="Utility" v={formatPct(contentProfile.utility)} />
                <Row k="Credibility" v={formatPct(contentProfile.credibility)} />
                <Row k="Technical complexity" v={formatPct(contentProfile.technicalComplexity)} />
                <Row k="Est. adoption rate" v={formatPct(contentProfile.estimatedWatchThrough)} />
                <Row k="Analyzed by" v={contentProfile.analyzedBy} />
              </div>

              {contentProfile.potentialFrictionPoints && contentProfile.potentialFrictionPoints.length > 0 && (
                <div className="space-y-1 border-t border-border pt-2">
                  <p className="text-2xs font-semibold uppercase text-muted-foreground">
                    Potential Friction Risks Identified
                  </p>
                  <ul className="list-disc pl-4 text-2xs text-muted-foreground space-y-0.5">
                    {contentProfile.potentialFrictionPoints.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <p className="text-muted-foreground">
              Feature profile is generated when the simulation runs.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Customer Target Demographic */}
      <Card>
        <CardHeader>
          <CardTitle>Customer Demographic &amp; Segments</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          <p className="text-foreground">{audience.targetDescription}</p>
          <Row k="Cohort size" v={audience.audienceSize.toLocaleString()} />
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 border-t border-border pt-2">
            {PERSONA_DIMENSIONS.map((d) => (
              <Row key={d.key} k={d.label} v={formatPct(audience.dimensionWeights[d.key])} />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>Simulation Configuration</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-3">
          <Row k="Beta seeds" v={String(config.seedCount)} />
          <Row k="Rollout waves" v={String(config.rounds)} />
          <Row k="Network density" v={formatPct(config.networkDensity)} />
          <Row k="Feature quality" v={formatPct(config.contentQuality)} />
          <Row k="Target fit" v={formatPct(config.audienceRelevance)} />
          <Row k="Adoption prob." v={formatPct(config.shareProbability)} />
          <Row k="Review prob." v={formatPct(config.commentProbability)} />
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-border/50 py-0.5">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-medium capitalize tabular">{v}</span>
    </div>
  );
}
