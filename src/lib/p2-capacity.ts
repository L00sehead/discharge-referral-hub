import { P2_ROWS, type P2Row } from "@/data/p2Tracker.rows";
import { DESTINATIONS } from "@/domain/listChoices";

/** One view of P2 beds, worked out from the P2 tracker List. The tracker has no bed totals; those come from UNIT_BEDS, the figures the team gave. */
const DAY = 24 * 60 * 60_000;
export type P2State = "In a bed" | "Due in" | "Waiting";
export interface P2Person {
  name: string; hospital: string | null; pathway: string | null; unit: string | null; floor: string | null; state: P2State; status: string | null; transfer: string | null;
  firstUnit: string | null; firstResponse: string | null; rejection: string | null; delayReason: string | null;
  sourcing: number | null; planned: number | null; admitted: number | null; nctr: number | null; booked: number | null; edd: number | null;
}
/** Beds in each unit, as given by the team. `flexedTo` is the number open at the moment when it differs from the usual number. */
export const UNIT_BEDS: Record<string, { beds: number; flexedTo?: number }> = {
  "Bennerley Fields": { beds: 40 }, "Perth House": { beds: 24 }, "Staveley Centre": { beds: 32 }, "Thomas Fields": { beds: 19 }, "Alton Ward": { beds: 12 },
  "Butterley Ward": { beds: 16 }, "Fenton Ward": { beds: 8, flexedTo: 10 }, "Heanor Ward": { beds: 16 }, "Okeover Ward": { beds: 16 }, "Oker Ward": { beds: 12 },
};
/** Beds open now: the number an admin has set when there is one, then the flexed number, otherwise the usual number. Null when the unit has no figure. */
export const bedsOpen = (unit: string, set?: Record<string, number>): number | null => { const b = UNIT_BEDS[unit]; return b ? (set?.[unit] ?? b.flexedTo ?? b.beds) : null; };
export const NO_UNIT = "Unit not recorded";
/** Admitted means in a bed; accepted by a unit but not yet admitted means due in; otherwise still waiting for a unit. */
export const stateOf = (row: P2Row): P2State => (row.admitted !== undefined ? "In a bed" : row.unit ? "Due in" : "Waiting");

export function p2People(now: number, rows: readonly P2Row[] = P2_ROWS): P2Person[] {
  const start = new Date(now); start.setHours(0, 0, 0, 0); const today = start.getTime();
  const at = (days: number | undefined) => (days === undefined ? null : today + days * DAY);
  return rows.map((row) => ({
    name: row.name, hospital: row.hospital ?? null, pathway: row.pathway ?? null, unit: row.unit ?? null, floor: row.floor ?? null, state: stateOf(row), status: row.status ?? null, transfer: row.transfer ?? null,
    firstUnit: row.firstUnit ?? null, firstResponse: row.firstResponse ?? null, rejection: row.rejection ?? null, delayReason: row.delayReason ?? null,
    sourcing: at(row.sourcing), planned: at(row.planned), admitted: at(row.admitted), nctr: at(row.nctr), booked: at(row.booked), edd: at(row.edd),
  }));
}
/** People admitted with nothing under "Accepted by" have no unit to sit under, so the page leaves them out of every figure. */
export const hasNoUnit = (p: P2Person) => p.state === "In a bed" && p.unit === null;
export const withUnit = (people: P2Person[]) => people.filter((p) => !hasNoUnit(p));
/** P2a or P2b, read from the app's list of discharge destinations (for example "P2a - Bennerley Fields"). */
export function unitType(unit: string): string {
  const first = unit.split(" ")[0] ?? unit;
  return DESTINATIONS.find((d) => /^P2[ab] - /.test(d) && d.includes(first))?.slice(0, 3) ?? "P2";
}
const median = (n: number[]) => { if (!n.length) return null; const s = [...n].sort((a, b) => a - b), m = Math.floor(s.length / 2); return s.length % 2 ? (s[m] ?? 0) : ((s[m - 1] ?? 0) + (s[m] ?? 0)) / 2; };
export const daysBetween = (then: number, now: number) => Math.max(0, Math.floor((now - then) / DAY));

export interface UnitSummary { unit: string; type: string; beds: number | null; usualBeds: number | null; free: number | null; inBed: number; dueIn: number; ready: number; booked: number; medianStay: number | null }
export function unitSummaries(people: P2Person[], now: number, set?: Record<string, number>): UnitSummary[] {
  const names = [...new Set(people.filter((p) => p.state !== "Waiting").map((p) => p.unit ?? NO_UNIT))];
  return names.map((unit) => {
    const here = people.filter((p) => (p.unit ?? NO_UNIT) === unit), inBed = here.filter((p) => p.state === "In a bed");
    const beds = bedsOpen(unit, set);
    return { unit, type: unit === NO_UNIT ? "" : unitType(unit), beds, usualBeds: UNIT_BEDS[unit]?.beds ?? null, free: beds === null ? null : beds - inBed.length, inBed: inBed.length, dueIn: here.filter((p) => p.state === "Due in").length, ready: inBed.filter((p) => p.nctr !== null).length,
      booked: inBed.filter((p) => p.booked !== null).length, medianStay: median(inBed.map((p) => daysBetween(p.admitted ?? now, now))) };
  }).sort((a, b) => (a.unit === NO_UNIT ? 1 : b.unit === NO_UNIT ? -1 : a.type.localeCompare(b.type) || a.unit.localeCompare(b.unit)));
}
export function capacityTotals(people: P2Person[], set?: Record<string, number>) {
  const inBed = people.filter((p) => p.state === "In a bed");
  const beds = [...new Set(people.filter((p) => p.state !== "Waiting" && p.unit !== null).map((p) => p.unit as string))].reduce((n, u) => n + (bedsOpen(u, set) ?? 0), 0);
  const counted = inBed.filter((p) => p.unit !== null && bedsOpen(p.unit) !== null).length;
  return { beds, free: beds - counted, inBed: inBed.length, dueIn: people.filter((p) => p.state === "Due in").length, waiting: people.filter((p) => p.state === "Waiting").length, ready: inBed.filter((p) => p.nctr !== null).length, booked: inBed.filter((p) => p.booked !== null).length };
}
/** Why people who no longer need the bed are still in it, most common first. */
export function delayReasons(people: P2Person[]): { name: string; count: number }[] {
  const m = new Map<string, number>();
  for (const p of people) if (p.state === "In a bed" && p.nctr !== null) { const name = p.delayReason ?? "Reason not recorded"; m.set(name, (m.get(name) ?? 0) + 1); }
  return [...m].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}
