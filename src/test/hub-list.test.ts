import { describe, expect, it } from "vitest";

import { HERO_ID } from "@/data/generate";
import { seedReferrals } from "@/data/hubList";
import { incomingReferrals } from "@/data/incoming";
import { OPEN_STATUSES, STATUS } from "@/domain/listChoices";
import { registerProblems } from "@/domain/register";
import { queueOf } from "@/domain/workflow";
import { firstOpenWithNhs } from "@/lib/examples";

const now = new Date(2026, 11, 22, 14, 5).getTime();
const all = seedReferrals(now), list = all.filter((r) => r.name.startsWith("Dummy Patient"));

describe("the hub List extract", () => {
  it("loads all 476 rows, each with its own id and a status the app knows", () => {
    expect(list).toHaveLength(476);
    expect(new Set(all.map((r) => r.id)).size).toBe(all.length);
    expect(list.every((r) => r.status === STATUS.closed || OPEN_STATUSES.includes(r.status))).toBe(true);
  });
  it("keeps the first row as the List has it, with spelling matched to the pick lists", () => {
    const first = list.find((r) => r.name === "Dummy Patient 0001");
    expect(first).toMatchObject({ nhsNumber: "9000000018", hospital: "DCHS Community Hospital", ward: "Alton ward", pathway: "P3: Long Term Nursing", initialDecision: "P3 - Long term nursing", destination: "P1 - Home with PVI" });
    expect(list.find((r) => r.name === "Dummy Patient 0003")).toMatchObject({ homeArea: "Amber Valley", primaryReason: "A. Information missing", secondaryReasons: ["Cognition, capacity and wishes"] });
  });
  it("shows anyone with an actual discharge date as Discharge Confirmed unless the List has them closed", () => {
    const left = list.filter((r) => r.actualDischarge !== null);
    expect(left).toHaveLength(200);
    expect(left.every((r) => r.status === STATUS.confirmed || r.status === STATUS.closed)).toBe(true);
    expect(left.filter((r) => r.status === STATUS.confirmed)).toHaveLength(199);
    expect(list.filter((r) => r.status === STATUS.closed)).toHaveLength(65);
    expect(list.filter((r) => queueOf(r) === "Pre-triage")).toHaveLength(1);
  });
  it("puts no event in the future", () => {
    expect(list.every((r) => r.timeline.every((e) => e.at <= now))).toBe(true);
  });
  it("still has the walkthrough's patient and someone for the duplicate checks to find", () => {
    expect(all.some((r) => r.id === HERO_ID)).toBe(true);
    expect(incomingReferrals(all, now).some((i) => i.key === "duplicate")).toBe(true);
    const open = firstOpenWithNhs(all);
    expect(registerProblems({ name: open?.name ?? "", nhsNumber: open?.nhsNumber ?? "", mosaicPin: "", homeArea: null, hospital: "Royal Derby", ward: "", currentWard: "", received: now, nctrDate: null, plannedDischarge: null, comment: "", separate: false }, all, now)).toEqual([`${open?.name} already has an open referral. Tick the box if this one is separate.`]);
  });
});
