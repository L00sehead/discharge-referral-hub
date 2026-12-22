import { useSyncExternalStore } from "react";
import { UNIT_BEDS } from "@/lib/p2-capacity";

/** Beds open in each P2 unit. An admin can change them when beds close or re-open; kept in this browser only, like the role settings. */
export type BedsOpen = Record<string, number>;
export const MAX_BEDS = 99;
const KEY = "cth-p2-beds-v1";
export const DEFAULT_BEDS: BedsOpen = Object.fromEntries(Object.entries(UNIT_BEDS).map(([unit, b]) => [unit, b.flexedTo ?? b.beds]));

/** A whole number of beds from 0 to MAX_BEDS, or null when the entry is not one. */
export function parseBeds(text: string): number | null {
  if (!/^\d+$/.test(text.trim())) return null;
  const n = Number(text.trim());
  return n <= MAX_BEDS ? n : null;
}
/** The bed numbers with one unit changed. Throws for a unit with no starting figure or a number that is not allowed. */
export function withBeds(beds: BedsOpen, unit: string, open: number): BedsOpen {
  if (!(unit in DEFAULT_BEDS)) throw new Error(`No bed figure for ${unit}`);
  if (!Number.isInteger(open) || open < 0 || open > MAX_BEDS) throw new Error("Beds must be a whole number from 0 to 99");
  return { ...beds, [unit]: open };
}
function sanitize(raw: unknown): BedsOpen | null {
  if (typeof raw !== "object" || raw === null) return null;
  const next = { ...DEFAULT_BEDS };
  for (const [unit, value] of Object.entries(raw)) if (unit in DEFAULT_BEDS && Number.isInteger(value) && value >= 0 && value <= MAX_BEDS) next[unit] = value as number;
  return next;
}

let current = DEFAULT_BEDS;
let loaded = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { const raw = localStorage.getItem(KEY); const saved = raw ? sanitize(JSON.parse(raw)) : null; if (saved) current = saved; } catch { /* storage unavailable: the starting numbers are used */ }
}
export const p2Beds = {
  get: () => current,
  subscribe(listener: () => void) { const first = !loaded; load(); listeners.add(listener); if (first && current !== DEFAULT_BEDS) queueMicrotask(notify); return () => { listeners.delete(listener); }; },
  set(next: BedsOpen) {
    loaded = true; current = next;
    try { if (next === DEFAULT_BEDS) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* kept until the page is reloaded */ }
    notify();
  },
  /** Back to the numbers the demo starts with. */
  reset() { p2Beds.set(DEFAULT_BEDS); },
};
export const useP2Beds = (): BedsOpen => useSyncExternalStore(p2Beds.subscribe, p2Beds.get, () => DEFAULT_BEDS);
