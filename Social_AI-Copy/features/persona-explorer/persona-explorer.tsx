"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Star, Users, MessageSquare, AlertCircle } from "lucide-react";
import type { Simulation } from "@/types";
import { persistence } from "@/services/persistence";
import { useSimulationStore } from "@/store/simulation-store";
import { formatPct, titleCase } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState, LoadingState } from "@/components/common/states";
import { PersonaInspector } from "@/features/persona-inspector/persona-inspector";
import { ARCHETYPES } from "@/lib/simulation/archetypes";

type SegmentFilter = "all" | "target" | "praised" | "issues" | "abandoned";

export function PersonaExplorer() {
  const summaries = useSimulationStore((s) => s.summaries);
  const loadSummaries = useSimulationStore((s) => s.loadSummaries);
  const [simId, setSimId] = useState<string | null>(null);
  const [sim, setSim] = useState<Simulation | null>(null);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [segment, setSegment] = useState<SegmentFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    void loadSummaries();
  }, [loadSummaries]);

  const populated = useMemo(
    () => summaries.filter((s) => s.status === "complete" || s.status === "cancelled"),
    [summaries],
  );

  useEffect(() => {
    if (!simId && populated.length > 0) setSimId(populated[0]!.id);
  }, [populated, simId]);

  useEffect(() => {
    if (!simId) return;
    setLoading(true);
    setSelectedId(null);
    void persistence.get(simId).then((s) => {
      setSim(s);
      setLoading(false);
    });
  }, [simId]);

  const personasById = useMemo(
    () => new Map((sim?.personas ?? []).map((p) => [p.id, p])),
    [sim?.personas],
  );

  const filtered = useMemo(() => {
    const list = sim?.personas ?? [];
    return list.filter((p) => {
      if (segment === "target" && !p.isTarget) return false;
      if (
        segment === "praised" &&
        !["praised", "adopted", "liked", "shared"].includes(p.currentState)
      )
        return false;
      if (
        segment === "issues" &&
        !["reported_issue", "critiqued", "commented"].includes(p.currentState)
      )
        return false;
      if (
        segment === "abandoned" &&
        !["abandoned", "churned", "ignored", "passed"].includes(p.currentState)
      )
        return false;

      if (query) {
        const q = query.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.profession.toLowerCase().includes(q) ||
          (ARCHETYPES[p.archetype]?.label || "").toLowerCase().includes(q) ||
          p.interests.some((i) => i.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [sim?.personas, segment, query]);

  if (populated.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No customer populations yet"
        description="Customer personas and reviews are generated when you run a feature rollout simulation."
        action={
          <Link href="/simulations/new" className="text-2xs text-primary hover:underline">
            New feature test
          </Link>
        }
      />
    );
  }

  const selected = selectedId ? personasById.get(selectedId) ?? null : null;

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 p-6">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Select value={simId ?? ""} onValueChange={(id) => setSimId(id)}>
            <SelectTrigger className="w-[280px]">
              <SelectValue placeholder="Select feature test" />
            </SelectTrigger>
            <SelectContent>
              {populated.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name} ({s.audienceSize} personas)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search personas by name, archetype, or role..."
            className="w-[240px]"
          />

          <div className="flex rounded-md border border-border bg-subtle p-0.5 text-2xs">
            {(
              [
                ["all", "All Customers"],
                ["target", "In-Target"],
                ["praised", "5★ & Adopted"],
                ["issues", "Issues & Critiques"],
                ["abandoned", "Friction Drop-offs"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSegment(key)}
                className={`rounded px-2.5 py-1 font-medium transition-colors ${
                  segment === key
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-2xs text-muted-foreground">
          Showing {filtered.length} of {sim?.personas.length ?? 0} customer personas
        </p>
      </div>

      {/* Main split */}
      {loading ? (
        <LoadingState label="Loading customer personas..." />
      ) : (
        <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[1fr_380px]">
          {/* Persona Review Cards Grid */}
          <div className="min-h-0 overflow-auto border border-border bg-card p-3">
            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((p) => {
                const spec = ARCHETYPES[p.archetype] ?? ARCHETYPES.power_user;
                const lastEvent = [...p.engagementHistory]
                  .reverse()
                  .find((e) => e.action !== "exposed");
                const isSelected = selectedId === p.id;
                const rating = lastEvent?.rating ?? (lastEvent?.sentiment === "positive" ? 5 : lastEvent?.sentiment === "negative" ? 2 : 3);

                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedId(p.id)}
                    className={`cursor-pointer rounded border p-3 transition-all hover:border-primary/50 hover:shadow-sm ${
                      isSelected
                        ? "border-primary bg-primary/5 ring-1 ring-primary"
                        : "border-border bg-subtle"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-foreground">{p.name}</p>
                        <p className="truncate text-2xs text-muted-foreground">
                          {spec.label} · {p.profession}
                        </p>
                      </div>
                      <Badge
                        variant={
                          p.currentState === "praised" || p.currentState === "adopted"
                            ? "success"
                            : p.currentState === "reported_issue" || p.currentState === "abandoned"
                              ? "danger"
                              : p.currentState === "critiqued"
                                ? "warning"
                                : "outline"
                        }
                        className="text-3xs uppercase shrink-0"
                      >
                        {p.currentState.replace("_", " ")}
                      </Badge>
                    </div>

                    {/* Star Rating */}
                    <div className="mt-2 flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`h-3 w-3 ${
                            idx < rating
                              ? "fill-amber-400 text-amber-400"
                              : "fill-muted text-muted-foreground/30"
                          }`}
                        />
                      ))}
                      <span className="ml-1 text-2xs font-medium text-muted-foreground">
                        {rating}.0
                      </span>
                    </div>

                    {/* Review Snippet */}
                    {lastEvent?.reason && (
                      <p className="mt-1.5 line-clamp-2 text-2xs text-muted-foreground italic">
                        &ldquo;{lastEvent.reason}&rdquo;
                      </p>
                    )}

                    <div className="mt-2.5 flex items-center justify-between border-t border-border/50 pt-2 text-3xs text-muted-foreground">
                      <span>Tech: {formatPct(p.technicalLevel)}</span>
                      <span>Skepticism: {formatPct(p.skepticism)}</span>
                      <span>Fit: {formatPct(p.audienceFit)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Inspector Panel */}
          <div className="min-h-0 border border-border bg-card">
            <PersonaInspector
              persona={selected}
              personasById={personasById}
              onClose={() => setSelectedId(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
