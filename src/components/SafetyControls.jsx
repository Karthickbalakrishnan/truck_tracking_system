import { useState } from "react";
import { useFleetStore, useSelectedTruck } from "../store/fleetStore";

// Fitts's Law: safety-critical actions get large hit-areas (min 48px) and
// live in a fixed, predictable corner so a stressed supervisor never has to
// hunt for them mid-incident.
export default function SafetyControls() {
  const truck = useSelectedTruck();
  const immobilize = useFleetStore((s) => s.immobilize);
  const [confirming, setConfirming] = useState(false);

  const handleImmobilize = () => {
    if (!confirming) {
      setConfirming(true);
      setTimeout(() => setConfirming(false), 4000);
      return;
    }
    immobilize(truck.id);
    setConfirming(false);
  };

  return (
    <div className="absolute bottom-9 right-4 flex flex-col gap-2 z-[400]">
      <button
        className="min-h-[48px] px-5 rounded-xl bg-surface-2/95 border border-line hover:border-safety/60 text-ink-1 text-sm font-medium flex items-center gap-2.5 shadow-elevate backdrop-blur-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-safety"
        onClick={() => {}}
      >
        <span className="w-2 h-2 rounded-full bg-compliance" />
        Voice Link — {truck?.id}
      </button>

      <button
        onClick={handleImmobilize}
        className={`min-h-[48px] px-5 rounded-xl border text-sm font-semibold flex items-center gap-2.5 shadow-elevate backdrop-blur-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-critical ${
          confirming
            ? "bg-critical text-base border-critical animate-pulse"
            : "bg-surface-2/95 border-line hover:border-critical/60 text-ink-1"
        }`}
      >
        {confirming ? "Confirm immobilize?" : `Remote Immobilize — ${truck?.id ?? ""}`}
      </button>
    </div>
  );
}
