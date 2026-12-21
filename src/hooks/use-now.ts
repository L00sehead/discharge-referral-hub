import { useEffect, useState } from "react";
import { store } from "@/data/store";

/** The current time, refreshed every 30 seconds and whenever the demo data changes. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 30_000);
    const stop = store.subscribe(tick);
    return () => { window.clearInterval(timer); stop(); };
  }, []);
  return now;
}
