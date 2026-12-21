/** Choices taken from the hub's tracker List, with spelling tidied for the demo. Two home areas have been added. */
export const HOSPITALS = ["Chesterfield Royal", "Royal Derby", "Queens Burton", "Queens Medical Centre", "Nottingham City", "Stepping Hill", "Macclesfield", "Manchester Royal", "Royal Hallamshire", "Christies", "Kings Mill", "Salford Royal", "Tameside", "Northern General", "Bassetlaw Hospital", "Barlborough Hospital", "Stamford Unit, Tameside", "Doncaster Royal Infirmary", "Rotherham Hospital", "Mansfield Community Hospital", "Royal Stoke", "DCHS Community Hospital", "DCHS Community Support Bed Unit", "Community - Admission Avoidance", "Other"];
export const WARDS = ["Ashover", "Eastwood", "Murphy", "Durrant", "AFU", "Ridgeway", "Robinson", "Markham", "Manvers", "Hasland", "Elmton", "Basil", "Portland", "Devonshire", "Pearson", "EMU", "SSU", "Staveley", "Community Step Up", "ED - Front Door Admission Avoidance"];
export const HOME_AREAS = ["Amber Valley", "Bolsover", "Chesterfield", "Derby City", "Derbyshire Dales", "Erewash", "High Peak", "North East Derbyshire", "South Derbyshire"];

export const STATUS = {
  preTriage: "Await Care Co Pre-Triage", triage: "Await Triage", closed: "Referral Closed",
  p1: "Sourcing Pathway 1 provision", p2a: "Sourcing Pathway 2a provision", p2b: "Sourcing Pathway 2b provision", p3: "Sourcing Pathway 3 provision",
  socialWorker: "Social Worker Allocation", ooaSocialWorker: "OOA ASC SW Allocation", caseWithAsc: "Case with ASC", chcFunding: "Awaiting CHC funding agreement",
  provisionFound: "Provision found - awaiting discharge date", planned: "Discharge Planned", confirmed: "Discharge Confirmed",
  hospitalDelay: "Hospital Delay - provide update", medicallyFit: "Awaiting Medically Fit", equipment: "Awaiting Equipment", therapy: "Awaiting Therapy or M&H",
  transport: "Transport to be arranged", family: "Patient/Family delay", housing: "Housing Delay", early: "Early Discharge Planning",
  therapyOnly: "Therapy Only - Await D2A Date", businessServices: "Business Services",
} as const;
export const OPEN_STATUSES: string[] = Object.values(STATUS).filter((s) => s !== STATUS.closed);

export const PATHWAYS = ["P1: Return home with new or increased care", "P1: Return home with new or increased care AND therapy", "P1: PVI", "P1 - Therapy Only", "P2a: Community Support Bed (CSB)", "P2a: Short Term Residential", "P2a: PVI", "P2b: Community Hospital", "P2b: Short Term Nursing", "P2b: PVI", "P2: Rehab", "P3: Long Term Residential", "P3: Long Term Nursing", "P3: Awaiting CHC Funding", "Fast Track (CHC only)", "Early Discharge Planning", "P0 - Restart"];
export const INITIAL_DECISIONS = ["P0 - No Service", "P0 - Restart", "P0 - Voluntary community & social enterprise", "P1 - Return home with new or increased package of care", "P1 - Return home with new or increased package of care & Therapy", "P1 - Therapy Only", "P2 - Bed", "P2a - Community Support bed (CSB)", "P2a - Short term residential", "P2b - Community Hospital", "P2b - Short term nursing", "P3 - Long term residential", "P3 - Long term nursing", "P3 - Awaiting CHC funding", "Fast Track (CHC only)", "Early discharge planning", "Social Worker Allocation", "Social Work Allocation P1 tentative", "Social Work Allocation P2 tentative", "Social Work Allocation P3 tentative", "No Recommendation"];
export const DESTINATIONS = ["P0 - Home", "P1 - Home with STS", "P1 - Home with CRT", "P1 - Home with PVI", "P1 - Home with therapy only", "P1 - Home with other", "P2a - Bennerley Fields", "P2a - Perth House", "P2a - Staveley", "P2a - Thomas Fields", "P2 - PVI", "P2b - Alton", "P2b - Butterley", "P2b - Fenton", "P2b - Heanor", "P2b - Okeover", "P2b - Oker", "P3 - Residential placement", "P3 - Nursing placement", "Fast Track", "Non-ideal pathway", "Non-ideal pathway - patient or family choice", "Referral Closed"];
export const NOT_DISCHARGED = "Referral Closed";

