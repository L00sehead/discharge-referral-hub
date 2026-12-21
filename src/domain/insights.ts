import { ACCEPTED, STATUS } from "./listChoices";
import { QUEUES, type Queue, type Referral } from "./types";
import { minutesSince, needsAttention, overTwoHours, queueList } from "./workflow";

const DAY = 86_400_000;
export interface QueueSummary { queue: Queue; count: number; overTwoHours: number; longestWait: number | null; notPickedUp: number }
export const queueSummaries = (all: Referral[], now: number): QueueSummary[] => QUEUES.map((queue) => { const list = queueList(all, queue); return { queue, count: list.length, overTwoHours: list.filter((r) => overTwoHours(r, now)).length, longestWait: list[0]?.received ?? null, notPickedUp: list.filter((r) => !r.pickedUp).length }; });
export const attentionList = (all: Referral[], now: number) => all.filter((r) => needsAttention(r, now)).sort((a, b) => a.received - b.received);
const median = (n: number[]) => { if (!n.length) return null; const s = [...n].sort((a, b) => a - b), m = Math.floor(s.length / 2); return s.length % 2 ? (s[m] ?? 0) : ((s[m - 1] ?? 0) + (s[m] ?? 0)) / 2; };
const tally = (items: (string | null)[]) => { const m = new Map<string, number>(); for (const i of items) if (i) m.set(i, (m.get(i) ?? 0) + 1); return [...m].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count); };
export const pathwayGroup = (r: Referral) => (r.pathway ? (/^Fast/.test(r.pathway) ? "Fast Track" : /^Early/.test(r.pathway) ? "Early planning" : `Pathway ${r.pathway[1]}`) : null);
/** Everything here is worked out from the same records staff use. Covers the 28 days up to yesterday. */
export function insights(all: Referral[], now: number) {
  const d = new Date(now); d.setHours(0, 0, 0, 0); const today = d.getTime(), from = today - 28 * DAY;
  const recent = all.filter((r) => r.received >= from && r.received < today), decided = recent.filter((r) => r.triagedAt !== null), open = all.filter((r) => r.status !== STATUS.closed);
  const perDay = Array.from({ length: 28 }, (_, i) => { const start = from + i * DAY + 2 * 3_600_000, key = new Date(start).toDateString(); return { date: start, count: recent.filter((r) => new Date(r.received).toDateString() === key).length }; });
  const outcome = recent.filter((r) => r.acceptedFirstTime !== null), times = decided.map((r) => minutesSince(r.received, r.triagedAt ?? 0));
  return {
    received: recent.length, perWeek: Math.round(recent.length / 4), perDay, openNow: open.length, openSevenDays: open.filter((r) => now - r.received >= 7 * DAY).length,
    acceptedFirstTimePct: outcome.length ? Math.round((100 * outcome.filter((r) => r.acceptedFirstTime === ACCEPTED.yes || r.acceptedFirstTime === ACCEPTED.early).length) / outcome.length) : 0,
    medianMinutesToPathway: median(times), withinTwoHoursPct: times.length ? Math.round((100 * times.filter((t) => t <= 120).length) / times.length) : 0,
    mainReasons: tally(recent.map((r) => r.primaryReason)), detailReasons: tally(recent.flatMap((r) => r.secondaryReasons)).slice(0, 8), hospitals: tally(recent.map((r) => r.hospital)).slice(0, 8), pathways: tally(decided.map(pathwayGroup)).sort((a, b) => a.name.localeCompare(b.name)),
    medianHoursWaitingForWard: ((m) => (m === null ? null : Math.round((m / 60) * 10) / 10))(median(recent.filter((r) => r.infoRequestedAt !== null && r.infoReceivedAt !== null).map((r) => minutesSince(r.infoRequestedAt ?? 0, r.infoReceivedAt ?? 0)))),
  };
}
