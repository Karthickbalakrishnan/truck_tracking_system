import { useEffect } from "react";
import TopRibbon from "./components/TopRibbon";
import RosterPanel from "./components/RosterPanel";
import MapView from "./components/MapView";
import InspectorPanel from "./components/InspectorPanel";
import { useFleetStore } from "./store/fleetStore";

export default function App() {
  const running = useFleetStore((s) => s.running);

  // Simulated 1Hz GPS ping cadence. In production this effect would be
  // replaced by a WebSocket/MQTT subscription pushing CAN-bus + GPS frames;
  // the store's tick() shape is unchanged either way.
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => useFleetStore.getState().tick(), 1000);
    return () => clearInterval(id);
  }, [running]);

  return (
    <div className="h-screen w-screen flex flex-col bg-base font-body overflow-hidden">
      <TopRibbon />
      <div className="flex flex-1 min-h-0">
        <RosterPanel />
        <MapView />
        <InspectorPanel />
      </div>
    </div>
  );
}
