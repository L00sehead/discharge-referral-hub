import { describe, expect, it } from "vitest";

import { generateReferrals } from "@/data/generate";
import { registerProblems, type NewReferralInput } from "@/domain/register";
import { nhsNumberValid } from "@/domain/workflow";
import { firstOpenWithNhs, mistype, unusedName, unusedNhsNumber } from "@/lib/examples";

const now = new Date(2026, 11, 21, 14, 5).getTime();
const all = generateReferrals(now);
const input = (name: string, nhsNumber: string): NewReferralInput => ({ name, nhsNumber, mosaicPin: "", homeArea: null, hospital: "Royal Derby", ward: "", currentWard: "", received: now, nctrDate: null, plannedDischarge: null, comment: "", separate: false });

describe("Try an example", () => {
  it("a new patient has an unused name and a valid, unused NHS number starting 999, received now", () => {
    const nhs = unusedNhsNumber(all), name = unusedName(all);
    expect(nhs.startsWith("999")).toBe(true);
    expect(nhsNumberValid(nhs)).toBe(true);
    expect(all.some((r) => r.nhsNumber === nhs || r.name === name)).toBe(false);
    expect(registerProblems(input(name, nhs), all, now)).toEqual([]);
  });
  it("a duplicate is caught", () => {
    const open = firstOpenWithNhs(all);
    expect(open).toBeDefined();
    expect(registerProblems(input(open?.name ?? "", open?.nhsNumber ?? ""), all, now)).toEqual([`${open?.name} already has an open referral. Tick the box if this one is separate.`]);
  });
  it("a mistyped NHS number is caught", () => {
    const wrong = mistype(unusedNhsNumber(all));
    expect(nhsNumberValid(wrong)).toBe(false);
    expect(registerProblems(input("Anyone", wrong), all, now)).toEqual(["That isn't a valid NHS number. Check it against the referral."]);
  });
});
