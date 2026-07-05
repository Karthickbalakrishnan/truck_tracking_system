import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

// Fictional pit center — modeled loosely on an open-pit copper mine.
export const PIT_CENTER = { lat: 40.5265, lon: -112.1493 };
export const GEOFENCE_RADIUS_M = 950; // safe haul-road operating radius

const MODELS = [
  { model: "CAT 797F", type: "Haul Truck", capacityT: 400 },
  { model: "CAT 793D", type: "Haul Truck", capacityT: 240 },
  { model: "CAT 777G", type: "Haul Truck", capacityT: 100 },
  { model: "CAT 6060", type: "Hydraulic Shovel", capacityT: 0 },
  { model: "CAT 785D", type: "Water Truck", capacityT: 0 },
];

const NAMES = [
  "R. Alvarez", "T. Nakamura", "S. Okafor", "M. Petrov", "J. Lindqvist",
  "A. Reddy", "K. Dubois", "L. Mahlangu", "P. Costa", "D. Whithorse",
];

function metersToDeg(lat) {
  // rough conversion for small local displacement
  return { dLat: 1 / 111320, dLon: 1 / (111320 * Math.cos((lat * Math.PI) / 180)) };
}

function haversineMeters(a, b) {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function seedTrucks() {
  const trucks = [];
  for (let i = 0; i < 10; i++) {
    const spec = MODELS[i % MODELS.length];
    const angle = (i / 10) * Math.PI * 2;
    const r = 300 + Math.random() * 500;
    const lat = PIT_CENTER.lat + (r * Math.cos(angle)) / 111320;
    const lon =
      PIT_CENTER.lon + (r * Math.sin(angle)) / (111320 * Math.cos((PIT_CENTER.lat * Math.PI) / 180));
    trucks.push({
      id: `HT-${100 + i}`,
      driver: NAMES[i % NAMES.length],
      model: spec.model,
      type: spec.type,
      capacityT: spec.capacityT,
      lat,
      lon,
      heading: Math.round(Math.random() * 360),
      speedKmh: spec.type === "Haul Truck" ? 20 + Math.random() * 20 : 5 + Math.random() * 10,
      fuelPct: 55 + Math.random() * 40,
      payloadT: spec.capacityT ? Math.round(spec.capacityT * (0.4 + Math.random() * 0.6)) : 0,
      hoursOnShift: Number((Math.random() * 9).toFixed(1)),
      status: "active", // active | idle | fault | breach
      history: [],
    });
  }
  return trucks;
}

function stepTruck(t) {
  const { dLat, dLon } = metersToDeg(t.lat);
  const rand = Math.random();

  // Occasional idle / fault state transitions (kept low-probability so the
  // dashboard reads as "mostly nominal" like a real shift).
  let status = t.status;
  if (status === "fault" && rand < 0.3) status = "active";
  else if (rand < 0.015) status = "fault";
  else if (rand < 0.05) status = (status === "idle" ? "active" : "idle");

  const moving = status === "active";
  const speedKmh = moving
    ? Math.max(5, Math.min(45, t.speedKmh + (Math.random() - 0.5) * 6))
    : Math.max(0, t.speedKmh * 0.4);

  const headingJitter = (Math.random() - 0.5) * 18;
  const heading = (t.heading + headingJitter + 360) % 360;

  // distance covered in ~1s tick, exaggerated slightly for visible motion
  const metersPerTick = moving ? (speedKmh * 1000) / 3600 * 3 : 0;
  const rad = (heading * Math.PI) / 180;
  const lat = t.lat + Math.cos(rad) * metersPerTick * dLat;
  const lon = t.lon + Math.sin(rad) * metersPerTick * dLon;

  const distFromCenter = haversineMeters(PIT_CENTER, { lat, lon });
  const breached = distFromCenter > GEOFENCE_RADIUS_M;

  const fuelBurn = moving ? 0.04 + speedKmh * 0.0025 : 0.008;
  const fuelPct = Math.max(4, t.fuelPct - fuelBurn);

  const hoursOnShift = Math.min(12, t.hoursOnShift + 1 / 3600);
  const fatigue = Math.min(100, Math.max(0, (hoursOnShift / 12) * 70 + (moving ? 10 : 25)));

  const nextStatus = breached ? "breach" : status;

  const entry = {
    t: Date.now(),
    fuel: Number(fuelPct.toFixed(1)),
    speed: Number(speedKmh.toFixed(1)),
    payload: t.payloadT,
  };
  const history = [...t.history, entry].slice(-30);

  return {
    ...t,
    lat,
    lon,
    heading: Math.round(heading),
    speedKmh: Number(speedKmh.toFixed(1)),
    fuelPct: Number(fuelPct.toFixed(1)),
    hoursOnShift: Number(hoursOnShift.toFixed(2)),
    fatigue: Number(fatigue.toFixed(0)),
    status: nextStatus,
    history,
  };
}

export const useFleetStore = create(
  subscribeWithSelector((set, get) => ({
    trucks: seedTrucks(),
    selectedId: "HT-100",
    tickCount: 0,
    running: true,

    tick: () =>
      set((state) => ({
        tickCount: state.tickCount + 1,
        trucks: state.trucks.map(stepTruck),
      })),

    selectTruck: (id) => set({ selectedId: id }),

    toggleRunning: () => set((state) => ({ running: !state.running })),

    immobilize: (id) =>
      set((state) => ({
        trucks: state.trucks.map((t) =>
          t.id === id ? { ...t, status: "fault", speedKmh: 0 } : t
        ),
      })),
  }))
);

// Narrow selector hooks — each component subscribes only to the slice it
// renders from, so a GPS tick that moves Truck A does not re-render the
// Inspector panel unless Truck A is the one currently selected.
export const useSelectedTruck = () =>
  useFleetStore((s) => s.trucks.find((t) => t.id === s.selectedId) || s.trucks[0]);

export const useTruckSummaries = () =>
  useFleetStore((s) =>
    s.trucks.map((t) => ({
      id: t.id,
      model: t.model,
      driver: t.driver,
      status: t.status,
      speedKmh: t.speedKmh,
      fuelPct: t.fuelPct,
    }))
  );

export const useFleetKPIs = () =>
  useFleetStore((s) => {
    const trucks = s.trucks;
    const active = trucks.filter((t) => t.status === "active").length;
    const faults = trucks.filter((t) => t.status === "fault" || t.status === "breach").length;
    const idle = trucks.filter((t) => t.status === "idle").length;
    const haulTrucks = trucks.filter((t) => t.type === "Haul Truck");
    const targetT = haulTrucks.reduce((a, t) => a + t.capacityT, 0);
    const currentT = haulTrucks.reduce((a, t) => a + t.payloadT, 0);
    const productionPct = targetT ? Math.round((currentT / targetT) * 100) : 0;
    const idleFuelCostPerHr = idle * 38; // modeled $/hr idle burn per unit
    return {
      deployments: `${trucks.length - faults}/${trucks.length}`,
      faults,
      productionPct,
      idleOverheadUsd: idleFuelCostPerHr,
    };
  });
