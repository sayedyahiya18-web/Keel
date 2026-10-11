import { cn } from "@/lib/utils";

export function MetricCard({
  label,
  value,
  hint,
  emphasis = false,
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  emphasis?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 border border-border bg-card p-3",
        emphasis && "bg-subtle",
        className,
      )}
    >
      <span className="text-2xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span
        className={cn(
          "tabular font-semibold text-foreground",
          emphasis ? "text-lg leading-tight" : "text-xl leading-tight",
        )}
      >
        {value}
      </span>
      {hint && (
        <span className="text-2xs leading-snug text-muted-foreground">{hint}</span>
      )}
    </div>
  );
}
