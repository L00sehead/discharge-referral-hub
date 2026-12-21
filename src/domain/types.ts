/** Types for the Care Transfer Hub demo. Dates are epoch milliseconds. */
export const ROLES = ["Admin", "Care coordinator", "Band 6 practitioner", "ASC representative", "Shift lead", "ASC sourcing", "P2 sourcing"] as const;
export type Role = (typeof ROLES)[number];

export const QUEUES = ["Pre-triage", "Awaiting information", "Triage", "Escalated", "ASC sourcing", "P2 sourcing", "Discharge planning"] as const;
export type Queue = (typeof QUEUES)[number];

export type EventKind = "received" | "pretriage" | "info" | "triage" | "escalation" | "sourcing" | "closure" | "note";
export interface TimelineEvent { at: number; by: string; role: Role | "Referrer" | "Automation"; kind: EventKind; text: string }

/** What the referral document says. In the real build this is a linked file, not columns on the List. */
export interface ReferralDocument {
  dateOfBirth: string; age: number; sex: "Female" | "Male"; admitted: number;
  admissionReason: string; history: string; reasonForReferral: string; baseline: string; now: string;
  cognition: string; home: string; support: string; risks: string[]; wishes: string;
  referrer: string; referrerRole: string; referrerPhone: string;
}
export interface PreTriageAid {
  systems: string[]; background: string[]; required: string[]; risks: string[]; agencies: string[]; options: string[];
  contacts: string; locality: string; earlyMdt: boolean; mdtReasons: string[]; outcome: string;
}
export interface Holder { name: string; role: Role; at: number }
export interface Actor { name: string; role: Role }

export interface Referral {
  id: number; name: string; nhsNumber: string | null; mosaicPin: string | null; homeArea: string | null;
  hospital: string; ward: string | null; currentWard: string | null;
  received: number; nctrDate: number | null; plannedDischarge: number | null;
  status: string; pathway: string | null; initialDecision: string | null;
  acceptedFirstTime: string | null; primaryReason: string | null; secondaryReasons: string[]; askedFor: string;
  infoRequestedAt: number | null; infoReceivedAt: number | null;
  preTriage: PreTriageAid | null; preTriageBy: string | null;
  triagedAt: number | null; retriagedAt: number | null; triagedBy: string | null; secondPractitioner: string | null; rationale: string;
  escalated: boolean; escalationReason: string;
  allocatedWorker: string | null; sentToBrokerageAt: number | null; brokerageRoute: string | null; provisionConfirmedAt: number | null;
  unitDecision: string | null; unitMainReason: string | null; unitSecondaryReason: string | null;
  actualDischarge: number | null; destination: string | null; closedAt: number | null;
  pickedUp: Holder | null; document: ReferralDocument; timeline: TimelineEvent[];
}
