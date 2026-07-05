import { useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { useSelectedTruck } from "../store/fleetStore";

const TABS = ["Drive Metrics", "ELD Logs", "Diagnostics"];

const STATUS_META = {
  active: { label: "Active", tone: "text-compliance" },
  idle: { label: "Idle", tone: "text-safety" },
  fault: { label: "Fault", tone: "text-critical" },
  breach: { label: "Geofence Breach", tone: "text-critical" },
};

function Stat({ label, value, tone }) {
  return (
    <div className="bg-surface-2 rounded-lg border border-line px-3 py-2.5">
      <div className="text-[10px] uppercase tracking-[0.12em] text-ink-3">{label}</div>
      <div className={`font-display text-lg font-semibold ${tone || "text-ink-1"}`}>{value}</div>
    </div>
  );
}

function DriveMetrics({ truck }) {
  const data = truck.history.map((h) => ({ ...h, label: new Date(h.t).toLocaleTimeString().slice(0, 8) }));
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Speed" value={`${truck.speedKmh.toFixed(0)} km/h`} />
        <Stat label="Heading" value={`${truck.heading}°`} />
        <Stat
          label="Fuel Level"
          value={`${truck.fuelPct.toFixed(0)}%`}
          tone={truck.fuelPct < 20 ? "text-critical" : "text-ink-1"}
        />
        <Stat label="Payload" value={truck.capacityT ? `${truck.payloadT} t` : "—"} />
      </div>

      <div>
        <div className="text-[11px] uppercase tracking-wide text-ink-3 mb-2">Fuel Trend · last 30 pings</div>
        <div className="h-32 -ml-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid stroke="#232327" vertical={false} />
              <XAxis dataKey="label" hide />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: "#6b6b72", fontSize: 10 }}
                width={28}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{ background: "#1c1c20", border: "1px solid #2a2a2f", fontSize: 11 }}
                labelStyle={{ color: "#a1a1aa" }}
              />
              <Line type="monotone" dataKey="fuel" stroke="#fbbf24" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div>
        <div className="text-[11px] uppercase tracking-wide text-ink-3 mb-2">Speed Trend · last 30 pings</div>
        <div className="h-32 -ml-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid stroke="#232327" vertical={false} />
              <XAxis dataKey="label" hide />
              <YAxis tick={{ fill: "#6b6b72", fontSize: 10 }} width={28} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: "#1c1c20", border: "1px solid #2a2a2f", fontSize: 11 }}
                labelStyle={{ color: "#a1a1aa" }}
              />
              <Line type="monotone" dataKey="speed" stroke="#10b981" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function ELDLogs({ truck }) {
  const rows = [
    { label: "Hours on shift", value: `${truck.hoursOnShift.toFixed(1)} / 12.0 hrs` },
    { label: "HOS compliance", value: truck.hoursOnShift < 11 ? "Within limit" : "Approaching limit" },
    { label: "Fatigue score (DSS)", value: `${truck.fatigue ?? 0} / 100` },
    { label: "Last rest break", value: `${Math.max(1, Math.round(truck.hoursOnShift % 4))}h ago` },
    { label: "Shift start", value: "06:00 local" },
  ];
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between py-2 border-b border-line/60 text-sm">
          <span className="text-ink-2">{r.label}</span>
          <span className="font-mono text-ink-1">{r.value}</span>
        </div>
      ))}
      <div className="mt-3 rounded-lg border border-line bg-surface-2 px-3 py-2.5">
        <div className="text-[11px] uppercase tracking-wide text-ink-3 mb-1">Fatigue loop</div>
        <div className="h-2 rounded-full bg-surface-3 overflow-hidden">
          <div
            className={`h-full rounded-full ${
              (truck.fatigue ?? 0) > 70 ? "bg-critical" : (truck.fatigue ?? 0) > 45 ? "bg-safety" : "bg-compliance"
            }`}
            style={{ width: `${truck.fatigue ?? 0}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function Diagnostics({ truck }) {
  const meta = STATUS_META[truck.status] || STATUS_META.active;
  const checks = [
    { label: "Engine telemetry", ok: truck.status !== "fault" },
    { label: "GPS lock", ok: true },
    { label: "Geofence compliance", ok: truck.status !== "breach" },
    { label: "CAN-bus link", ok: truck.status !== "fault" },
  ];
  return (
    <div className="space-y-4">
      <div className={`rounded-lg border border-line bg-surface-2 px-3 py-3 flex items-center justify-between`}>
        <div>
          <div className="text-[10px] uppercase tracking-[0.12em] text-ink-3">Unit status</div>
          <div className={`font-display text-lg font-semibold ${meta.tone}`}>{meta.label}</div>
        </div>
        <div className={`w-2.5 h-2.5 rounded-full ${meta.tone.replace("text-", "bg-")}`} />
      </div>
      <div className="space-y-2">
        {checks.map((c) => (
          <div key={c.label} className="flex items-center justify-between text-sm py-1.5">
            <span className="text-ink-2">{c.label}</span>
            <span className={c.ok ? "text-compliance" : "text-critical"}>{c.ok ? "Nominal" : "Attention"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Hick's Law: only one tab's worth of data is on screen at a time — the
// inspector reveals depth on demand rather than surfacing 40+ fields at once.
export default function InspectorPanel() {
  const [tab, setTab] = useState(TABS[0]);
  const truck = useSelectedTruck();

  if (!truck) return null;

  return (
    <aside className="w-[340px] shrink-0 bg-surface-1 border-l border-line flex flex-col">
      <div className="px-4 py-3 border-b border-line">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-sm tracking-wide text-ink-1">{truck.id}</h2>
          <span className="font-mono text-[11px] text-ink-3">{truck.model}</span>
        </div>
        <p className="text-[11px] text-ink-3">{truck.driver} · {truck.type}</p>
      </div>

      <div className="flex border-b border-line">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 px-2 py-2.5 text-[11px] font-medium uppercase tracking-wide transition-colors focus:outline-none ${
              tab === t
                ? "text-safety border-b-2 border-safety bg-surface-2"
                : "text-ink-3 hover:text-ink-2 border-b-2 border-transparent"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        {tab === "Drive Metrics" && <DriveMetrics truck={truck} />}
        {tab === "ELD Logs" && <ELDLogs truck={truck} />}
        {tab === "Diagnostics" && <Diagnostics truck={truck} />}
      </div>
    </aside>
  );
}
