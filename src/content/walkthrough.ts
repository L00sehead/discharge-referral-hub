import { HERO_ID } from "@/data/generate";
import { store, type DemoState } from "@/data/store";
import { OUTCOME, STATUS } from "@/domain/listChoices";
import type { PreTriageAid, Referral, Role } from "@/domain/types";
import { agreePathway, canPickUp, closeReferral, completePreTriage, informationReceived, pickUp, queueOf, saveProgress } from "@/domain/workflow";

/** The guided walkthrough. `run` does the step for the presenter, so the story never gets stuck. */
export interface TourStep { title: string; path: string; role?: Role; say: string[]; action?: { label: string; done: (s: DemoState) => boolean; run: () => void } }
const HERO_PATH = `/referral/${HERO_ID}`;
const hero = (s: DemoState): Referral | undefined => s.referrals.find((r) => r.id === HERO_ID);
const has = (s: DemoState, text: string) => !!hero(s)?.timeline.some((e) => e.text.includes(text));
const AID: PreTriageAid = { systems: ["DSCR", "SystmOne", "Mosaic"], background: ["Baseline mobility / function", "Support network / carers", "Equipment / adaptations"], required: ["Therapy", "Risk assessment"], risks: ["Falls"], agencies: ["Therapy", "Community Nursing"], options: ["Falls support"], contacts: "Spoke to the ward to confirm current mobility.", locality: "", earlyMdt: false, mdtReasons: [], outcome: "" };
const as = (role: Role, rule: Parameters<typeof store.update>[1]) => { store.setRole(role); const r = store.get(HERO_ID); if (r && !r.pickedUp) store.update(HERO_ID, pickUp, role); store.update(HERO_ID, rule, role); };
export const ASK = "How many staff are needed for transfers, and which equipment? No manual handling plan is attached.";

export const TOUR: TourStep[] = [
  { title: "The problem", path: "/today", say: ["Hub staff type the same referral into several systems, and chase wards for what's missing.", "The timings came from the team's own worksheets. It's a small sample, so treat them as early figures."] },
  { title: "One queue for every hospital", path: "/queues", role: "Care coordinator", say: ["Everyone works from the same queues, longest wait first. Nobody is tied to one hospital.", "Red shows anyone waiting over two hours for a pathway."],
    action: { label: "Pick up the next referral", done: (s) => { const h = hero(s); return !!h && (h.pickedUp !== null || h.preTriageBy !== null); }, run: () => { store.setRole("Care coordinator"); store.update(HERO_ID, pickUp); } } },
  { title: "Pre-triage finds a gap", path: HERO_PATH, role: "Care coordinator", say: ["Edith is 84 and recovering from a broken hip. The paper pre-triage aid is now a set of pick lists.", "The manual handling plan is missing, so the coordinator pauses the referral and records why."],
    action: { label: "Pause and ask the ward", done: (s) => has(s, "Paused, information requested"), run: () => as("Care coordinator", (r, a, n) => completePreTriage(r, a, n, { aid: { ...AID, outcome: OUTCOME.notReady }, primaryReason: "A. Information missing", secondaryReasons: ["Mobility, transfers and moving and handling"], askedFor: ASK })) } },
  { title: "The ward replies", path: HERO_PATH, role: "Care coordinator", say: ["It waits in its own queue with the clock showing, so it can't be forgotten.", "When the answer comes, it goes back to where it was."],
    action: { label: "Record the ward's reply", done: (s) => has(s, "Information received"), run: () => as("Care coordinator", (r, a, n) => informationReceived(r, a, n, "Two staff and a standing aid. Manual handling plan now attached.")) } },
  { title: "Ready for triage", path: HERO_PATH, role: "Care coordinator", say: ["Pre-triage is finished once, and triage can see all of it."],
    action: { label: "Finish pre-triage", done: (s) => { const h = hero(s); return !!h && h.preTriage !== null && h.preTriage.outcome !== OUTCOME.notReady; }, run: () => as("Care coordinator", (r, a, n) => completePreTriage(r, a, n, { aid: { ...AID, outcome: OUTCOME.readyWithRisks } })) } },
  { title: "Two people agree the pathway", path: HERO_PATH, role: "Band 6 practitioner", say: ["The Triage SOP asks for two practitioners, so it can't be saved without a second name and a rationale.", "The app suggests the next status. The decision stays with the practitioners."],
    action: { label: "Agree Pathway 2b", done: (s) => !!hero(s)?.triagedAt, run: () => as("Band 6 practitioner", (r, a, n) => agreePathway(r, a, n, { initialDecision: "P2b - Community Hospital", pathway: "P2b: Community Hospital", nextStatus: STATUS.p2b, secondPractitioner: "Robin Eastcote (ASC)", rationale: "Good rehabilitation potential, but needs two people and daily therapy that can't be provided at home." })) } },
  { title: "Finding the bed", path: HERO_PATH, role: "P2 sourcing", say: ["The bed team sees only what is waiting for them, with the full history attached."],
    action: { label: "Record the bed offer", done: (s) => hero(s)?.unitDecision === "ACCEPTED", run: () => as("P2 sourcing", (r, a, n) => saveProgress(r, a, n, { status: STATUS.provisionFound, update: "Butterley ward has accepted. Bed ready tomorrow.", unitDecision: "ACCEPTED", provisionConfirmedAt: n, allocatedWorker: a.name })) } },
  { title: "Closed, with the whole story", path: HERO_PATH, role: "Admin", say: ["We've skipped ahead to discharge day.", "Every step, name and time is in one place, without anyone writing it up."],
    action: { label: "Close the referral", done: (s) => { const h = hero(s); return !!h && queueOf(h) === null; }, run: () => as("Admin", (r, a, n) => closeReferral(r, a, n, { destination: "P2b - Butterley", actualDischarge: n, update: "Transferred by ambulance this morning." })) } },
  { title: "What the shift lead sees", path: "/lead", role: "Shift lead", say: ["Every queue at a glance, with the longest wait in each.", "Anything waiting too long, or picked up and forgotten, shows here without anyone having to look for it."] },
  { title: "What the data can tell us", path: "/insights", role: "Shift lead", say: ["The List already has columns for why a referral was sent back. Making them required means we can show a hospital exactly what's missing.", "These figures are made up. They show what the report would look like."] },
  { title: "Quick wins along the way", path: "/quick-wins", say: ["Eight improvements take away typing, chasing and watching. One is already in place, and some are built or tested.", "Press play on any of them. They're simulations, so nothing real is connected."] },
  { title: "How we'd get there", path: "/approach", say: ["Start small, on the List the team already uses, then remove the typing one route at a time."] },
];
/** Goes to a step, first completing any earlier step that was skipped, so the patient is always in the right place. On the patient's own page it also picks the referral up, so the audience can see the form. */
export function goToStep(index: number): TourStep | undefined {
  const step = TOUR[Math.max(0, Math.min(index, TOUR.length - 1))];
  for (const earlier of TOUR.slice(0, TOUR.indexOf(step as TourStep))) if (earlier.action && !earlier.action.done(store.getState())) earlier.action.run();
  if (step?.role) store.setRole(step.role);
  if (step?.role && step.path === HERO_PATH && step.action && !step.action.done(store.getState())) { const h = store.get(HERO_ID); if (h && canPickUp(h, step.role)) store.update(HERO_ID, pickUp, step.role); }
  store.setTour({ open: true, step: TOUR.indexOf(step as TourStep) });
  return step;
}
