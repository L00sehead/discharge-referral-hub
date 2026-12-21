import { ACCEPTED, NOT_DISCHARGED, OUTCOME, REASONS, STATUS } from "./listChoices";
import type { Actor, EventKind, PreTriageAid, Queue, Referral, Role } from "./types";

/** The same rules as the Power Apps version. Every function is pure: it returns a new referral or throws a plain-English error. */
export const TWO_HOURS = 120;
const STATUS_QUEUE: Record<string, Queue> = {
  [STATUS.preTriage]: "Pre-triage", [STATUS.triage]: "Triage",
  [STATUS.p1]: "ASC sourcing", [STATUS.p3]: "ASC sourcing", [STATUS.socialWorker]: "ASC sourcing", [STATUS.ooaSocialWorker]: "ASC sourcing", [STATUS.caseWithAsc]: "ASC sourcing", [STATUS.chcFunding]: "ASC sourcing",
  [STATUS.p2a]: "P2 sourcing", [STATUS.p2b]: "P2 sourcing",
};
export const QUEUE_INFO: Record<Queue, { roles: Role[]; blurb: string }> = {
  "Pre-triage": { roles: ["Care coordinator"], blurb: "New referrals waiting for a care coordinator" },
  "Awaiting information": { roles: ["Care coordinator", "Band 6 practitioner", "Shift lead", "Admin"], blurb: "Paused until the ward sends what we asked for" },
  Triage: { roles: ["Band 6 practitioner", "ASC representative"], blurb: "Ready for joint triage by the next available practitioners" },
  Escalated: { roles: ["Shift lead"], blurb: "No pathway agreed, so a shift lead decision is needed" },
  "ASC sourcing": { roles: ["ASC sourcing", "Shift lead"], blurb: "Pathway 1, Pathway 3 and social work" },
  "P2 sourcing": { roles: ["P2 sourcing", "Shift lead"], blurb: "Pathway 2a and 2b beds" },
  "Discharge planning": { roles: ["Admin", "Care coordinator", "Band 6 practitioner", "Shift lead"], blurb: "Provision found, delays and discharge dates" },
};
export const HOME_QUEUE: Record<Role, Queue> = {
  Admin: "Discharge planning", "Care coordinator": "Pre-triage", "Band 6 practitioner": "Triage", "ASC representative": "Triage", "Shift lead": "Escalated", "ASC sourcing": "ASC sourcing", "P2 sourcing": "P2 sourcing",
};
/** Queue is worked out from the status, so there is only one place to update. Null means closed. */
export function queueOf(r: Referral): Queue | null {
  if (r.status === STATUS.closed) return null;
  const queue = STATUS_QUEUE[r.status] ?? "Discharge planning";
  if (queue === "Pre-triage" || queue === "Triage") {
    if (r.escalated) return "Escalated";
    if (r.infoRequestedAt !== null && (r.infoReceivedAt === null || r.infoReceivedAt < r.infoRequestedAt)) return "Awaiting information";
  }
  return queue;
}
export const minutesSince = (then: number, now: number) => Math.max(0, Math.floor((now - then) / 60000));
export const beforePathway = (r: Referral) => { const q = queueOf(r); return q === "Pre-triage" || q === "Awaiting information" || q === "Triage" || q === "Escalated"; };
export const overTwoHours = (r: Referral, now: number) => beforePathway(r) && minutesSince(r.received, now) > TWO_HOURS;
export const needsAttention = (r: Referral, now: number) => overTwoHours(r, now) || (r.status !== STATUS.closed && r.pickedUp !== null && minutesSince(r.pickedUp.at, now) > 60);
export function waitText(then: number, now: number): string {
  const m = minutesSince(then, now);
  if (m < 60) return `${m} min`;
  if (m < 1440) return `${Math.floor(m / 60)} h ${m % 60} min`;
  const d = Math.floor(m / 1440);
  return d === 1 ? "1 day" : `${d} days`;
}
export const isMine = (r: Referral, actor: Actor) => r.pickedUp !== null && r.pickedUp.name === actor.name;
export const canPickUp = (r: Referral, role: Role) => { const q = queueOf(r); return q !== null && r.pickedUp === null && QUEUE_INFO[q].roles.includes(role); };

export function nhsNumberValid(input: string): boolean {
  const d = input.replace(/\s/g, "");
  if (!/^\d{10}$/.test(d)) return false;
  const sum = d.slice(0, 9).split("").reduce((n, c, i) => n + Number(c) * (10 - i), 0);
  const check = 11 - (sum % 11);
  return check !== 10 && (check === 11 ? 0 : check) === Number(d[9]);
}
export const formatNhs = (n: string | null) => (n ? `${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}` : "No NHS number");

