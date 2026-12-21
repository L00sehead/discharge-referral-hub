import { ACCEPTED, NOT_DISCHARGED, OUTCOME, PRIMARY_REASONS, REASONS, STATUS } from "@/domain/listChoices";
import { nhsNumberValid } from "@/domain/workflow";
import type { EventKind, PreTriageAid, Referral, Role, TimelineEvent } from "@/domain/types";
import { FEMALE, MALE, REFERRERS, STAFF, SURNAMES } from "./people";
import { SCENARIOS, type Scenario } from "./scenarios";

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
export const HERO_ID = 1001;
export const HISTORY_DAYS = 28;

function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** 999 numbers are never issued to real people. Each one still passes the NHS check digit. */
function* nhsNumbers() { for (let base = 999200000; ; base += 7) for (let c = 0; c < 10; c++) { const n = `${base}${c}`; if (nhsNumberValid(n)) { yield n; break; } } }

const HOSPITAL_MIX: [string, number][] = [["Chesterfield Royal", 40], ["Royal Derby", 36], ["Queens Burton", 4], ["Stepping Hill", 4], ["Kings Mill", 4], ["Northern General", 3], ["Tameside", 2], ["Queens Medical Centre", 2], ["Macclesfield", 2], ["Bassetlaw Hospital", 2], ["Royal Hallamshire", 1]];
const CRH_WARDS = ["Ashover", "Eastwood", "Murphy", "Durrant", "Ridgeway", "Robinson", "Markham", "Manvers", "Hasland", "Elmton", "Basil", "Portland", "Devonshire", "Pearson", "EMU"];
const RDH_WARDS = ["205", "207", "304", "305", "312", "401", "402", "405", "406", "410"];
const AREAS: Record<string, string[]> = { "Chesterfield Royal": ["Chesterfield", "Chesterfield", "North East Derbyshire", "Bolsover", "Derbyshire Dales"], "Royal Derby": ["Derby City", "Derby City", "Amber Valley", "Erewash", "South Derbyshire"], "Queens Burton": ["South Derbyshire"], "Stepping Hill": ["High Peak"], Tameside: ["High Peak"], Macclesfield: ["High Peak"], "Kings Mill": ["Bolsover", "Amber Valley"], "Northern General": ["North East Derbyshire"], "Royal Hallamshire": ["North East Derbyshire"], "Bassetlaw Hospital": ["Bolsover"], "Queens Medical Centre": ["Erewash"] };

