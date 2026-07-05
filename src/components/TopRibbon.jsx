import { useFleetKPIs } from "../store/fleetStore";

function KPIBlock({ label, value, tone = "default", sub }) {
  const toneClass =
    {
      default: "text-ink-1",
      good: "text-compliance",
      warn: "text-safety",
      bad: "text-critical",
    }[tone] || "text-ink-1";

  return (
    <div className="flex-1 min-w-0 border-r border-line last:border-r-0 px-5 py-3 flex flex-col justify-center">
      <span className="text-[11px] uppercase tracking-[0.14em] text-ink-3 font-medium">{label}</span>
      <span className={`font-display text-2xl font-semibold leading-tight ${toneClass}`}>{value}</span>
      {sub && <span className="text-[11px] text-ink-3">{sub}</span>}
    </div>
  );
}

// Miller's Law: exactly four chunks, no more — the working-memory limit for
// a supervisor scanning site-wide health at a glance.
export default function TopRibbon() {
  const kpi = useFleetKPIs();

  return (
    <header className="h-16 shrink-0 bg-surface-1 border-b border-line flex items-stretch shadow-elevate">
      <div className="flex items-center gap-2 px-5 border-r border-line shrink-0">
        <div className="w-2 h-2 rounded-full bg-compliance animate-pulse" />
        <div className="leading-tight">
          <div className="font-display font-bold text-sm tracking-wide text-ink-1">
            MINESTAR<span className="text-safety">•</span>COMMAND
          </div>
          <div className="text-[10px] text-ink-3 uppercase tracking-[0.14em]">Supervisor Control Center</div>
        </div>
      </div>
      <div className="flex flex-1 min-w-0">
        <KPIBlock label="Deployments" value={kpi.deployments} sub="units on-shift" />
        <KPIBlock
          label="Faults"
          value={kpi.faults}
          tone={kpi.faults > 0 ? "bad" : "good"}
          sub={kpi.faults > 0 ? "requires attention" : "all clear"}
        />
        <KPIBlock
          label="Production Target"
          value={`${kpi.productionPct}%`}
          tone={kpi.productionPct >= 70 ? "good" : "warn"}
          sub="payload vs. capacity"
        />
        <KPIBlock
          label="Idle Overhead"
          value={`$${kpi.idleOverheadUsd}/hr`}
          tone={kpi.idleOverheadUsd > 40 ? "warn" : "default"}
          sub="modeled fuel burn"
        />
      </div>
    </header>
  );
}
