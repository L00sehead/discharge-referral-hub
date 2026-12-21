import { useSyncExternalStore } from "react";
import { STAFF } from "@/data/people";
import { QUEUES, ROLES, type Queue } from "@/domain/types";
import { HOME_QUEUE, QUEUE_INFO } from "@/domain/workflow";

/**
 * Role settings an admin can change: the roles, which queues each picks up from, and what each can do with each field.
 * The rules in domain/workflow read QUEUE_INFO and HOME_QUEUE, so the settings are written into those two objects
 * rather than copied into a second rule. The starting values are whatever those files hold when the page loads.
 */
export type FieldAccess = "edit" | "read" | "hidden";
/** What a role can do with one queue: pick up from it, only look at it, or not see it at all. */
export type QueueAccess = "pickup" | "view" | "none";
export interface RoleSetting { name: string; person: string; home: Queue; pickUp: Queue[]; noView: Queue[]; fields: Record<string, FieldAccess>; builtIn: boolean }
export interface Permissions { roles: RoleSetting[] }
export const ADMIN_ROLE = "Admin";

const KEY = "cth-permissions-v1";
const START_ORDER = Object.fromEntries(QUEUES.map((q) => [q, [...QUEUE_INFO[q].roles]])) as Record<Queue, string[]>;
export const DEFAULTS: Permissions = {
  roles: ROLES.map((name) => ({ name, person: STAFF[name][0], home: HOME_QUEUE[name] ?? QUEUES[0], pickUp: QUEUES.filter((q) => QUEUE_INFO[q].roles.includes(name)), noView: [], fields: {}, builtIn: true })),
};

let current = DEFAULTS;
let loaded = false;
const listeners = new Set<() => void>();

/** Writes the settings into the objects the rules read, keeping the original order of roles in each queue. */
function apply(p: Permissions) {
  for (const q of QUEUES) {
    const allowed = p.roles.filter((r) => r.pickUp.includes(q)).map((r) => r.name);
    QUEUE_INFO[q].roles = [...START_ORDER[q].filter((n) => allowed.includes(n)), ...allowed.filter((n) => !START_ORDER[q].includes(n))];
  }
  for (const key of Object.keys(HOME_QUEUE)) delete HOME_QUEUE[key];
  for (const r of p.roles) HOME_QUEUE[r.name] = r.home;
}
const isQueue = (q: unknown): q is Queue => QUEUES.some((x) => x === q);
const isAccess = (a: unknown): a is FieldAccess => a === "edit" || a === "read" || a === "hidden";
/** Keeps only settings in the expected shape, and makes sure the original roles are always there. */
function sanitize(raw: unknown): Permissions | null {
  if (typeof raw !== "object" || raw === null || !("roles" in raw) || !Array.isArray(raw.roles)) return null;
  const roles: RoleSetting[] = [];
  for (const item of raw.roles as unknown[]) {
    if (typeof item !== "object" || item === null) continue;
    const r = item as Partial<RoleSetting>;
    if (typeof r.name !== "string" || !r.name.trim() || typeof r.person !== "string" || roles.some((x) => x.name === r.name)) continue;
    const fields: Record<string, FieldAccess> = {};
    for (const [k, v] of Object.entries(r.fields ?? {})) if (isAccess(v) && v !== "edit") fields[k] = v;
    const home = isQueue(r.home) ? r.home : QUEUES[0], noView = Array.isArray(r.noView) ? QUEUES.filter((q) => q !== home && r.noView?.includes(q)) : [];
    roles.push({ name: r.name, person: r.person, home, pickUp: Array.isArray(r.pickUp) ? QUEUES.filter((q) => !noView.includes(q) && r.pickUp?.includes(q)) : [], noView, fields, builtIn: ROLES.some((x) => x === r.name) });
  }
  for (const d of DEFAULTS.roles) if (!roles.some((r) => r.name === d.name)) roles.push(d);
  return { roles };
}
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { const raw = localStorage.getItem(KEY); const saved = raw ? sanitize(JSON.parse(raw)) : null; if (saved) { current = saved; apply(current); } } catch { /* storage unavailable: the starting settings are used */ }
}
const notify = () => listeners.forEach((l) => l());

