/** Words and figures for the Today and Approach pages. Use exactly as written: the figures have sources. */
export const TODAY = {
  title: "How it works today",
  lead: "One referral can be typed into as many as four systems. Early figures put the manual work at about 75 minutes a referral.",
  steps: [
    { letter: "A", name: "Type it into the tracker List", minutes: 15, detail: "Read the referral, check for duplicates, type around 20 fields, link the original." },
    { letter: "B", name: "Type it again into SystmOne", minutes: 15, detail: "Find or register the patient, re-type the details, scan and attach documents." },
    { letter: "G", name: "Chase the ward for missing information", minutes: 33, detail: "Spot the gaps, phone or email, often a second chase, then re-key the reply. Only when something is missing." },
    { letter: "E", name: "Close the referral", minutes: 14, detail: "Record the discharge, close the List row, update OPTICA and Extramed." },
  ],
  source: "Staff averages from three to four worksheets, week of 24 November 2026: a small sample, still to be tested by observation. The 75 minutes counts chasing only for the 29% of referrals that need it, and adds project estimates for recording outcomes (9 minutes) and sourcing care (12 minutes), which staff haven't checked yet.",
  totals: [{ value: "283", label: "referrals a week" }, { value: "18,850", label: "hours of manual work a year" }, { value: "11.4", label: "full-time staff equivalent" }],
  problems: ["Referrals arrive by form, Extramed, email and phone, and someone has to watch for each one.", "The List doesn't clearly show who is working on a referral right now.", "Chasing a ward often takes several calls or emails.", "The daily position is rebuilt by hand from several systems."],
};
export const APPROACH = {
  title: "The approach",
  lead: "Start with the List the team already uses, put a proper screen on top of it, then remove the typing one route at a time.",
  stages: [
    { name: "Stage 1", title: "One shared queue", when: "What this demo shows", points: ["Runs on the hub's existing List, with five extra columns", "Queues by stage, not by hospital", "Checks NHS numbers and duplicates", "Makes the List's set reasons for sending a referral back required", "Shows the shift lead what is stuck"] },
    { name: "Stage 2", title: "Referrals arrive on their own", when: "Later", points: ["Power Automate reads referral emails and forms", "Staff check what was read before it is used", "Removes most of the typing in step A"] },
    { name: "Stage 3", title: "Connected to SystmOne", when: "Later, needs the supplier", points: ["Case created and documents attached automatically", "Outcome written back to the record of care", "Removes most of the typing in step B"] },
  ],
  honest: ["This is a web mock-up, not the Power App itself. The rules are the same but the screens will look a little different.", "Every patient and every figure in the queues and reports is made up.", "Time savings haven't been measured. A pilot would do that.", "It supports staff decisions. It never chooses a pathway or accepts a referral by itself."],
  plan: [{ phase: "Mobilise and design", weeks: "Weeks 1-4" }, { phase: "Architecture and governance", weeks: "Weeks 3-6" }, { phase: "Build", weeks: "Weeks 5-11" }, { phase: "Test and assure", weeks: "Weeks 10-15" }, { phase: "Pilot", weeks: "Weeks 14-17" }, { phase: "Roll out", weeks: "Weeks 17-20" }],
  planNote: "Indicative 14 to 20 weeks for a first version, from the draft build specification of 21 December 2026. Excludes procurement, delayed approvals and integrations.",
  asks: [
    { ask: "A 2 to 4 week discovery sprint", why: "To settle the design with hub staff and prove the security on test data." },
    { ask: "A product owner and a clinical safety lead", why: "Someone has to own the rules, the hazards and the sign-off." },
    { ask: "A decision on Lists or Dataverse", why: "Lists can be used for a test on made-up data. Dataverse gives stronger access control but needs paid licences." },
    { ask: "Information governance started early", why: "A DPIA and clinical safety assessment are needed before any real referral goes in." },
  ],
};