export const ACCEPTED = { yes: "YES", no: "NO", declined: "DECLINED", early: "ACCEPTED - for Early Complex Discharge Planning" } as const;

/** Secondary reasons grouped by the main reason, following the List's colour coding. */
const AB = ["Pathway rationale", "Home and social circumstances", "Cognition, capacity and wishes", "Medication", "Continence and nutrition", "Mobility, transfers and moving and handling", "Supervision and falls risk (side room, sensor, call bell, night needs)", "Risk, safeguarding and behaviour", "Supporting document (DIAG, EST/ECB chart, MCA evidence)", "Whole referral (general)"];
export const REASONS: Record<string, string[]> = {
  "A. Information missing": AB,
  "B. Information inconsistent": AB,
  "C. Assessment or review outstanding": ["Therapy", "Medication or insulin review", "Nursing or specialist clinical", "Mental health or psychiatry", "Capacity (MCA)", "Risk or safeguarding", "CHC, Fast Track or funding decision"],
  "D. Pathway or eligibility not agreed": ["Home First not evidenced", "Wrong pathway proposed", "Care arrangement not deliverable (e.g. split family/agency medication support)", "Not hub responsibility (other commissioner or provider)", "Out of area", "CHC or funding route"],
  "E. Hub cannot progress": ["No provider or care package capacity", "Equipment not available", "Funding not confirmed", "Other (specify)"],
  "F. Referral not valid": ["Duplicate referral", "Withdrawn by ward", "Patient deteriorated or no longer suitable", "Discharged by other route", "Deceased"],
};
export const PRIMARY_REASONS = Object.keys(REASONS);

export const BROKERAGE_ROUTES = ["Brokerage", "STS - Short Term Service"];
export const UNIT_DECISIONS = ["ACCEPTED", "REJECTED"];
export const UNIT_MAIN_REASONS = ["Referral Quality", "Capacity", "Dependency"];
export const UNIT_SECONDARY_REASONS = ["Missing cognition information", "Missing medication information", "Missing therapy goals", "Clarity on med fit status", "Clarity on M&H status", "Mobility level needs", "Bariatric needs"];

/** The paper Pre-Triage Aid, as pick lists. */
export const AID = {
  systems: ["DSCR", "SystmOne", "Mosaic", "Other"],
  background: ["Package of care / provider", "Baseline mobility / function", "Equipment / adaptations", "Previous discharge issues", "Safeguarding / housing concerns", "Support network / carers"],
  required: ["Therapy", "Nursing (BMs / warfarin etc.)", "CHC", "MCA / Best interests", "Risk assessment", "Medication information", "Other"],
  risks: ["Frequent admissions", "Falls", "Safeguarding", "Self-neglect", "Carer breakdown", "Housing", "Fire risk", "Cognitive impairment", "Mental health", "End of life", "Other"],
  agencies: ["Housing", "Fire and Rescue", "Safeguarding", "Mental Health", "GP / Primary Care care co-ordinator", "Community Nursing", "Therapy", "Adult Social Care", "Other"],
  options: ["TEC", "Home from Hospital", "Carer support", "Falls support", "Social prescribing", "Community transport", "Other"],
  mdtReasons: ["Complex discharge", "High-risk discharge", "Multiple agencies", "Housing", "Escalation", "Other"],
};
export const OUTCOME = { ready: "Ready for triage", readyWithRisks: "Ready for triage with risks noted", notReady: "Not ready – further information required" } as const;
export const OUTCOMES: string[] = Object.values(OUTCOME);
