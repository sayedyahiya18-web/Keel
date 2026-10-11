"use client";

import { useEffect, useState } from "react";
import { Plus, Play } from "lucide-react";
import type { AudienceSize } from "@/types";
import { AUDIENCE_SIZES } from "@/lib/simulation/constants";
import { usePlatformStore } from "@/store/platform-store";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field } from "@/components/common/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const EXAMPLE =
  "Analyze the new 1-Click Checkout & SSO authentication flow for customer friction risks and churn indicators.";

export function NewTaskDialog({
  parentExperimentId,
  initialTask,
  initialAudience,
  initialChangeNote,
  triggerLabel = "New task",
  variant = "default",
  className,
}: {
  parentExperimentId?: string | null;
  initialTask?: string;
  initialAudience?: string;
  initialChangeNote?: string;
  triggerLabel?: string;
  variant?: "default" | "outline" | "subtle" | "ghost" | "destructive";
  className?: string;
}) {
  const createTicket = usePlatformStore((s) => s.createTicket);
  const running = usePlatformStore((s) => s.runningTicketId);
  const [open, setOpen] = useState(false);
  const [task, setTask] = useState(initialTask || EXAMPLE);
  const [audience, setAudience] = useState(
    initialAudience || "SaaS Power Users, First-Time Buyers, and Enterprise Admins",
  );
  const [size, setSize] = useState<AudienceSize>(250);
  const [changeNote, setChangeNote] = useState(initialChangeNote || "");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialTask) setTask(initialTask);
      if (initialAudience) setAudience(initialAudience);
      if (initialChangeNote) setChangeNote(initialChangeNote);
    }
  }, [open, initialTask, initialAudience, initialChangeNote]);

  const submit = async () => {
    if (task.trim().length < 8 || submitting) return;
    setSubmitting(true);
    try {
      await createTicket({
        title: task.trim().slice(0, 80),
        description: task.trim(),
        audienceDescription: audience.trim(),
        audienceSize: size,
        type: "simulation",
        parentExperimentId: parentExperimentId ?? null,
        changeNote: changeNote.trim() || null,
        autoRun: true,
      });
      setOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant={variant} className={className} disabled={Boolean(running)}>
          {parentExperimentId ? <Play className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {parentExperimentId ? "Run Next Experiment Iteration" : "Assign a feature evaluation task"}
          </DialogTitle>
          <DialogDescription>
            {parentExperimentId
              ? "Branches a new iteration from the prior experiment. The PM agents will test your proposed changes against the customer cohorts."
              : "The PM agent pipeline will analyze feature specs, configure customer persona cohorts, run rollout review simulations, detect UX friction hurdles, and generate executive launch reports."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <Field label="Task / Experiment Title" htmlFor="task-desc">
            <Textarea
              id="task-desc"
              rows={3}
              value={task}
              onChange={(e) => setTask(e.target.value)}
            />
          </Field>
          {parentExperimentId && (
            <Field
              label="Proposed Feature Change / Hypothesis"
              hint="What is modified in this next iteration?"
            >
              <Input
                value={changeNote}
                onChange={(e) => setChangeNote(e.target.value)}
                placeholder="e.g., Streamlined checkout modal, added Apple Pay, fixed auth redirect"
              />
            </Field>
          )}
          <Field label="Target customer cohort" htmlFor="task-audience">
            <Input
              id="task-audience"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Cohort size">
              <Select value={String(size)} onValueChange={(v) => setSize(Number(v) as AudienceSize)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AUDIENCE_SIZES.map((s) => (
                    <SelectItem key={s} value={String(s)}>
                      {s.toLocaleString()} personas
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button size="sm" onClick={submit} disabled={submitting || task.trim().length < 8}>
            {submitting ? "Starting iteration…" : parentExperimentId ? "Run next iteration" : "Create & run"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
