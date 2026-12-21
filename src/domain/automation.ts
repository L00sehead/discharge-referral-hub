import { NOT_DISCHARGED, ACCEPTED, REASONS, STATUS } from "./listChoices";
import { registerReferral } from "./register";
import type { Actor, EventKind, Referral, ReferralDocument } from "./types";
import { closeReferral, nhsNumberValid, overTwoHours, queueList } from "./workflow";

/**
 * Simulated quick-win workflows. Reading a document is stood in for by prepared answers (see data/incoming).
 * Every check after that is a real rule, run on the data, following the Power Automate build guide and the intake assistant v3.3.
 */
const DAY = 86_400_000;
export type RouteCode = "R1" | "R2" | "R3" | "R4" | "R5" | "R6" | "R7";
export const ROUTES: Record<RouteCode, { name: string; app: string; trigger: string; readBy: string; read: string }> = {
  R1: { name: "Nervecentre form", app: "Outlook", trigger: "New email in the shared mailbox, from Chesterfield Royal", readBy: "AI Builder", read: "Reads the PDF" },
  R2: { name: "Extramed", app: "SharePoint", trigger: "New PDF in the intake folder, saved by the Extramed watcher", readBy: "AI Builder", read: "Reads the PDF" },
  R3: { name: "Out-of-area form", app: "Outlook", trigger: "New email in the out-of-area folder", readBy: "AI Builder", read: "Reads the attached form" },
  R4: { name: "Phone call", app: "Microsoft Forms", trigger: "Phone referral form sent in by hub staff", readBy: "Power Automate", read: "Copies the form answers across, no AI needed," },
  R5: { name: "SystmOne referral", app: "Outlook", trigger: "SystmOne referral notification received", readBy: "Power Automate", read: "Reads the notification, no AI needed," },
  R6: { name: "NHS e-RS", app: "Microsoft Forms", trigger: "e-RS form sent in, with the letter attached", readBy: "Power Automate", read: "Copies the form answers across, no AI needed," },
  R7: { name: "Community First, DHU and primary care", app: "Microsoft Forms", trigger: "Professional referral form sent in", readBy: "Power Automate", read: "Copies the form answers across, no AI needed," },
};
export type NeedKey = "handling" | "medicines" | "capacity" | "swallow" | "behaviour" | "falls" | "wound";
const SUPPORTING = "Supporting document (DIAG, EST/ECB chart, MCA evidence)";
/** Which document the Referral Standard asks for, by what the person needs. */
export const NEEDS: Record<NeedKey, { need: string; document: string; reasons: string[]; ask: string }> = {
  handling: { need: "Hands-on help to move", document: "Manual handling plan", reasons: ["Mobility, transfers and moving and handling", SUPPORTING], ask: "Please send the manual handling plan: how many staff, the method and any equipment." },
  medicines: { need: "Help with medicines", document: "MAR chart", reasons: ["Medication", SUPPORTING], ask: "Please send the MAR chart, and say what the person can do for themselves." },
  capacity: { need: "Capacity in question", document: "Mental capacity assessment", reasons: ["Cognition, capacity and wishes", SUPPORTING], ask: "Please send the capacity assessment and its outcome." },
  swallow: { need: "Swallowing difficulty or a modified diet", document: "SALT report", reasons: ["Continence and nutrition", SUPPORTING], ask: "Please send the SALT report." },
  behaviour: { need: "Behaviour that needs supervision", document: "Behaviour chart", reasons: ["Risk, safeguarding and behaviour", SUPPORTING], ask: "Please send the behaviour or intervention chart." },
  falls: { need: "Falls risk", document: "Falls assessment", reasons: ["Supervision and falls risk (side room, sensor, call bell, night needs)", SUPPORTING], ask: "Please send the falls assessment." },
  wound: { need: "Wound care", document: "Wound care plan", reasons: [SUPPORTING], ask: "Please send the wound care plan." },
};
export interface ReadField { key: "name" | "dateOfBirth" | "nhsNumber" | "hospital" | "ward" | "homeArea" | "ready" | "referrer" | "other"; label: string; value: string; confidence: number }
export interface Incoming {
  key: string; route: RouteCode; label: string; shows: string; from: string; subject: string; file: string; minutesAgo: number;
  fields: ReadField[]; needs: NeedKey[]; attached: NeedKey[]; pending: { item: string; reason: string }[]; missing: { reason: string; ask: string }[];
  document: ReferralDocument;
  /** What the referrer or the original document says, when a field needs a person to check it. */
  answer?: string;
}
export interface RunStep { app: string; text: string; kind: "auto" | "staff" | "manual"; problem?: boolean }
export interface Gap { category: string; reasons: string[]; ask: string }
export type IntakeOutcome = "Ready for pre-triage" | "More information needed" | "Needs a staff check" | "Duplicate" | "Exception";
export interface IntakeResult {
  reference: string; outcome: IntakeOutcome; steps: RunStep[]; gaps: Gap[]; review: { key: ReadField["key"]; label: string; value: string; why: string } | null;
  duplicateOf: Referral | null; letter: string | null; card: string | null;
}
export const LOWEST_CONFIDENCE = 0.85, DUPLICATE_DAYS = 14;
const two = (n: number) => String(n).padStart(2, "0");
const stamp = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}`; };
const clock = (ms: number) => { const d = new Date(ms); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
export const fieldValue = (i: Incoming, key: ReadField["key"]) => i.fields.find((f) => f.key === key)?.value.trim() ?? "";
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => `${(w[0] ?? "").toUpperCase()}.`).join("");

/** Same NHS number on an open referral, or on one received in the last 14 days that wasn't declined. */
export function findDuplicate(all: Referral[], nhs: string, now: number): Referral | null {
  const n = nhs.replace(/\s/g, ""); if (!nhsNumberValid(n)) return null;
  return all.find((r) => r.nhsNumber === n && r.acceptedFirstTime !== ACCEPTED.declined && (r.status !== STATUS.closed || now - r.received <= DUPLICATE_DAYS * DAY)) ?? null;
}
export function findGaps(i: Incoming): Gap[] {
  const gaps: Gap[] = i.pending.map((p) => ({ category: "C. Assessment or review outstanding", reasons: [p.reason], ask: `${p.item} is marked as outstanding. Please send the outcome, or say when it is due.` }));
  for (const m of i.missing) gaps.push({ category: "A. Information missing", reasons: [m.reason], ask: m.ask });
  for (const n of i.needs) if (!i.attached.includes(n)) gaps.push({ category: "A. Information missing", reasons: NEEDS[n].reasons, ask: NEEDS[n].ask });
  return gaps;
}
/** The List holds one main reason. Categories run F, D, C, B, A, and the first one found becomes the main reason. */
export function mainReason(gaps: Gap[]): { primary: string | null; secondary: string[] } {
  const primary = [...new Set(gaps.map((g) => g.category))].sort().reverse()[0] ?? null;
  return { primary, secondary: primary ? [...new Set(gaps.filter((g) => g.category === primary).flatMap((g) => g.reasons))].filter((s) => REASONS[primary]?.includes(s)) : [] };
}
/** `startedByHand` is the first quick win, where a member of staff starts the check. Otherwise the arrival starts it. */
export function runIntake(i: Incoming, all: Referral[], now: number, startedByHand = false): IntakeResult {
  const route = ROUTES[i.route], steps: RunStep[] = [];
  const auto = (app: string, text: string, problem = false) => { steps.push(problem ? { app, text, kind: "auto", problem } : { app, text, kind: "auto" }); };
  const reference = `CTH-${stamp(now)}-${String((all.length % 9000) + 1).padStart(4, "0")}`;
  const base = { reference, steps, gaps: [] as Gap[], review: null, duplicateOf: null, letter: null, card: null };
  if (startedByHand) steps.push({ app: "Staff", text: "Save the referral PDF and start the check", kind: "manual" }); else auto(route.app, route.trigger);
  if (i.route !== "R2" || startedByHand) auto("SharePoint", "Saves the original, so nothing is lost");
  const found = i.fields.filter((f) => f.value.trim());
  auto(route.readBy, `${i.file === "No attachment" ? "Reads the email" : route.read} and finds ${plural(found.length, "field")}`);

  const name = fieldValue(i, "name"), nhs = fieldValue(i, "nhsNumber").replace(/\s/g, "");
  if (!name || !fieldValue(i, "dateOfBirth") || !fieldValue(i, "hospital") || !nhs) {
    auto("Power Automate", "Too little to make a record: no date of birth, hospital or NHS number", true);
    auto("Microsoft Lists", "Adds it to the exceptions list, with the original attached", true);
    auto("Teams", "Asks the admin team to look at it");
    return { ...base, outcome: "Exception" };
  }
  const valid = nhsNumberValid(nhs);
  auto("Power Automate", valid ? "Checks the NHS number: valid" : "Checks the NHS number: it fails the check digit", !valid);
  const duplicate = findDuplicate(all, nhs, now);
  if (duplicate) {
    auto("Microsoft Lists", `Looks for the same person: ${duplicate.name} already has a referral`, true);
    auto("Microsoft Lists", "Files this one with the existing referral. No second record is made");
    auto("Teams", "Tells the team there is something new to read");
    return { ...base, outcome: "Duplicate", duplicateOf: duplicate };
  }
  auto("Microsoft Lists", valid ? "Looks for the same person: no match" : "Can't look for the same person without a valid number", !valid);
  const lowest = [...i.fields].sort((a, b) => a.confidence - b.confidence)[0];
  const unsure = lowest && lowest.confidence < LOWEST_CONFIDENCE ? lowest : null;
  if (unsure) auto("Power Automate", `Not sure it read "${unsure.label}" correctly, so it asks for a check`, true);
  const gaps = findGaps(i);
  auto("Power Automate", gaps.length ? `Checks it against the Referral Standard: ${plural(gaps.length, "gap")} found` : `Checks it against the Referral Standard: ${i.needs.length > 1 ? `all ${i.needs.length} supporting documents are there` : i.needs.length ? "the supporting document it needs is there" : "nothing missing"}`, gaps.length > 0);
  auto("Microsoft Lists", "Creates a draft entry, marked for a staff check");
  const card = `New referral, ${route.name}. ${reference}. ${initials(name)} ${fieldValue(i, "hospital")}${fieldValue(i, "ward") && unsure?.key !== "ward" ? `, ${fieldValue(i, "ward")}` : ""}.`;
  auto("Teams", "Tells the pre-triage channel, using initials only");
  if (unsure || !valid) {
    const f = !valid ? i.fields.find((x) => x.key === "nhsNumber") : unsure;
    steps.push({ app: "Staff", text: "Check the flagged field against the original", kind: "staff" });
    return { ...base, outcome: "Needs a staff check", gaps, card, review: f ? { key: f.key, label: f.label, value: f.value, why: !valid ? "The last digit doesn't match the rest of the number, so at least one digit is wrong." : `The document is a poor scan. Confidence ${Math.round(f.confidence * 100)}%, and anything under ${LOWEST_CONFIDENCE * 100}% is checked by a person.` } : null };
  }
  if (gaps.length) {
    auto("Word", "Drafts a return letter listing each gap");
    steps.push({ app: "Staff", text: "Read the letter, change it if needed, and approve it", kind: "staff" });
    return { ...base, outcome: "More information needed", gaps, card, letter: returnLetter(i, reference, gaps) };
  }
  auto("Word", "Drafts the pre-triage summary");
  steps.push({ app: "Staff", text: "Check the draft against the original and accept it", kind: "staff" });
  return { ...base, outcome: "Ready for pre-triage", card };
}
export function returnLetter(i: Incoming, reference: string, gaps: Gap[]): string {
  return [`Referral ${reference}, ${initials(fieldValue(i, "name"))} ${[fieldValue(i, "hospital"), fieldValue(i, "ward")].filter(Boolean).join(", ")}`, "", `Dear ${i.document.referrer},`, "",
    "Thank you for your referral to the Care Transfer Hub. Triage can't start until we have the information below, so the referral is paused.", "",
    ...gaps.map((g, n) => `${n + 1}. ${g.ask} (${g.category.slice(3)}: ${(g.reasons[0] ?? "").replace(/ \(.*\)$/, "")})`), "",
    "Please add this to the referral, or reply with it and quote the reference above.", "", "Draft for a member of hub staff to check before it is sent."].join("\n");
}
const line = (at: number, by: string, role: Actor["role"] | "Referrer" | "Automation", kind: EventKind, text: string) => ({ at, by, role, kind, text });
/** Turns an accepted draft into a referral in the queue. `corrected` is what the person typed for the flagged field. */
export function acceptIntake(i: Incoming, result: IntakeResult, id: number, actor: Actor, now: number, corrected?: string): Referral {
  const fixed = corrected?.trim() ?? "", f = result.review;
  if (result.outcome === "Duplicate" || result.outcome === "Exception") throw new Error("There is no draft to accept.");
  if (f && !fixed) throw new Error(`Type the correct ${f.label.replace(/^(?!NHS)./, (c) => c.toLowerCase())}.`);
  if (f?.key === "nhsNumber" && !nhsNumberValid(fixed)) throw new Error("That isn't a valid NHS number. Check it against the referral.");
  const v = (key: ReadField["key"]) => (f?.key === key ? fixed : fieldValue(i, key));
  const received = now - i.minutesAgo * 60_000, route = ROUTES[i.route];
  const made = registerReferral({ name: v("name"), nhsNumber: v("nhsNumber"), mosaicPin: "", homeArea: v("homeArea") || null, hospital: v("hospital"), ward: v("ward"), currentWard: "", received, nctrDate: null, plannedDischarge: null, comment: "", separate: false }, id, actor, now);
  const { primary, secondary } = mainReason(result.gaps), asked = result.gaps.map((g) => g.ask).join(" ");
  const timeline = [line(received, i.document.referrer, "Referrer", "received", `Referral received by ${route.name}.`),
    line(now, "Intake flow", "Automation", "note", `Read and checked automatically. ${result.gaps.length ? `${plural(result.gaps.length, "gap")} found.` : f ? `${f.label} flagged for a check.` : "No gaps found."}`),
    line(now, actor.name, actor.role, "note", f ? `${f.label} corrected from ${f.value} to ${fixed}. Added to the queue.` : "Checked against the original and added to the queue.")];
  const next: Referral = { ...made, document: i.document, timeline };
  if (!result.gaps.length) return next;
  return { ...next, acceptedFirstTime: ACCEPTED.no, primaryReason: primary, secondaryReasons: secondary, askedFor: asked, infoRequestedAt: now, preTriageBy: actor.name, timeline: [...timeline, line(now, actor.name, actor.role, "info", `Return letter approved and sent. Paused, information requested: ${asked}`)] };
}
/** The flow files a further referral with the open one. Nobody has to pick it up. */
export const fileDuplicate = (r: Referral, routeName: string, now: number): Referral => ({ ...r, timeline: [...r.timeline, line(now, "Intake flow", "Automation", "note", `Further referral received by ${routeName}. Filed here, so there is still one record.`)] });

/** Extramed watcher: reads the board and picks out red icons it hasn't seen before. It never changes anything on the board. */
export interface BoardRow { key: string; ward: string; patient: string; hospitalNumber: string; colour: "Red" | "Amber" | "Green"; icons: string[]; logged: boolean; incoming?: string }
export interface RowResult { key: string; result: "Skipped" | "New"; text: string }
export const readRow = (row: BoardRow, alreadyIn: boolean): RowResult => row.colour !== "Red" ? { key: row.key, result: "Skipped", text: `${row.colour}, so nothing to do` } : row.logged || alreadyIn ? { key: row.key, result: "Skipped", text: "Red, but already in the watch log" } : { key: row.key, result: "New", text: "Red and new" };
export const watcherSteps = (row: BoardRow, now: number): RunStep[] => [
  { app: "Extramed", kind: "auto", text: `Opens the referral from the "${row.icons[0] ?? "referral"}" icon. Read only` },
  { app: "SharePoint", kind: "auto", text: `Saves the PDF as ${row.hospitalNumber}_${stamp(now)}${clock(now).replace(":", "")}.pdf` },
  { app: "Microsoft Lists", kind: "auto", text: "Notes it in the watch log, so it can't be picked up twice" },
  { app: "Power Automate", kind: "auto", text: "Hands the PDF to the intake flow" },
];

export interface Sitrep { title: string; sections: { title: string; rows: { label: string; value: number }[] }[]; text: string }
/** The daily position, counted from the same records staff use. */
export function sitrep(all: Referral[], now: number): Sitrep {
  const d = new Date(now); d.setHours(0, 0, 0, 0); const today = d.getTime(), y = new Date(today); y.setDate(y.getDate() - 1); const from = y.getTime();
  const yesterday = (t: number | null) => t !== null && t >= from && t < today, open = all.filter((r) => r.status !== STATUS.closed), n = (f: (r: Referral) => boolean) => all.filter(f).length;
  const status = (...s: string[]) => open.filter((r) => s.includes(r.status)).length;
  const left = all.filter((r) => yesterday(r.actualDischarge) && r.destination !== NOT_DISCHARGED), via = (p: RegExp) => left.filter((r) => p.test(r.pathway ?? "")).length;
  const other = left.length - via(/^P0/) - via(/^P1/) - via(/^P2/) - via(/^P3/);
  const sections = [
    { title: "Yesterday", rows: [{ label: "Referrals received", value: n((r) => yesterday(r.received)) }, { label: "Pathways agreed", value: n((r) => yesterday(r.triagedAt)) }, { label: "People discharged", value: left.length }] },
    { title: "Discharged yesterday, by pathway", rows: [{ label: "Pathway 0", value: via(/^P0/) }, { label: "Pathway 1", value: via(/^P1/) }, { label: "Pathway 2", value: via(/^P2/) }, { label: "Pathway 3", value: via(/^P3/) }, { label: "Other", value: other }] },
    { title: "Waiting for a pathway now", rows: [{ label: "Pre-triage", value: queueList(all, "Pre-triage").length }, { label: "Waiting for the ward", value: queueList(all, "Awaiting information").length }, { label: "Triage", value: queueList(all, "Triage").length }, { label: "Escalated", value: queueList(all, "Escalated").length }, { label: "Over 2 hours", value: open.filter((r) => overTwoHours(r, now)).length }] },
    { title: "Waiting for care now", rows: [{ label: "Pathway 1 care", value: status(STATUS.p1) }, { label: "Pathway 2a bed", value: status(STATUS.p2a) }, { label: "Pathway 2b bed", value: status(STATUS.p2b) }, { label: "Pathway 3 placement", value: status(STATUS.p3) }, { label: "Social work", value: status(STATUS.socialWorker, STATUS.ooaSocialWorker, STATUS.caseWithAsc) }] },
    { title: "Caseload", rows: [{ label: "Open referrals", value: open.length }, { label: "Open 7 days or more", value: open.filter((r) => now - r.received >= 7 * DAY).length }] },
  ];
  const title = `Care Transfer Hub sitrep, ${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()} at ${clock(now)}`;
  return { title, sections, text: [title, "Made-up figures from the demo.", ...sections.flatMap((s) => ["", s.title, ...s.rows.map((r) => `${r.label}: ${r.value}`)])].join("\n") };
}

/** Summary delivery to GPs: people whose discharge is confirmed and nobody is working on. */
export const gpCandidates = (all: Referral[]) => all.filter((r) => r.status === STATUS.confirmed && r.pickedUp === null && r.pathway !== null).sort((a, b) => a.received - b.received);
const DESTINATION: [RegExp, string][] = [[/^P1 - Therapy/, "P1 - Home with therapy only"], [/^P1: PVI/, "P1 - Home with PVI"], [/^P1/, "P1 - Home with STS"], [/^P2a: PVI|^P2b: PVI/, "P2 - PVI"], [/^P2a/, "P2a - Staveley"], [/^P2/, "P2b - Butterley"], [/^P3: Long Term Nursing/, "P3 - Nursing placement"], [/^P3/, "P3 - Residential placement"], [/^Fast/, "Fast Track"]];
export const gpDestination = (r: Referral) => DESTINATION.find(([p]) => p.test(r.pathway ?? ""))?.[1] ?? "P0 - Home";
export function gpSummary(r: Referral): { practice: string; channel: "SystmOne" | "NHSmail"; lines: { label: string; value: string }[] } {
  const d = r.document;
  return { practice: `Demo Surgery, ${r.homeArea ?? "Derbyshire"}`, channel: r.id % 2 ? "NHSmail" : "SystmOne",
    lines: [{ label: "Pathway", value: r.pathway ?? "" }, { label: "Going to", value: gpDestination(r) }, { label: "Why", value: r.rationale }, { label: "Agreed by", value: [r.triagedBy, r.secondPractitioner].filter(Boolean).join(" and ") }, { label: "In hospital for", value: d.admissionReason }, { label: "Before admission", value: d.baseline }, { label: "Now", value: d.now }, { label: "Support at home", value: d.support }, { label: "Risks", value: d.risks.join(", ") }].filter((x) => x.value) };
}
export function sendGpSummary(r: Referral, actor: Actor, now: number): Referral {
  if (r.status !== STATUS.confirmed) throw new Error("The discharge has to be confirmed first.");
  if (r.pickedUp && r.pickedUp.name !== actor.name) throw new Error(`${r.pickedUp.name} is working on this referral.`);
  const s = gpSummary(r), sent: Referral = { ...r, pickedUp: { ...actor, at: now }, timeline: [...r.timeline, line(now, "GP summary flow", "Automation", "closure", `Transfer summary sent to ${s.practice} by ${s.channel} at ${clock(now)}.`)] };
  return closeReferral(sent, actor, now, { destination: gpDestination(r), actualDischarge: now, update: "Discharge confirmed and the GP summary sent." });
}
export const gpSteps = (r: Referral): RunStep[] => { const s = gpSummary(r); return [
  { app: "Staff", kind: "staff", text: "Confirm the person has left hospital" }, { app: "Power Automate", kind: "auto", text: "Builds the transfer summary from the hub's record" },
  { app: s.channel, kind: "auto", text: `Sends it to ${s.practice}` }, { app: "Microsoft Lists", kind: "auto", text: "Records the time it was sent and closes the referral" }]; };
export const sitrepSteps: RunStep[] = [{ app: "Microsoft Lists", kind: "auto", text: "Reads every open and recently closed referral" }, { app: "Dashboard", kind: "auto", text: "Counts the daily position" }, { app: "Outlook", kind: "auto", text: "Lays it out, ready for the system flow call" }];
