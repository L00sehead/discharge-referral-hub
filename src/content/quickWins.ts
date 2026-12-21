/** The eight improvements in the Quick Wins Summary (A4, v0.2). Use the text as written. Letters are the manual steps in the current state analysis. */
export type Demo = "check" | "agent" | "routes" | "extramed" | "app" | "sitrep" | "gp";
export interface WinStep { kind: "manual" | "auto" | "staff"; text: string }
export interface QuickWin { id: string; title: string; steps: string; status: string; demo: Demo | null; demoLabel: string; before: WinStep[]; after: WinStep[]; change: string; needs: string }
const M = (text: string): WinStep => ({ kind: "manual", text }), A = (text: string): WinStep => ({ kind: "auto", text }), S = (text: string): WinStep => ({ kind: "staff", text });
export const QUICK_WINS_INTRO = {
  title: "Quick wins",
  lead: "Eight improvements that take typing, chasing and watching away from the team. They can start before the new app, and carry on working with it.",
  simulated: "These runs are simulations. No mailbox, AI or hospital system is connected, and nothing is sent. Prepared answers stand in for the AI reading each document. The checks after that are real rules, running on made-up patients.",
  times: "Times are the hub team's averages and estimates from the current state analysis. The time each improvement saves hasn't been measured yet. Step letters match that analysis.",
  staff: "In every one of these, a person makes the decision. Nothing is accepted, declined or given a pathway automatically.",
};
export const QUICK_WINS: QuickWin[] = [
  { id: "referral-check", title: "AI-assisted referral check", steps: "Steps A and G", status: "Already tested on made-up referrals", demo: "check", demoLabel: "Check a referral",
    before: [M("Referral read by hand and checked against the Referral Standard and SOPs"), M("Details typed into the List, about 15 minutes"), M("Gaps spotted by eye during pre-triage"), M("Ward chased by phone or email, often more than once. About 33 minutes each time, for 29% of referrals")],
    after: [A("AI reads the referral and checks it against the Referral Standard and SOPs"), A("Creates the List entry"), A("Drafts the pre-triage summary, or a return letter listing the gaps by category"), S("Staff review the drafts")],
    change: "Staff check and correct drafts instead of typing and checking from scratch. Gaps go back to the referrer in one letter.", needs: "Information governance approval before any real referral, and an AI licence the trust is happy with." },
  { id: "nervecentre", title: "Nervecentre referral agent", steps: "Steps A and G", status: "Built in a test environment", demo: "agent", demoLabel: "Watch one arrive",
    before: [M("Chesterfield Royal's form arrives in the shared mailbox"), M("Admin open the email, read the PDF and type it into the List, about 15 minutes"), M("Referral checked against the pre-triage list by hand"), M("Gaps chased with the ward, about 33 minutes each time")],
    after: [A("Agent receives the Nervecentre referral"), A("Creates the List record"), A("Checks it against the pre-triage list"), A("Drafts a return letter if anything is missing"), S("Staff check the draft before it is used or sent")],
    change: "Chesterfield Royal referrals already use a fixed form, so they can reach the List and be checked without being typed again.", needs: "Chesterfield Royal to confirm the form can be emailed automatically, plus the same approvals and licence as the referral check." },
  { id: "one-intake", title: "One intake flow for all routes", steps: "Step A", status: "Designed, with a test build", demo: "routes", demoLabel: "Try all seven routes",
    before: [M("Referrals arrive by seven routes, each in a different format and of different quality"), M("A separate tracker for each trust, so there is no single queue"), M("Each one typed into the List and checked by hand for duplicates, about 15 minutes")],
    after: [A("Referrals from all seven routes turned into one standard record"), A("Duplicates checked automatically"), A("Referrer told it has arrived, and the team alerted"), S("Team work from one queue for every route")],
    change: "One standard record and one queue, whichever way the referral arrived.", needs: "A data protection assessment and sharing agreements with the referring trusts. The phone and form routes only need standard Microsoft 365, so they could go first." },
  { id: "extramed", title: "Extramed watcher", steps: "Step A", status: "Designed. Needs approval from Royal Derby's trust and the supplier", demo: "extramed", demoLabel: "Run the watcher",
    before: [M("Royal Derby referrals appear as icons on an electronic whiteboard"), M("Staff watch the board and spot new icons by eye"), M("Referral opened from the icon and typed into the List")],
    after: [A("A read-only robot spots new referral icons"), A("Saves the referral for the hub"), S("Team pick up the saved referral")],
    change: "Picking up Royal Derby referrals no longer depends on someone watching the board. The robot only reads the board. It changes nothing there.", needs: "Approval from University Hospitals of Derby and Burton and from Alcidion, a read-only account, and a licence for an unattended robot." },
  { id: "pre-triage-aid", title: "Digital pre-triage aid", steps: "Step G", status: "Designed", demo: "app", demoLabel: "See it in the app",
    before: [M("Pre-triage aid completed on paper"), M("Gaps found by hand during pre-triage"), M("Missing information chased with the ward, about 33 minutes each time"), M("Gaps not recorded in a way that can be reported")],
    after: [S("Pre-triage aid completed as a digital form"), A("Gaps flagged as soon as the referral arrives"), A("Gaps recorded, so they can be reported")],
    change: "Gaps are caught on arrival, not part-way through pre-triage, and they can be reported.", needs: "The form is part of stage 1 of the app. Flagging gaps on arrival needs the intake flow as well." },
  { id: "shared-record-summary", title: "Pre-triage summary with Shared Care Record and Mosaic evidence", steps: "Step H", status: "Proposed", demo: null, demoLabel: "",
    before: [M("Pre-triage team log in to the Shared Care Record and Mosaic"), M("They read through long records to find what is relevant"), M("Findings typed into the List and sometimes SystmOne. Not timed yet"), M("Only the typed notes are kept, not the records that were checked")],
    after: [M("Admin find the relevant information in both systems. Still done by hand at this stage"), M("Admin combine it with the hospital referral in one summary"), M("Downloaded extracts kept with the summary as evidence"), S("Pre-triage team review the summary, then hand it to triage")],
    change: "The searching moves from the pre-triage team to admin, so pre-triage time goes on review. Keeping the evidence makes it easier to show later what was checked.", needs: "Admin access to both systems, information governance approval, and an agreed way of doing it. There is nothing to simulate yet, because this stage is still manual." },
  { id: "sitrep", title: "Sitrep from the record", steps: "Step F", status: "Already delivered by Newton", demo: "sitrep", demoLabel: "Produce today's sitrep",
    before: [M("Lists and P2 trackers exported, and OPTICA and Mosaic reports pulled"), M("Counts matched up by hand"), M("Sitrep laid out and emailed for system flow calls, about 75 minutes a day")],
    after: [A("Daily sitrep and dashboard produced from the same record"), A("No rebuilding by hand"), S("Read on system flow calls")],
    change: "The daily position comes straight from the record. This one is already in place.", needs: "Nothing. The run here shows the idea using this demo's own records. It isn't a copy of Newton's dashboard." },
  { id: "gp-summary", title: "Summary delivery to GPs", steps: "Steps B and E", status: "Status to be confirmed", demo: "gp", demoLabel: "Send a summary",
    before: [M("Referral typed again into a community SystmOne unit, documents scanned, and the patient added to a caseload, about 15 minutes"), M("Triage decision recorded in SystmOne"), M("On discharge, closed by hand in SystmOne, the List, OPTICA and Extramed, about 14 minutes")],
    after: [A("Transfer summary produced from the hub's record"), A("Sent to the right GP practice through SystmOne or NHSmail"), A("The time it was sent is recorded, and the hub's referral closes")],
    change: "The practice taking the patient on gets the summary through a channel it already uses. This wouldn't write into the community SystmOne unit.", needs: "Agreement on the summary's content and on which channel each practice uses, plus information governance approval." },
];
