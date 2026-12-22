import { HOME_AREAS, HOSPITALS, INITIAL_DECISIONS, STATUS } from "@/domain/listChoices";
import type { EventKind, Referral, Role, TimelineEvent } from "@/domain/types";
import { nhsNumberValid } from "@/domain/workflow";
import { generateReferrals, HERO_ID } from "./generate";
import { HUB_ROWS, type HubRow, type When } from "./hubList.rows";

/** Turns the hub's List extract into the referrals the app works with. Dates move with the clock, so the extract always looks as if it was taken just now. */
const MIN = 60_000, DAY = 24 * 60 * MIN;
/** Someone with an actual discharge date has left hospital, so the app counts them as closed even where the List's status was not changed. */
export const DISCHARGED_COUNTS_AS_CLOSED = true;
export const FIRST_LIST_ID = 2001;

const TIDY: Record<string, string> = { "STS - Shorth Term Service": "STS - Short Term Service" };
/** Spelling and capitals are matched to the app's pick lists; anything not in a pick list is kept as the List has it. */
const tidy = (value: string | undefined, choices: readonly string[]): string | null => {
  if (!value) return null;
  const key = value.replace("new of increased", "new or increased").toLowerCase();
  return choices.find((c) => c.toLowerCase() === key) ?? TIDY[value] ?? value;
};

export function hubListReferrals(now: number, stories: Referral[]): Referral[] {
  const start = new Date(now); start.setHours(0, 0, 0, 0); const today = start.getTime();
  const at = (w: When | undefined): number | null => (w === undefined ? null : typeof w === "number" ? now + w * MIN : today + (w[0] ?? 0) * DAY);
  const withPathway = stories.filter((s) => s.pathway !== null);
  /** The List holds no referral document, so each person borrows one of the demo's made-up stories for the same pathway. */
  const storyFor = (row: HubRow, i: number): Referral => {
    const exact = withPathway.filter((s) => s.pathway === row.pathway), group = withPathway.filter((s) => row.pathway !== undefined && s.pathway?.slice(0, 2) === row.pathway.slice(0, 2));
    const pool = exact.length ? exact : group.length ? group : stories;
    return pool[i % pool.length] as Referral;
  };
  return HUB_ROWS.map((row, i): Referral => {
    const story = storyFor(row, i), received = at(row.received) ?? now;
    const hospital = tidy(row.hospital, HOSPITALS) ?? "Other", ward = row.ward ?? null;
    const infoRequestedAt = at(row.infoRequested), infoReceivedAt = at(row.infoReceived), triagedAt = at(row.triaged), retriagedAt = at(row.retriaged);
    const sentToBrokerageAt = at(row.brokerage), provisionConfirmedAt = at(row.provision), actualDischarge = at(row.discharged);
    const closed = row.status === STATUS.closed || (DISCHARGED_COUNTS_AS_CLOSED && actualDischarge !== null);
    const p2 = /^P2/.test(row.pathway ?? ""), sourcing: Role = p2 ? "P2 sourcing" : "ASC sourcing";
    const timeline: TimelineEvent[] = [{ at: received, by: story.document.referrer, role: "Referrer", kind: "received", text: `Referral received from ${hospital}${ward ? `, ${ward}` : ""}.` }];
    const log = (when: number | null, by: string | undefined, role: Role, kind: EventKind, text: string) => { if (when !== null && when <= now) timeline.push({ at: when, by: by ?? "Not recorded", role, kind, text }); };
    log(infoRequestedAt, row.preTriageBy, "Care coordinator", "info", row.asked ? `Paused, information requested: ${row.asked}` : "Paused, information requested from the ward.");
    log(infoReceivedAt, row.preTriageBy, "Care coordinator", "info", "Information received.");
    log(triagedAt, row.triagedBy, "Band 6 practitioner", "triage", row.pathway || row.decision ? `Triaged as ${row.pathway ?? tidy(row.decision, INITIAL_DECISIONS)}.` : "Triaged.");
    log(retriagedAt, row.triagedBy, "Band 6 practitioner", "triage", "Re-triaged.");
    log(sentToBrokerageAt, row.worker, sourcing, "sourcing", "Sent to brokerage.");
    log(provisionConfirmedAt, row.worker, sourcing, "sourcing", "Provision confirmed.");
    const last = Math.max(...timeline.map((e) => e.at));
    const closedAt = closed ? (at(row.closed) ?? actualDischarge ?? last) : null;
    if (row.comment) log(Math.min(now, Math.max(last, closedAt ?? 0)), row.worker, sourcing, "note", row.comment);
    if (closed) log(Math.min(now, closedAt ?? last), undefined, "Admin", "closure", row.destination ? `Referral closed: ${row.destination}.` : "Referral closed.");
    return {
      id: FIRST_LIST_ID + i, name: row.name, nhsNumber: row.nhs ?? null, mosaicPin: null, homeArea: tidy(row.homeArea, HOME_AREAS), hospital, ward, currentWard: row.currentWard ?? null,
      received, nctrDate: at(row.nctr), plannedDischarge: at(row.planned),
      status: closed ? STATUS.closed : row.status, pathway: row.pathway ?? null, initialDecision: tidy(row.decision, INITIAL_DECISIONS),
      acceptedFirstTime: row.accepted ?? null, primaryReason: row.primary ?? null, secondaryReasons: (row.secondary ?? "").split(";#").filter(Boolean), askedFor: row.asked ?? "",
      infoRequestedAt, infoReceivedAt, preTriage: null, preTriageBy: row.preTriageBy ?? null,
      triagedAt, retriagedAt, triagedBy: row.triagedBy ?? null, secondPractitioner: null, rationale: "", escalated: false, escalationReason: "",
      allocatedWorker: row.worker ?? null, sentToBrokerageAt, brokerageRoute: tidy(row.route, []), provisionConfirmedAt,
      unitDecision: null, unitMainReason: null, unitSecondaryReason: null, actualDischarge, destination: row.destination ?? null, closedAt, pickedUp: null,
      document: { ...story.document, admitted: received - (story.received - story.document.admitted) },
      timeline: timeline.sort((a, b) => a.at - b.at),
    };
  });
}

/** Everyone the demo starts with: the List extract, the person the walkthrough follows, and one made-up person with a valid NHS number for the duplicate check to find (the extract's placeholder numbers don't pass the NHS check). */
export function seedReferrals(now: number): Referral[] {
  const made = generateReferrals(now);
  const hero = made.find((r) => r.id === HERO_ID);
  const twin = made.find((r) => r.status === STATUS.p2b && r.pickedUp === null && r.nhsNumber !== null && nhsNumberValid(r.nhsNumber) && now - r.received < 7 * DAY);
  return [...(hero ? [hero] : []), ...(twin ? [twin] : []), ...hubListReferrals(now, made)];
}
