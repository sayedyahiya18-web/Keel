"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Loader2, Plus, Sparkles } from "lucide-react";
import { useSimulationStore } from "@/store/simulation-store";
import { SectionHeading } from "@/components/common/field";
import { Field } from "@/components/common/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AppUpload } from "./app-upload";
import { TargetDemographic } from "./target-demographic";
import { SimulationConfigForm } from "./simulation-config";
import { APP_CATEGORIES, PM_FOCUS_AREA_PRESETS } from "@/lib/simulation/constants";
import type { FeatureChangeType } from "@/types";

export function NewSimulationForm() {
  const router = useRouter();
  const draft = useSimulationStore((s) => s.draft);
  const setDraftName = useSimulationStore((s) => s.setDraftName);
  const setDraftFeatureName = useSimulationStore((s) => s.setDraftFeatureName);
  const setDraftAppCategory = useSimulationStore((s) => s.setDraftAppCategory);
  const setDraftChangeType = useSimulationStore((s) => s.setDraftChangeType);
  const setDraftFocusAreas = useSimulationStore((s) => s.setDraftFocusAreas);
  const setDraftPmPrompt = useSimulationStore((s) => s.setDraftPmPrompt);
  const addDraftAppFile = useSimulationStore((s) => s.addDraftAppFile);
  const removeDraftAppFile = useSimulationStore((s) => s.removeDraftAppFile);
  const setContentProfile = useSimulationStore((s) => s.setContentProfile);
  const patchAudience = useSimulationStore((s) => s.patchAudience);
  const setDimensionWeight = useSimulationStore((s) => s.setDimensionWeight);
  const patchConfig = useSimulationStore((s) => s.patchConfig);
  const createDraftSimulation = useSimulationStore((s) => s.createDraftSimulation);

  const [creating, setCreating] = useState(false);
  const [customFocusArea, setCustomFocusArea] = useState("");

  const canCreate =
    (draft.name.trim().length > 0 || draft.featureName.trim().length > 0) &&
    draft.audience.targetDescription.trim().length >= 10;

  const handleCreate = async (autostart: boolean) => {
    if (!canCreate || creating) return;
    setCreating(true);
    try {
      const sim = await createDraftSimulation();
      router.push(`/simulations/${sim.id}${autostart ? "?run=1" : ""}`);
    } finally {
      setCreating(false);
    }
  };

  const toggleFocusArea = (label: string) => {
    if (draft.focusAreas.includes(label)) {
      setDraftFocusAreas(draft.focusAreas.filter((a) => a !== label));
    } else {
      setDraftFocusAreas([...draft.focusAreas, label]);
    }
  };

  const addCustomFocusArea = () => {
    if (!customFocusArea.trim()) return;
    if (!draft.focusAreas.includes(customFocusArea.trim())) {
      setDraftFocusAreas([...draft.focusAreas, customFocusArea.trim()]);
    }
    setCustomFocusArea("");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8 pb-16">
      {/* 01. Feature & Application Overview */}
      <section className="space-y-4">
        <SectionHeading
          index="01"
          title="Feature & Application Details"
          description="Specify the new feature or updated workflow being evaluated."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Feature / Update Name" htmlFor="feature-name">
            <Input
              id="feature-name"
              value={draft.featureName || draft.name}
              onChange={(e) => {
                setDraftFeatureName(e.target.value);
                setDraftName(e.target.value);
              }}
              placeholder="e.g. 1-Click Payment Gateway & 3D Secure"
            />
          </Field>

          <Field label="Application Category" htmlFor="app-category">
            <Select
              value={draft.applicationCategory}
              onValueChange={(v) => setDraftAppCategory(v)}
            >
              <SelectTrigger id="app-category">
                <SelectValue placeholder="Select application category" />
              </SelectTrigger>
              <SelectContent>
                {APP_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>

        <Field label="Change Type" htmlFor="change-type">
          <Select
            value={draft.changeType}
            onValueChange={(v) => setDraftChangeType(v as FeatureChangeType)}
          >
            <SelectTrigger id="change-type">
              <SelectValue placeholder="Select change type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="new_feature">Brand New Feature Launch</SelectItem>
              <SelectItem value="major_update">Major Feature Update &amp; Expansion</SelectItem>
              <SelectItem value="pricing_checkout">Payment, Pricing &amp; Checkout Flow</SelectItem>
              <SelectItem value="onboarding">Authentication &amp; Onboarding Overhaul</SelectItem>
              <SelectItem value="ux_redesign">UI/UX Redesign &amp; Navigation</SelectItem>
              <SelectItem value="bug_fix">Performance &amp; Bug Fix Patch</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </section>

      {/* 02. PM Focus Areas & Persona Instructions */}
      <section className="space-y-4">
        <SectionHeading
          index="02"
          title="Product Manager Focus Areas"
          description="Direct customer personas on what specific aspects or flows they should critique in their reviews."
        />

        <div className="space-y-2">
          <label className="text-xs font-medium text-foreground">
            Target Focus Areas for Customer Personas
          </label>
          <div className="flex flex-wrap gap-2">
            {PM_FOCUS_AREA_PRESETS.map((preset) => {
              const selected = draft.focusAreas.includes(preset.label);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => toggleFocusArea(preset.label)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                    selected
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border hover:border-primary/50 hover:text-foreground"
                  }`}
                >
                  {selected && <Check className="h-3 w-3" />}
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="flex gap-2 pt-1">
            <Input
              value={customFocusArea}
              onChange={(e) => setCustomFocusArea(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCustomFocusArea();
                }
              }}
              placeholder="Add custom focus area (e.g. PayPal modal, SSO redirect)..."
              className="h-8 text-xs"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addCustomFocusArea}
              className="h-8 shrink-0 text-xs"
            >
              <Plus className="h-3 w-3" /> Add
            </Button>
          </div>
        </div>

        <Field
          label="PM Prompt & Evaluation Focus"
          htmlFor="pm-prompt"
          hint="Describe the exact scenario or questions you want customer personas to evaluate."
        >
          <Textarea
            id="pm-prompt"
            rows={3}
            value={draft.pmPrompt}
            onChange={(e) => setDraftPmPrompt(e.target.value)}
            placeholder="e.g. Focus on checking out with credit card and PayPal. Report any 3D Secure latency, form validation errors, or confusion around renewal terms."
          />
        </Field>
      </section>

      {/* 03. Application Files / Specs Upload */}
      <section className="space-y-3">
        <SectionHeading
          index="03"
          title="Application Files &amp; Specs"
          description="Upload PRD documents, UI screenshots, app mockups, or API configs for the feature."
        />
        <Card>
          <CardContent className="pt-4">
            <AppUpload
              appFiles={draft.appFiles}
              profile={draft.contentProfile}
              featureName={draft.featureName || draft.name}
              applicationCategory={draft.applicationCategory}
              focusAreas={draft.focusAreas}
              pmPrompt={draft.pmPrompt}
              targetDescription={draft.audience.targetDescription}
              onAddFile={addDraftAppFile}
              onRemoveFile={removeDraftAppFile}
              onProfile={setContentProfile}
            />
          </CardContent>
        </Card>
      </section>

      {/* 04. Customer Target Demographic */}
      <section className="space-y-3">
        <SectionHeading
          index="04"
          title="Customer Segments &amp; Persona Mix"
          description="Configure which customer cohorts (Power Users, Novices, Skeptics, Buyers) test this feature."
        />
        <Card>
          <CardContent className="pt-4">
            <TargetDemographic
              audience={draft.audience}
              onPatch={patchAudience}
              onDimension={setDimensionWeight}
            />
          </CardContent>
        </Card>
      </section>

      {/* 05. Simulation Configuration */}
      <section className="space-y-3">
        <SectionHeading
          index="05"
          title="Rollout Simulation Parameters"
          description="Configure rollout waves, cohort sizes, and AI persona agent mode."
        />
        <Card>
          <CardContent className="pt-4">
            <SimulationConfigForm
              config={draft.config}
              onPatch={patchConfig}
              audienceSize={draft.audience.audienceSize}
            />
          </CardContent>
        </Card>
      </section>

      {/* Sticky Bottom Actions */}
      <div className="sticky bottom-0 -mx-6 flex items-center justify-between gap-3 border-t border-border bg-background/90 px-6 py-3 backdrop-blur">
        <p className="text-2xs text-muted-foreground">
          {canCreate
            ? "Ready. Personas will generate in-character reviews and test requested focus areas."
            : "Enter a feature name and target description to start."}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={!canCreate || creating}
            onClick={() => handleCreate(false)}
          >
            {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            Save draft
          </Button>
          <Button disabled={!canCreate || creating} onClick={() => handleCreate(true)}>
            Simulate Customer Reviews
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