/** How the open caseload is spread. Totals are close to the shape of a real hub: about 200 people, a quarter with no pathway yet. */
const OPEN_PLAN: [string, number, string[]][] = [
  ["pre", 15, ["uti", "wrist", "chest", "longLie", "hipRehab", "delirium", "heart", "therapy", "nursing", "stroke"]],
  ["info", 11, ["uti", "hipRehab", "dementiaCare", "delirium", "chest", "nursing"]],
  ["triage", 14, ["uti", "chest", "hipHome", "longLie", "hipRehab", "wrist", "stroke", "dementiaCare", "heart"]],
  ["escalated", 3, ["delirium", "socialWork", "longLie"]],
  [STATUS.p1, 25, ["uti", "wrist", "chest", "heart", "hipHome"]], [STATUS.p3, 16, ["dementiaCare", "nursingHome"]], [STATUS.socialWorker, 7, ["socialWork"]], [STATUS.ooaSocialWorker, 4, ["socialWork"]], [STATUS.caseWithAsc, 8, ["dementiaCare", "nursingHome", "heart"]], [STATUS.chcFunding, 5, ["fastTrack"]],
  [STATUS.p2a, 11, ["longLie", "delirium"]], [STATUS.p2b, 10, ["hipRehab", "stroke", "nursing"]],
  [STATUS.provisionFound, 10, ["uti", "chest", "hipRehab", "dementiaCare", "longLie"]], [STATUS.planned, 10, ["wrist", "hipHome", "restart", "uti", "longLie"]], [STATUS.confirmed, 6, ["chest", "restart", "hipRehab"]],
  [STATUS.hospitalDelay, 5, ["uti", "heart", "nursing"]], [STATUS.medicallyFit, 5, ["chest", "stroke", "heart"]], [STATUS.equipment, 5, ["hipHome", "heart"]], [STATUS.therapy, 3, ["hipHome", "stroke"]], [STATUS.transport, 4, ["hipRehab", "longLie"]],
  [STATUS.family, 4, ["dementiaCare", "delirium"]], [STATUS.housing, 2, ["longLie"]], [STATUS.early, 4, ["early"]], [STATUS.therapyOnly, 4, ["therapy"]], [STATUS.businessServices, 1, ["nursingHome"]],
];
const GAPS: [number, string, string][] = [
  [0, "Medication", "Who gives the medication at home, and is there a MAR chart? The referral says 'needs support' only."],
  [0, "Mobility, transfers and moving and handling", "How many staff are needed for transfers, and which equipment? No manual handling plan is attached."],
  [0, "Home and social circumstances", "Who does the person live with, and is there a key safe?"],
  [0, "Cognition, capacity and wishes", "Has a capacity assessment been done for the discharge decision? Please send the outcome."],
  [1, "Mobility, transfers and moving and handling", "Page 1 says supervision of one, and page 3 says assistance of two. Which is right today?"],
  [1, "Continence and nutrition", "The diet is recorded as normal and as soft. Which is current?"],
  [2, "Therapy", "Physiotherapy assessment is marked as pending. Please send it, or confirm when it is due."],
  [2, "Medication or insulin review", "Is the insulin review complete, and who will give it at home?"],
  [2, "Capacity (MCA)", "The capacity assessment is due to be repeated. Please send the outcome."],
  [3, "Home First not evidenced", "The referral asks for a bed. What would stop the person going home with support?"],
];
const SOURCING_NOTES: Record<string, string[]> = {
  [STATUS.p1]: ["Care request sent to brokerage, awaiting offers.", "Two providers approached, one can start on Thursday.", "STS checking capacity in this area.", "Morning call hard to cover, asked for flexible times."],
  [STATUS.p3]: ["Three homes approached, one assessing tomorrow.", "Family visiting two homes this week.", "First-choice home has no vacancy, second choice contacted."],
  [STATUS.socialWorker]: ["Social worker allocated, visiting the ward tomorrow.", "Awaiting allocation."], [STATUS.ooaSocialWorker]: ["Out-of-area social work team contacted."], [STATUS.caseWithAsc]: ["With adult social care for assessment.", "Assessment under way, outcome due this week."],
  [STATUS.chcFunding]: ["Fast track application submitted, awaiting a decision."],
  [STATUS.p2a]: ["On the waiting list for a community support bed.", "Referral sent to the unit, awaiting a decision.", "Bed expected on Friday."], [STATUS.p2b]: ["Referral with the ward manager for review.", "Bed identified, awaiting a transfer date.", "Waiting for a female bed."],
  [STATUS.provisionFound]: ["Provision found. Start date being agreed with the ward."], [STATUS.planned]: ["Discharge planned and the ward informed."], [STATUS.confirmed]: ["Discharge confirmed with the ward, family and provider."],
  [STATUS.hospitalDelay]: ["Ward asked for an update on medication to take home."], [STATUS.medicallyFit]: ["New infection being treated. Ward will tell us when ready."], [STATUS.equipment]: ["Hospital bed ordered, delivery due in two days.", "Awaiting a raised toilet seat and commode."],
  [STATUS.therapy]: ["Awaiting a stairs assessment."], [STATUS.transport]: ["Transport to be booked once the time is agreed."], [STATUS.family]: ["Family asked for more time to choose a home."], [STATUS.housing]: ["Heating repair needed before discharge."],
  [STATUS.early]: ["Housing application started."], [STATUS.therapyOnly]: ["Community therapy referral made, awaiting a date."], [STATUS.businessServices]: ["Funding paperwork with business services."],
};

