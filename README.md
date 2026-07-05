# MineStar™ Command — Supervisor Fleet Control Center

A working React dashboard prototype for the *Cat® MineStar™ Command* UX case
study: a real-time telemetry and logistics control center for mining/earthmoving
shift supervisors.

## Stack

| Concern | Choice | Why |
|---|---|---|
| Build | Vite + React 19 | Fast HMR for iterative UI work |
| Styling | Tailwind CSS 3 | Utility-first, tokenized M3-style dark theme |
| Geospatial | `react-leaflet` + Leaflet (CARTO dark tiles) | Real vector tile map, no API key required — actual lat/lon rendering, not a CSS grid mock |
| Charts | `recharts` | Responsive SVG line charts for fuel/speed time-series |
| State | `zustand` (+ `subscribeWithSelector`) | Lightweight global store built to survive 1Hz GPS pings across 10 concurrent units |

## Running it

```bash
npm install
npm run dev      # local dev server
npm run build    # production build → dist/
```

## Architecture notes (for the "how did you prevent re-render storms" question)

The store lives in `src/store/fleetStore.js`. Every tick (`tick()`) advances
all trucks' positions, fuel, speed, and status in one `set()` call — that's
the part of the tree that *has* to update every second.

What doesn't re-render on every tick:

- **`InspectorPanel`** subscribes via `useSelectedTruck()`, a selector that
  returns only the one truck object matching `selectedId`. Zustand's default
  reference-equality check means the panel only re-renders when *that*
  truck's object identity changes — not when any of the other nine do.
- **`RosterPanel`** subscribes via `useTruckSummaries()`, a selector that maps
  down to only the five fields the row actually renders (id, model, driver,
  status, speed, fuel), rather than the full truck record (including its
  30-entry history buffer).
- **`TopRibbon`** subscribes via `useFleetKPIs()`, which pre-aggregates the
  fleet into four numbers so the ribbon never touches individual truck
  objects at all.
- Map markers are plain Leaflet `divIcon`s driven by the same store slice —
  Leaflet's own imperative layer (not React's reconciler) handles marker
  position updates, which is what lets ~10+ moving markers stay smooth
  without React re-diffing the whole SVG tree every second.

Swapping the `setInterval` in `App.jsx` for a WebSocket/MQTT subscription is
a one-function change — `tick()` and the rest of the store are transport-agnostic.

## UX law → implementation map

- **Hick's Law** — `InspectorPanel`'s three tabs (Drive Metrics / ELD Logs /
  Diagnostics) reveal one slice of data at a time instead of ~40 fields at once.
- **Miller's Law** — `TopRibbon` is hard-capped at exactly four KPI blocks
  (Deployments, Faults, Production Target, Idle Overhead).
- **Fitts's Law** — `SafetyControls`' Voice Link and Remote Immobilize buttons
  are ≥48px tall, live in a fixed bottom-right position, and the destructive
  action requires a second confirming tap rather than a hover-only guard.

## Design tokens

```
base        #09090b   surface-1   #131316   surface-2   #1c1c20
line        #2a2a2f   safety      #fbbf24   compliance  #10b981
critical    #f43f5e   hazard      #d97706
display     Rajdhani  body        Inter     mono        JetBrains Mono
```

Rajdhani (a condensed, technical display face used across HUD/instrument-panel
design work) carries the KPI numbers and headers; Inter handles body copy;
JetBrains Mono is reserved for anything that reads as raw telemetry —
coordinates, IDs, timestamps — so the eye learns to trust monospace as "this
is a direct sensor reading," a distinction a generic single-font UI loses.

## Data note

Truck positions, fuel burn, fatigue, and fault states are simulated client-side
(`stepTruck()` in the store) with a bounded random walk inside a modeled
geofence — there is no live CAN-bus/GPS feed behind this build. The simulation
is structured so that swapping in a real feed only touches `tick()`.
