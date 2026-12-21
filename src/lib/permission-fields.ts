import type { Queue } from "@/domain/types";

/** Every field an admin can set per role, grouped by the screen it is on. The labels match the labels on the forms. */
export const FIELD_SCREENS = [
  { id: "new", name: "New referral", fields: ["Patient name", "NHS number", "Mosaic PIN", "Home area", "Referring hospital", "Ward", "Current ward if different", "Received", "Medically ready since", "Planned discharge date", "Comment"] },
  { id: "pretriage", name: "Referral: Pre-triage", fields: ["Systems checked", "Background gathered", "Information required", "Risks identified", "Agencies involved", "Community options", "Contacts made", "Locality", "Early MDT needed", "MDT reasons", "Referral outcome", "Main reason it isn't ready", "Secondary reasons", "What do you need from the ward?"] },
  { id: "awaiting", name: "Referral: Awaiting information", fields: ["Note"] },
  { id: "triage", name: "Referral: Triage and Escalated", fields: ["Initial triage decision", "Triaged pathway", "Next status", "Second practitioner", "Rationale"] },
  { id: "asc", name: "Referral: ASC sourcing", fields: ["Status", "Allocated worker", "Current ward", "Date sent to brokerage", "Brokerage route", "Provision confirmed date", "Update"] },
  { id: "p2", name: "Referral: P2 sourcing", fields: ["Status", "Allocated worker", "Current ward", "Unit decision", "Main reason for rejection", "Secondary reason for rejection", "Provision confirmed date", "Update"] },
  { id: "planning", name: "Referral: Discharge planning", fields: ["Status", "Allocated worker", "Current ward", "Planned discharge date", "Update"] },
  { id: "close", name: "Referral: Close the referral", fields: ["Destination", "Actual discharge date", "Closing update"] },
] as const;
export type ScreenId = (typeof FIELD_SCREENS)[number]["id"];
export const fieldKey = (screen: string, label: string) => `${screen}.${label}`;
export const QUEUE_SCREEN: Record<Queue, ScreenId> = { "Pre-triage": "pretriage", "Awaiting information": "awaiting", Triage: "triage", Escalated: "triage", "ASC sourcing": "asc", "P2 sourcing": "p2", "Discharge planning": "planning" };
