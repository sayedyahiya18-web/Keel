export function GraphLegend() {
  const nodes: [string, string][] = [
    ["In-target cohort", "bg-node-target"],
    ["Out-of-target", "bg-node-out"],
    ["Unaware / Pending", "bg-node-neutral"],
    ["Evaluating feature", "bg-sky-400"],
    ["5★ Loved / Praised", "bg-emerald-400"],
    ["4★ Adopted & Satisfied", "bg-emerald-500"],
    ["3★ Neutral / Critiqued", "bg-amber-500"],
    ["1-2★ Reported Friction", "bg-rose-500"],
    ["Abandoned / Churned", "bg-destructive"],
    ["Early adopter seed", "bg-node-seed"],
  ];
  return (
    <div className="pointer-events-none absolute bottom-3 left-3 z-10 space-y-1.5 border border-border bg-card/95 p-2.5 text-2xs shadow-sm backdrop-blur">
      <p className="font-semibold uppercase tracking-wide text-muted-foreground">Customer Cohort Legend</p>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1">
        {nodes.map(([label, color]) => (
          <div key={label} className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${color}`} />
            <span className="text-muted-foreground">{label}</span>
          </div>
        ))}
      </div>
      <div className="space-y-1 border-t border-border pt-1">
        <div className="flex items-center gap-1.5">
          <svg width="18" height="6">
            <line x1="0" y1="3" x2="18" y2="3" stroke="hsl(var(--node-shared))" strokeWidth="1.5" />
          </svg>
          <span className="text-muted-foreground">Word of mouth / referral</span>
        </div>
        <div className="flex items-center gap-1.5">
          <svg width="18" height="6">
            <line x1="0" y1="3" x2="18" y2="3" stroke="#4f46e5" strokeWidth="1.5" />
          </svg>
          <span className="text-muted-foreground">Team / org adoption tie</span>
        </div>
        <div className="flex items-center gap-1.5">
          <svg width="18" height="6">
            <line
              x1="0"
              y1="3"
              x2="18"
              y2="3"
              stroke="hsl(var(--muted-foreground))"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
          </svg>
          <span className="text-muted-foreground">Latent customer connection</span>
        </div>
      </div>
    </div>
  );
}
