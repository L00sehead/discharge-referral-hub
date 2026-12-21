import { STATUS } from "./listChoices";
import type { Actor, Referral } from "./types";
import { findOpenByNhs, nhsNumberValid } from "./workflow";

export interface NewReferralInput { name: string; nhsNumber: string; mosaicPin: string; homeArea: string | null; hospital: string; ward: string; currentWard: string; received: number; nctrDate: number | null; plannedDischarge: number | null; comment: string; separate: boolean }
/** Returns a list of plain-English problems. An empty list means it can be saved. */
export function registerProblems(input: NewReferralInput, all: Referral[], now: number): string[] {
  const p: string[] = [];
  if (!input.name.trim()) p.push("Enter the patient's name.");
  if (!input.hospital) p.push("Choose the referring hospital.");
  if (input.nhsNumber.trim() && !nhsNumberValid(input.nhsNumber)) p.push("That isn't a valid NHS number. Check it against the referral.");
  if (input.mosaicPin.trim() && !/^\d+$/.test(input.mosaicPin.trim())) p.push("The Mosaic PIN should be digits only.");
  if (input.received > now) p.push("The time received can't be in the future.");
  const duplicate = input.nhsNumber.trim() ? findOpenByNhs(all, input.nhsNumber) : undefined;
  if (duplicate && !input.separate) p.push(`${duplicate.name} already has an open referral. Tick the box if this one is separate.`);
  return p;
}
export function registerReferral(input: NewReferralInput, id: number, actor: Actor, now: number): Referral {
  const blank = "Not entered. In the real build, the original document would be linked here.";
  return {
    id, name: input.name.trim(), nhsNumber: input.nhsNumber.replace(/\s/g, "") || null, mosaicPin: input.mosaicPin.trim() || null, homeArea: input.homeArea, hospital: input.hospital, ward: input.ward.trim() || null, currentWard: input.currentWard.trim() || null,
    received: input.received, nctrDate: input.nctrDate, plannedDischarge: input.plannedDischarge, status: STATUS.preTriage, pathway: null, initialDecision: null, acceptedFirstTime: null, primaryReason: null, secondaryReasons: [], askedFor: "", infoRequestedAt: null, infoReceivedAt: null,
    preTriage: null, preTriageBy: null, triagedAt: null, retriagedAt: null, triagedBy: null, secondPractitioner: null, rationale: "", escalated: false, escalationReason: "", allocatedWorker: null, sentToBrokerageAt: null, brokerageRoute: null, provisionConfirmedAt: null, unitDecision: null, unitMainReason: null, unitSecondaryReason: null, actualDischarge: null, destination: null, closedAt: null, pickedUp: null,
    document: { dateOfBirth: "", age: 0, sex: "Female", admitted: 0, admissionReason: blank, history: "", reasonForReferral: input.comment.trim() || blank, baseline: "", now: "", cognition: "", home: "", support: "", risks: [], wishes: "", referrer: "", referrerRole: "", referrerPhone: "" },
    timeline: [{ at: input.received, by: input.hospital, role: "Referrer", kind: "received", text: `Referral received from ${input.hospital}${input.ward.trim() ? `, ${input.ward.trim()}` : ""}.` }, { at: now, by: actor.name, role: actor.role, kind: "note", text: `Referral registered.${input.comment.trim() ? ` ${input.comment.trim()}` : ""}` }],
  };
}