export const permissions = {
  get: () => current,
  subscribe(listener: () => void) { const first = !loaded; load(); listeners.add(listener); if (first && current !== DEFAULTS) queueMicrotask(notify); return () => { listeners.delete(listener); }; },
  set(next: Permissions) {
    loaded = true; current = next; apply(current);
    try { if (next === DEFAULTS) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* kept until the page is reloaded */ }
    notify();
  },
  /** Back to the settings the demo starts with. */
  reset() { permissions.set(DEFAULTS); },
};
export const usePermissions = (): Permissions => useSyncExternalStore(permissions.subscribe, permissions.get, () => DEFAULTS);

/** The made-up person you are signed in as for a role. */
export const personFor = (role: string) => current.roles.find((r) => r.name === role)?.person ?? role;
export const fieldAccess = (p: Permissions, role: string, key: string): FieldAccess => p.roles.find((r) => r.name === role)?.fields[key] ?? "edit";

const change = (p: Permissions, role: string, edit: (r: RoleSetting) => RoleSetting): Permissions => ({ roles: p.roles.map((r) => (r.name === role ? edit(r) : r)) });
export const queueAccess = (p: Permissions, role: string, queue: Queue): QueueAccess => {
  const r = p.roles.find((x) => x.name === role);
  return r?.noView.includes(queue) ? "none" : r?.pickUp.includes(queue) ? "pickup" : "view";
};
/** Whether a role may see a queue and open the referrals in it. A role that isn't in the settings can view everything. */
export const canView = (p: Permissions, role: string, queue: Queue) => queueAccess(p, role, queue) !== "none";
export const withQueueAccess = (p: Permissions, role: string, queue: Queue, access: QueueAccess) => change(p, role, (r) => {
  if (access === "none" && r.home === queue) throw new Error(`${queue} is this role's own queue. Change its own queue first.`);
  return { ...r, pickUp: QUEUES.filter((q) => (q === queue ? access === "pickup" : r.pickUp.includes(q))), noView: QUEUES.filter((q) => (q === queue ? access === "none" : r.noView.includes(q))) };
});
export const withPickUp = (p: Permissions, role: string, queue: Queue, can: boolean) => withQueueAccess(p, role, queue, can ? "pickup" : "view");
export const withHome = (p: Permissions, role: string, home: Queue) => change(p, role, (r) => {
  if (r.noView.includes(home)) throw new Error(`This role can't view ${home}, so it can't be its own queue.`);
  return { ...r, home };
});
export const withField = (p: Permissions, role: string, key: string, access: FieldAccess) => change(p, role, (r) => {
  const fields = { ...r.fields };
  if (access === "edit") delete fields[key]; else fields[key] = access;
  return { ...r, fields };
});
/** Adds a role that can view every queue and pick up from none, until an admin says otherwise. */
export function withNewRole(p: Permissions, input: { name: string; person: string; home: Queue }): Permissions {
  const name = input.name.trim(), person = input.person.trim(), same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  if (!name) throw new Error("Give the role a name.");
  if (p.roles.some((r) => same(r.name, name))) throw new Error("There is already a role with that name.");
  if (!person) throw new Error("Give the name of the made-up person for this role.");
  if (p.roles.some((r) => same(r.person, person))) throw new Error("That person is already used for another role.");
  return { roles: [...p.roles, { name, person, home: input.home, pickUp: [], noView: [], fields: {}, builtIn: false }] };
}
export function withoutRole(p: Permissions, role: string): Permissions {
  if (p.roles.find((r) => r.name === role)?.builtIn !== false) throw new Error("The roles the demo starts with can't be removed.");
  return { roles: p.roles.filter((r) => r.name !== role) };
}
