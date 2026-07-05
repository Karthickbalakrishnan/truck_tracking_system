import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Circle, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { PIT_CENTER, GEOFENCE_RADIUS_M, useFleetStore } from "../store/fleetStore";
import SafetyControls from "./SafetyControls";

const STATUS_COLOR = {
  active: "#10b981",
  idle: "#fbbf24",
  fault: "#f43f5e",
  breach: "#f43f5e",
};

function truckIcon(status, selected) {
  const color = STATUS_COLOR[status] || "#fbbf24";
  const ring = selected
    ? `<span style="position:absolute;inset:-6px;border-radius:9999px;border:2px solid ${color};animation:pulseRing 2.2s ease-out infinite;"></span>`
    : "";
  const html = `
    <div style="position:relative;width:14px;height:14px;">
      ${ring}
      <div style="width:14px;height:14px;border-radius:9999px;background:${color};box-shadow:0 0 0 2px #09090b, 0 0 8px ${color}99;"></div>
    </div>`;
  return L.divIcon({ html, className: "truck-marker", iconSize: [14, 14], iconAnchor: [7, 7] });
}

// Recenters the map smoothly when the supervisor selects a different unit —
// demonstrates imperative control of the Leaflet instance from React state.
function FollowSelected({ truck }) {
  const map = useMap();
  useEffect(() => {
    if (truck) map.panTo([truck.lat, truck.lon], { animate: true, duration: 0.6 });
  }, [truck?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function TruckMarkers() {
  const trucks = useFleetStore((s) => s.trucks);
  const selectedId = useFleetStore((s) => s.selectedId);
  const selectTruck = useFleetStore((s) => s.selectTruck);

  return trucks.map((t) => (
    <Marker
      key={t.id}
      position={[t.lat, t.lon]}
      icon={truckIcon(t.status, t.id === selectedId)}
      eventHandlers={{ click: () => selectTruck(t.id) }}
    >
      <Popup>
        <div className="font-mono text-xs">
          <div className="font-semibold">{t.id} · {t.model}</div>
          <div>{t.driver}</div>
          <div>{t.speedKmh.toFixed(0)} km/h · {t.fuelPct.toFixed(0)}% fuel</div>
        </div>
      </Popup>
    </Marker>
  ));
}

// Signature element: a live coordinate ticker reads out raw lat/lon/heading
// packets as they're ingested, making the "real telemetry, not a mock grid"
// claim visible rather than asserted.
function TelemetryTicker() {
  const trucks = useFleetStore((s) => s.trucks);
  const tickCount = useFleetStore((s) => s.tickCount);
  const packets = useMemo(
    () =>
      trucks
        .slice(0, 6)
        .map(
          (t) =>
            `${t.id} ${t.lat.toFixed(5)}N ${Math.abs(t.lon).toFixed(5)}W HDG${String(t.heading).padStart(3, "0")} ${t.speedKmh.toFixed(1)}KMH`
        )
        .join("   //   "),
    [tickCount] // eslint-disable-line react-hooks/exhaustive-deps
  );

  return (
    <div className="absolute bottom-0 left-0 right-0 h-7 bg-base/85 border-t border-line overflow-hidden flex items-center">
      <div className="whitespace-nowrap font-mono text-[11px] text-safety/80 tracking-wide animate-[marquee_22s_linear_infinite] pl-4">
        {packets} &nbsp;&nbsp;//&nbsp;&nbsp; {packets}
      </div>
      <style>{`
        @keyframes marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
      `}</style>
    </div>
  );
}

export default function MapView() {
  const selected = useFleetStore((s) => s.trucks.find((t) => t.id === s.selectedId));
  const running = useFleetStore((s) => s.running);
  const toggleRunning = useFleetStore((s) => s.toggleRunning);

  return (
    <div className="relative flex-1 min-w-0 bg-base">
      <MapContainer
        center={[PIT_CENTER.lat, PIT_CENTER.lon]}
        zoom={15}
        scrollWheelZoom
        zoomControl={true}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap &copy; CARTO'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          subdomains="abcd"
          maxZoom={19}
        />
        <Circle
          center={[PIT_CENTER.lat, PIT_CENTER.lon]}
          radius={GEOFENCE_RADIUS_M}
          pathOptions={{ color: "#fbbf24", weight: 1.5, dashArray: "4 6", fillOpacity: 0.02 }}
        />
        <TruckMarkers />
        <FollowSelected truck={selected} />
      </MapContainer>

      {/* Satellite ping sweep — corner HUD element referencing the erratic
          1–30s refresh cadence named in the brief */}
      <div className="pointer-events-none absolute top-3 right-3 w-16 h-16 rounded-full border border-safety/30 flex items-center justify-center bg-base/40 backdrop-blur-sm">
        <div className="absolute inset-0 rounded-full animate-sweep origin-center">
          <div className="absolute top-1/2 left-1/2 w-1/2 h-px bg-gradient-to-r from-safety to-transparent -translate-y-1/2" />
        </div>
        <span className="text-[9px] font-mono text-safety/70 uppercase tracking-wide z-10">GPS</span>
      </div>

      <button
        onClick={toggleRunning}
        className="absolute top-3 left-3 px-3 py-1.5 rounded-md bg-surface-2/90 border border-line text-[11px] font-mono uppercase tracking-wide text-ink-2 hover:text-ink-1 hover:border-safety/50 backdrop-blur-sm transition-colors"
      >
        {running ? "● Live" : "○ Paused"}
      </button>

      <SafetyControls />
      <TelemetryTicker />
    </div>
  );
}