export function generateReferrals(now: number, seed = 2026): Referral[] {
  const r = rng(seed), nhs = nhsNumbers(), used = new Set<string>();
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(r() * a.length)] as T;
  const between = (a: number, b: number) => Math.floor(a + r() * (b - a + 1));
  const weighted = (a: [string, number][]) => { let n = r() * a.reduce((s, x) => s + x[1], 0); for (const [v, w] of a) { n -= w; if (n <= 0) return v; } return a[0]?.[0] ?? ""; };
  const staff = (role: keyof typeof STAFF) => pick(STAFF[role]);
  const startOfToday = new Date(now); startOfToday.setHours(0, 0, 0, 0); const today = startOfToday.getTime();
  const byKey = new Map(SCENARIOS.map((s) => [s.key, s]));
  let id = HERO_ID + 1;

  const build = (s: Scenario, received: number, fixed?: { name: string; sex: "Female" | "Male"; age: number; hospital: string; ward: string; area: string }): Referral => {
    const sex = fixed?.sex ?? (r() < 0.58 ? "Female" : "Male");
    let name = fixed?.name ?? "";
    while (!name || (!fixed && used.has(name))) name = `${pick(sex === "Female" ? FEMALE : MALE)} ${pick(SURNAMES)}`;
    used.add(name);
    const g = sex === "Female" ? { He: "She", he: "she", his: "her", him: "her" } : { He: "He", he: "he", his: "his", him: "him" };
    const fill = (t: string) => t.replace(/\{(He|he|his|him)\}/g, (_, k: keyof typeof g) => g[k]);
    const age = fixed?.age ?? between(s.ages[0], s.ages[1]);
    const dob = new Date(now); dob.setFullYear(dob.getFullYear() - age); dob.setDate(dob.getDate() - between(3, 340));
    const hospital = fixed?.hospital ?? weighted(HOSPITAL_MIX);
    const ward = fixed?.ward ?? (hospital === "Chesterfield Royal" ? pick(CRH_WARDS) : hospital === "Royal Derby" ? `Ward ${pick(RDH_WARDS)}` : r() < 0.8 ? `Ward ${between(1, 14)}` : null);
    const [referrer, referrerRole] = pick(REFERRERS);
    const admitted = today - between(4, 24) * DAY - Math.max(0, Math.floor((today - received) / DAY)) * DAY;
    return {
      id: fixed ? HERO_ID : id++, name, nhsNumber: r() < 0.035 && !fixed ? null : (nhs.next().value as string), mosaicPin: r() < 0.35 ? String(between(300000, 989999)) : null,
      homeArea: fixed?.area ?? pick(AREAS[hospital] ?? ["Derbyshire Dales"]), hospital, ward, currentWard: null, received, nctrDate: null, plannedDischarge: null,
      status: STATUS.preTriage, pathway: null, initialDecision: null, acceptedFirstTime: null, primaryReason: null, secondaryReasons: [], askedFor: "", infoRequestedAt: null, infoReceivedAt: null,
      preTriage: null, preTriageBy: null, triagedAt: null, retriagedAt: null, triagedBy: null, secondPractitioner: null, rationale: "", escalated: false, escalationReason: "",
      allocatedWorker: null, sentToBrokerageAt: null, brokerageRoute: null, provisionConfirmedAt: null, unitDecision: null, unitMainReason: null, unitSecondaryReason: null, actualDischarge: null, destination: null, closedAt: null, pickedUp: null,
      document: { dateOfBirth: `${dob.getFullYear()}-${String(dob.getMonth() + 1).padStart(2, "0")}-${String(dob.getDate()).padStart(2, "0")}`, age, sex, admitted, admissionReason: fill(pick(s.reason)), history: pick(s.history), reasonForReferral: fill(s.ask), baseline: fill(pick(s.baseline)), now: fill(pick(s.now)),
        cognition: fill(pick(s.cognition)), home: fill(pick(s.home)), support: fill(pick(s.support)), risks: s.risks, wishes: fill(pick(s.wishes)), referrer, referrerRole, referrerPhone: `01632 960${String(between(100, 999))}` },
      timeline: [{ at: received, by: referrer, role: "Referrer", kind: "received", text: `Referral received from ${hospital}${ward ? `, ${/^Ward/.test(ward) ? ward : `${ward} ward`}` : ""}.` }],
    };
  };
  const log = (x: Referral, at: number, by: string, role: Role, kind: EventKind, text: string) => { x.timeline.push({ at, by, role, kind, text } satisfies TimelineEvent); };
  const aidFor = (s: Scenario): PreTriageAid => ({ systems: r() < 0.6 ? ["DSCR", "SystmOne", "Mosaic"] : ["SystmOne", "Mosaic"], background: ["Baseline mobility / function", "Support network / carers", ...(r() < 0.5 ? ["Package of care / provider"] : [])], required: s.required, risks: s.risks, agencies: s.agencies, options: s.options,
    contacts: pick(["Spoke to the ward to confirm current mobility.", "Rang the family, who agree with the plan.", "Checked with the current care provider.", "Spoke to the ward therapist."]), locality: r() < 0.3 ? "Local neighbourhood team already knows this person." : "", earlyMdt: !!s.mdt, mdtReasons: s.mdt ?? [], outcome: s.risks.length > 1 ? OUTCOME.readyWithRisks : OUTCOME.ready });
  const askFor = (x: Referral, at: number) => { const [i, second, q] = pick(GAPS); x.primaryReason = PRIMARY_REASONS[i] ?? null; x.secondaryReasons = [second]; const other = pick(REASONS[x.primaryReason ?? ""] ?? []); if (r() < 0.35 && other && other !== second) x.secondaryReasons.push(other); x.askedFor = q; x.infoRequestedAt = at; x.acceptedFirstTime = ACCEPTED.no; const by = staff("Care coordinator"); x.preTriageBy = by; log(x, at, by, "Care coordinator", "info", `Paused, information requested: ${q}`); };
  const ready = (x: Referral, s: Scenario, at: number) => { const by = staff("Care coordinator"); x.preTriage = aidFor(s); x.preTriageBy = by; x.status = STATUS.triage; log(x, at, by, "Care coordinator", "pretriage", `Pre-triage complete. ${x.preTriage.outcome}.`); };
  const triage = (x: Referral, s: Scenario, at: number, status: string) => { const by = staff("Band 6 practitioner"), second = `${staff("ASC representative")} (ASC)`; x.triagedAt = at; x.triagedBy = by; x.secondPractitioner = second; x.rationale = s.rationale; x.initialDecision = s.decision; x.pathway = s.pathway; x.status = status; if (!x.acceptedFirstTime && s.pathway) x.acceptedFirstTime = s.key === "early" ? ACCEPTED.early : ACCEPTED.yes; log(x, at, by, "Band 6 practitioner", "triage", `Triaged as ${s.pathway ?? s.decision}, with ${second}. ${s.rationale}`); };
  /** Takes a referral from received to a pathway decision, returning when it was triaged. */
  const toPathway = (x: Referral, s: Scenario, status: string): number => {
    let at = x.received + between(12, 75) * MIN;
    if (r() < 0.25) { askFor(x, at); at += between(40, 420) * MIN; x.infoReceivedAt = at; log(x, at, staff("Care coordinator"), "Care coordinator", "info", "Information received: ward sent the missing details."); at += between(8, 40) * MIN; }
    ready(x, s, at); at += between(12, 85) * MIN; triage(x, s, at, status); return at;
  };
  const dayAt = (daysAgo: number, h1 = 8, h2 = 17) => today - daysAgo * DAY + between(h1 * 60, h2 * 60) * MIN;
  const nctr = (x: Referral) => { x.nctrDate = today - Math.max(0, Math.floor((today - x.received) / DAY)) * DAY - between(0, 2) * DAY; };

  const out: Referral[] = [];
  // The person the walkthrough follows
  const hero = build(byKey.get("hipRehab") as Scenario, now - 175 * MIN, { name: "Edith Fairbrother", sex: "Female", age: 84, hospital: "Chesterfield Royal", ward: "Ashover", area: "North East Derbyshire" });
  hero.nctrDate = today - DAY; hero.plannedDischarge = today + 3 * DAY;
  hero.document = { ...hero.document, admissionReason: "Broken hip repaired after a fall at home. Slow to get moving.", history: "Osteoporosis, heart failure, mild kidney disease.", baseline: "Independent indoors with a stick. No care before admission.", now: "Needs two people to stand with a frame. Walks three metres.", home: "Semi-detached house, bathroom upstairs, one rail on the stairs.", support: "Lives alone. Daughter can stay for the first week home.", cognition: "Oriented, and able to make her own decisions about discharge." };
  out.push(hero);

  for (const [stage, count, keys] of OPEN_PLAN) for (let i = 0; i < count; i++) {
    const s = byKey.get(keys[i % keys.length] ?? "uti") as Scenario;
    if (stage === "pre") {
      const x = build(s, now - (i < 2 ? between(125, 165) : between(6, 115)) * MIN); if (r() < 0.6) nctr(x);
      if (i >= 11 && i < 14) { const by = STAFF["Care coordinator"][1 + (i % 3)] ?? "Imogen Pryce"; x.pickedUp = { name: by, role: "Care coordinator", at: now - between(3, 25) * MIN }; }
      out.push(x);
    } else if (stage === "info") {
      const x = build(s, now - between(85, 1100) * MIN); nctr(x); askFor(x, x.received + between(15, 70) * MIN);
      if (r() < 0.55) log(x, Math.min(now - 5 * MIN, (x.infoRequestedAt ?? now) + between(40, 90) * MIN), staff("Care coordinator"), "Care coordinator", "info", "Chased: rang the ward, nurse will call back.");
      out.push(x);
    } else if (stage === "triage" || stage === "escalated") {
      const x = build(s, now - (stage === "triage" ? between(48, i < 4 ? 215 : 118) : between(150, 330)) * MIN); nctr(x);
      const at = Math.min(x.received + between(20, 60) * MIN, now - 20 * MIN); ready(x, s, at);
      if (stage === "escalated") { x.escalated = true; x.escalationReason = pick(["Practitioners disagree on whether home is safe overnight.", "Family and ward disagree about a placement.", "Needs a decision on funding before a pathway can be chosen."]); log(x, at + 25 * MIN > now ? now - 5 * MIN : at + 25 * MIN, staff("Band 6 practitioner"), "Band 6 practitioner", "escalation", `Escalated to the shift lead: ${x.escalationReason}`); }
      else if (i < 3) x.pickedUp = { name: STAFF["Band 6 practitioner"][1 + i] ?? "Priya Venn", role: "Band 6 practitioner", at: now - (i === 0 ? 78 : between(4, 30)) * MIN };
      out.push(x);
    } else {
      const late = [STATUS.p3, STATUS.caseWithAsc, STATUS.family, STATUS.housing, STATUS.early].includes(stage as never);
      const days = r() < (late ? 0.72 : 0.3) ? between(7, late ? 24 : 13) : between(1, 6);
      const x = build(s, dayAt(days)); nctr(x); const at = toPathway(x, s, stage);
      if (stage === STATUS.p1 || stage === STATUS.p3) { x.sentToBrokerageAt = Math.min(now - HOUR, at + between(1, 6) * HOUR); x.brokerageRoute = r() < 0.65 ? "Brokerage" : "STS - Short Term Service"; }
      if (stage === STATUS.p2a || stage === STATUS.p2b) { if (r() < 0.25) { x.unitDecision = "REJECTED"; x.unitMainReason = pick(["Referral Quality", "Capacity", "Dependency"]); x.unitSecondaryReason = x.unitMainReason === "Referral Quality" ? "Missing therapy goals" : x.unitMainReason === "Dependency" ? "Mobility level needs" : null; } else if (r() < 0.4) x.unitDecision = "ACCEPTED"; }
      if ([STATUS.provisionFound, STATUS.planned, STATUS.confirmed, STATUS.transport].includes(stage as never)) { x.provisionConfirmedAt = Math.min(now - 2 * HOUR, at + between(1, Math.max(1, days - 1)) * DAY); }
      if (([STATUS.planned, STATUS.confirmed, STATUS.transport] as string[]).includes(stage)) x.plannedDischarge = today + between(0, 3) * DAY; else if (r() < 0.3) x.plannedDischarge = today + between(-1, 6) * DAY;
      x.allocatedWorker = r() < 0.7 ? staff(stage === STATUS.p2a || stage === STATUS.p2b ? "P2 sourcing" : "ASC sourcing") : null;
      const notes = SOURCING_NOTES[stage] ?? ["Update recorded."], n = Math.min(notes.length, between(1, 2));
      for (let k = 0; k < n; k++) { const t = at + ((now - at) * (k + 1)) / (n + 1); log(x, t, x.allocatedWorker ?? staff("Admin"), stage === STATUS.p2a || stage === STATUS.p2b ? "P2 sourcing" : "ASC sourcing", "sourcing", `${stage}. ${notes[(i + k) % notes.length]}`); }
      out.push(x);
    }
  }
  // Four weeks of closed referrals, so reports have something to show
  const mix: [string, number][] = [["uti", 16], ["wrist", 9], ["chest", 14], ["heart", 8], ["hipHome", 8], ["therapy", 6], ["longLie", 7], ["delirium", 4], ["hipRehab", 9], ["stroke", 4], ["nursing", 3], ["dementiaCare", 5], ["nursingHome", 3], ["fastTrack", 3], ["restart", 7]];
  const openByDay = new Map<number, number>();
  for (const x of out) { const d = Math.floor((today + DAY - 1 - x.received) / DAY); openByDay.set(d, (openByDay.get(d) ?? 0) + 1); }
  for (let d = 1; d <= HISTORY_DAYS; d++) {
    const weekday = new Date(today - d * DAY + 12 * HOUR).getDay(), target = (weekday === 0 || weekday === 6 ? 26 : 46) + between(-5, 5);
    const closed = Math.max(0, Math.round(target - (openByDay.get(d) ?? 0)));
    for (let i = 0; i < closed; i++) {
      const s = byKey.get(weighted(mix)) as Scenario, x = build(s, dayAt(d)); nctr(x);
      if (r() < 0.045) { const at = x.received + between(20, 80) * MIN; askFor(x, at); const c = Math.min(now - HOUR, at + between(120, 2800) * MIN); x.status = STATUS.closed; x.closedAt = c; x.acceptedFirstTime = ACCEPTED.declined; x.destination = NOT_DISCHARGED; log(x, c, staff("Care coordinator"), "Care coordinator", "closure", "Declined, information not received. Ward will send a new referral."); out.push(x); continue; }
      const at = toPathway(x, s, STATUS.closed), slow = s.pathway?.startsWith("P3") ? 6 : s.pathway?.startsWith("P2") ? 3 : 1.6;
      const left = Math.min(now - between(1, 20) * HOUR, at + (0.5 + r() * 2 * slow) * DAY);
      x.closedAt = Math.max(at + 3 * HOUR, left) > now ? now - HOUR : Math.max(at + 3 * HOUR, left); x.actualDischarge = x.closedAt; x.plannedDischarge = x.closedAt; x.destination = r() < 0.05 ? "Non-ideal pathway" : pick(s.destinations);
      x.provisionConfirmedAt = at + (x.closedAt - at) * 0.7; log(x, x.provisionConfirmedAt, staff("ASC sourcing"), "ASC sourcing", "sourcing", "Provision found and start date agreed."); log(x, x.closedAt, staff("Admin"), "Admin", "closure", `Referral closed: ${x.destination}.`);
      out.push(x);
    }
  }
  for (const x of out) x.timeline.sort((a, b) => a.at - b.at);
  return out;
}
