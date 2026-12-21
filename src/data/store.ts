import { useSyncExternalStore } from "react";
import type { Actor, Referral, Role } from "@/domain/types";
import { generateReferrals } from "./generate";
import { personFor } from "@/lib/permissions";

/** In-memory demo store. Nothing leaves the browser: only changes made during the demo are kept, in localStorage. */
const KEY = "cth-demo-v1", FRESH_FOR = 12 * 60 * 60_000;
interface Saved { seededAt: number; role: Role; changed: Referral[]; tour: { open: boolean; step: number } }
export interface DemoState { ready: boolean; seededAt: number; role: Role; referrals: Referral[]; tour: { open: boolean; step: number } }

const EMPTY: DemoState = { ready: false, seededAt: 0, role: "Care coordinator", referrals: [], tour: { open: false, step: 0 } };
let state: DemoState = EMPTY;
let changed = new Map<number, Referral>();
const listeners = new Set<() => void>();

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify({ seededAt: state.seededAt, role: state.role, changed: [...changed.values()], tour: state.tour } satisfies Saved)); } catch { /* storage unavailable: the demo still works until the page is reloaded */ }
}
function set(next: Partial<DemoState>) { state = { ...state, ...next }; persist(); listeners.forEach((l) => l()); }
function merge(base: Referral[]) {
  const ids = new Set(base.map((r) => r.id));
  return [...base.map((r) => changed.get(r.id) ?? r), ...[...changed.values()].filter((r) => !ids.has(r.id))];
}
function init() {
  if (state.ready || typeof window === "undefined") return;
  let saved: Saved | null = null;
  try { const raw = localStorage.getItem(KEY); saved = raw ? (JSON.parse(raw) as Saved) : null; } catch { saved = null; }
  const usable = saved && Array.isArray(saved.changed) && Date.now() - saved.seededAt < FRESH_FOR ? saved : null;
  const seededAt = usable?.seededAt ?? Date.now();
  changed = new Map((usable?.changed ?? []).map((r) => [r.id, r]));
  state = { ready: true, seededAt, role: usable?.role ?? "Care coordinator", referrals: merge(generateReferrals(seededAt)), tour: usable?.tour ?? { open: false, step: 0 } };
}
export const store = {
  getState: () => state,
  subscribe(listener: () => void) { const first = !state.ready; init(); listeners.add(listener); if (first && state.ready) queueMicrotask(() => listeners.forEach((l) => l())); return () => { listeners.delete(listener); }; },
  start: init,
  actor: (role: Role = state.role): Actor => ({ name: personFor(role), role }),
  setRole(role: Role) { set({ role }); },
  get: (id: number) => state.referrals.find((r) => r.id === id),
  /** Runs a rule from domain/workflow on one referral. Throws the rule's message if it isn't allowed. */
  update(id: number, rule: (r: Referral, actor: Actor, now: number) => Referral, as?: Role) {
    const current = store.get(id); if (!current) throw new Error("That referral can't be found.");
    const next = rule(current, store.actor(as), Date.now());
    changed.set(id, next); set({ referrals: state.referrals.map((r) => (r.id === id ? next : r)) });
    return next;
  },
  add(build: (id: number, actor: Actor, now: number) => Referral) {
    const id = Math.max(1000, ...state.referrals.map((r) => r.id)) + 1, next = build(id, store.actor(), Date.now());
    changed.set(id, next); set({ referrals: [...state.referrals, next] });
    return next;
  },
  setTour(tour: Partial<DemoState["tour"]>) { set({ tour: { ...state.tour, ...tour } }); },
  /** Back to the starting patients, with fresh times. */
  reset() { changed = new Map(); const seededAt = Date.now(); set({ ready: true, seededAt, role: "Care coordinator", referrals: generateReferrals(seededAt), tour: { open: state.tour.open, step: 0 } }); },
};
export const useDemo = (): DemoState => useSyncExternalStore(store.subscribe, store.getState, () => EMPTY);
