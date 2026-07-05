import { useFleetStore, useTruckSummaries } from "../store/fleetStore";

const STATUS_META = {
  active: { label: "Active", dot: "bg-compliance" },
  idle: { label: "Idle", dot: "bg-safety" },
  fault: { label: "Fault", dot: "bg-critical" },
  breach: { label: "Geofence", dot: "bg-critical" },
};

function RosterRow({ truck }) {
  const selectedId = useFleetStore((s) => s.selectedId);
  const selectTruck = useFleetStore((s) => s.selectTruck);
  const meta = STATUS_META[truck.status] || STATUS_META.active;
  const isSelected = selectedId === truck.id;

  return (
    <button
      onClick={() => selectTruck(truck.id)}
      className={`w-full text-left px-4 py-3 border-b border-line/60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-safety focus-visible:ring-inset ${
        isSelected ? "bg-surface-3" : "hover:bg-surface-2"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-sm text-ink-1 font-medium">{truck.id}</span>
        <span className="flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
          <span className="text-[11px] text-ink-2 uppercase tracking-wide">{meta.label}</span>
        </span>
      </div>
      <div className="text-xs text-ink-3 mt-0.5 truncate">{truck.model} · {truck.driver}</div>
      <div className="mt-2 flex items-center gap-3 text-[11px] text-ink-2">
        <span className="font-mono">{truck.speedKmh.toFixed(0)} km/h</span>
        <span className="flex-1 h-1 rounded-full bg-surface-3 overflow-hidden">
          <span
            className={`block h-full rounded-full ${truck.fuelPct < 20 ? "bg-critical" : "bg-safety"}`}
            style={{ width: `${truck.fuelPct}%` }}
          />
        </span>
        <span className="font-mono w-9 text-right">{truck.fuelPct.toFixed(0)}%</span>
      </div>
    </button>
  );
}

export default function RosterPanel() {
  const trucks = useTruckSummaries();

  return (
    <aside className="w-[280px] shrink-0 bg-surface-1 border-r border-line flex flex-col">
      <div className="px-4 py-3 border-b border-line">
        <h2 className="font-display font-semibold text-sm tracking-wide text-ink-1">Fleet Roster</h2>
        <p className="text-[11px] text-ink-3">{trucks.length} units · pit sector 04</p>
      </div>
      <div className="flex-1 overflow-y-auto">
        {trucks.map((t) => (
          <RosterRow key={t.id} truck={t} />
        ))}
      </div>
    </aside>
  );
}