const event = (r: Referral, actor: Actor, at: number, kind: EventKind, text: string): Referral => ({ ...r, timeline: [...r.timeline, { at, by: actor.name, role: actor.role, kind, text }] });
const need = (ok: unknown, message: string) => { if (!ok) throw new Error(message); };
const mine = (r: Referral, actor: Actor) => need(isMine(r, actor), "Pick this referral up first.");

export function pickUp(r: Referral, actor: Actor, now: number): Referral {
  if (isMine(r, actor)) return r;
  need(r.pickedUp === null, `${r.pickedUp?.name ?? "Someone"} has already picked this up.`);
  need(canPickUp(r, actor.role), `A ${actor.role.toLowerCase()} can't pick up from this queue.`);
  return { ...r, pickedUp: { ...actor, at: now } };
}
export function putBack(r: Referral, actor: Actor, now: number): Referral {
  need(isMine(r, actor) || actor.role === "Shift lead", "Only the person holding it, or the shift lead, can put it back.");
  const next = { ...r, pickedUp: null };
  return isMine(r, actor) ? next : event(next, actor, now, "note", `Put back in the queue. It was with ${r.pickedUp?.name ?? "someone"}.`);
}
export interface PreTriageInput { aid: PreTriageAid; primaryReason?: string | null; secondaryReasons?: string[]; askedFor?: string }
export function completePreTriage(r: Referral, actor: Actor, now: number, input: PreTriageInput): Referral {
  mine(r, actor);
  need(input.aid.outcome, "Choose a referral outcome.");
  const base = { ...r, preTriage: input.aid, preTriageBy: actor.name, pickedUp: null };
  if (input.aid.outcome === OUTCOME.notReady) {
    const primary = input.primaryReason ?? "", asked = (input.askedFor ?? "").trim(), secondary = input.secondaryReasons ?? [];
    need(REASONS[primary], "Choose the main reason it isn't ready.");
    need(asked, "Say what you need from the ward.");
    need(secondary.every((s) => REASONS[primary]?.includes(s)), "The secondary reasons must match the main reason.");
    return event({ ...base, acceptedFirstTime: ACCEPTED.no, primaryReason: primary, secondaryReasons: secondary, askedFor: asked, infoRequestedAt: now, infoReceivedAt: null }, actor, now, "info", `Paused, information requested: ${asked}`);
  }
  return event({ ...base, status: STATUS.triage }, actor, now, "pretriage", `Pre-triage complete. ${input.aid.outcome}.`);
}
export function informationReceived(r: Referral, actor: Actor, now: number, note: string): Referral {
  mine(r, actor); need(queueOf(r) === "Awaiting information", "This referral isn't waiting for information."); need(note.trim(), "Say what the ward told you.");
  return event({ ...r, infoReceivedAt: now, pickedUp: null }, actor, now, "info", `Information received: ${note.trim()}`);
}
export function logChase(r: Referral, actor: Actor, now: number, note: string): Referral {
  mine(r, actor); need(note.trim(), "Say what you did.");
  return event({ ...r, pickedUp: null }, actor, now, "info", `Chased: ${note.trim()}`);
}
export function decline(r: Referral, actor: Actor, now: number, note: string): Referral {
  mine(r, actor); need(note.trim(), "Record why it is being declined.");
  return event({ ...r, acceptedFirstTime: ACCEPTED.declined, status: STATUS.closed, closedAt: now, destination: NOT_DISCHARGED, pickedUp: null }, actor, now, "closure", `Declined, information not received. ${note.trim()}`);
}
const NEXT_STATUS: [RegExp, string][] = [[/^P1 - Therapy Only/, STATUS.therapyOnly], [/^P1/, STATUS.p1], [/^P2a/, STATUS.p2a], [/^P2/, STATUS.p2b], [/^P3: Awaiting CHC|^Fast Track/, STATUS.chcFunding], [/^P3/, STATUS.p3], [/^Early/, STATUS.early], [/^P0/, STATUS.planned]];
/** Decisions that have no matching triaged pathway on the List. */
export const pathwayOptional = (decision: string | null) => !!decision && (/^Social Work/.test(decision) || decision === "P0 - No Service" || decision.startsWith("P0 - Voluntary") || decision === "No Recommendation");
export function suggestStatus(pathway: string | null, decision: string | null): string {
  if (pathway) return NEXT_STATUS.find(([p]) => p.test(pathway))?.[1] ?? "";
  if (decision && /^Social Work/.test(decision)) return STATUS.socialWorker;
  return decision?.startsWith("P0") ? STATUS.planned : "";
}
export interface TriageInput { initialDecision: string; pathway: string | null; nextStatus: string; secondPractitioner: string; rationale: string }
export function agreePathway(r: Referral, actor: Actor, now: number, input: TriageInput): Referral {
  mine(r, actor);
  const again = r.triagedAt !== null;
  const decision = again ? r.initialDecision ?? input.initialDecision : input.initialDecision;
  need(decision, "Choose the initial triage decision.");
  need(input.pathway || (!again && pathwayOptional(decision)), "Choose the triaged pathway.");
  need(input.nextStatus, "Choose the next status.");
  need(input.secondPractitioner.trim(), "Triage needs a second practitioner.");
  need(input.rationale.trim(), "Record the rationale for the decision.");
  const accepted = r.acceptedFirstTime ?? (!input.pathway && /^Social Work/.test(decision) ? null : input.pathway === "Early Discharge Planning" ? ACCEPTED.early : ACCEPTED.yes);
  return event({ ...r, initialDecision: decision, pathway: input.pathway, status: input.nextStatus, triagedAt: r.triagedAt ?? now, retriagedAt: again ? now : null, triagedBy: actor.name, secondPractitioner: input.secondPractitioner.trim(), rationale: input.rationale.trim(), acceptedFirstTime: accepted, escalated: false, escalationReason: "", pickedUp: null },
    actor, now, "triage", `${again ? "Re-triaged" : "Triaged"} as ${input.pathway ?? decision}, with ${input.secondPractitioner.trim()}. ${input.rationale.trim()}`);
}
export function returnToPreTriage(r: Referral, actor: Actor, now: number, why: string): Referral {
  mine(r, actor); need(why.trim(), "Say why it is going back.");
  return event({ ...r, status: STATUS.preTriage, escalated: false, escalationReason: "", pickedUp: null }, actor, now, "triage", `Returned to pre-triage: ${why.trim()}`);
}
export function escalate(r: Referral, actor: Actor, now: number, why: string): Referral {
  mine(r, actor); need(why.trim(), "Say why a pathway can't be agreed.");
  return event({ ...r, escalated: true, escalationReason: why.trim(), pickedUp: null }, actor, now, "escalation", `Escalated to the shift lead: ${why.trim()}`);
}
export function returnToTriage(r: Referral, actor: Actor, now: number, why: string): Referral {
  mine(r, actor); need(why.trim(), "Give the team some guidance.");
  return event({ ...r, status: STATUS.triage, escalated: false, escalationReason: "", pickedUp: null }, actor, now, "escalation", `Returned to triage: ${why.trim()}`);
}
export interface ProgressInput {
  status: string; update: string; allocatedWorker?: string | null; currentWard?: string | null; sentToBrokerageAt?: number | null; brokerageRoute?: string | null; provisionConfirmedAt?: number | null;
  unitDecision?: string | null; unitMainReason?: string | null; unitSecondaryReason?: string | null; plannedDischarge?: number | null;
}
export function saveProgress(r: Referral, actor: Actor, now: number, input: ProgressInput): Referral {
  mine(r, actor); need(input.status && input.status !== STATUS.closed, "Choose a status."); need(input.update.trim(), "Add an update.");
  const { update, ...fields } = input;
  const changed = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined)) as Partial<Referral>;
  const next: Referral = { ...r, ...changed, pickedUp: null };
  if (next.unitDecision !== "REJECTED") { next.unitMainReason = null; next.unitSecondaryReason = null; }
  return event(next, actor, now, "sourcing", `${input.status}. ${update.trim()}`);
}
export function sendForRetriage(r: Referral, actor: Actor, now: number, why: string): Referral {
  mine(r, actor); need(why.trim(), "Say why it needs another triage.");
  return event({ ...r, status: STATUS.triage, pickedUp: null }, actor, now, "sourcing", `Sent back for re-triage: ${why.trim()}`);
}
export function closeReferral(r: Referral, actor: Actor, now: number, input: { destination: string; actualDischarge: number | null; update: string }): Referral {
  mine(r, actor); need(input.destination, "Choose a destination."); need(input.update.trim(), "Add an update.");
  if (input.destination !== NOT_DISCHARGED) { need(input.actualDischarge !== null, "Enter the discharge date."); need((input.actualDischarge ?? 0) <= now, "The discharge date can't be in the future."); }
  return event({ ...r, status: STATUS.closed, closedAt: now, destination: input.destination, actualDischarge: input.actualDischarge, pickedUp: null }, actor, now, "closure", `Referral closed: ${input.destination}. ${input.update.trim()}`);
}
export const findOpenByNhs = (all: Referral[], nhs: string) => { const d = nhs.replace(/\s/g, ""); return all.find((r) => r.status !== STATUS.closed && r.nhsNumber === d); };
export const queueList = (all: Referral[], queue: Queue) => all.filter((r) => queueOf(r) === queue).sort((a, b) => a.received - b.received);
export const nextToPickUp = (all: Referral[], queue: Queue, role: Role) => queueList(all, queue).find((r) => canPickUp(r, role));
