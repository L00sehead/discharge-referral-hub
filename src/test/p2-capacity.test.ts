import { describe, expect, it } from "vitest";
import { capacityTotals, delayReasons, NO_UNIT, p2People, stateOf, unitSummaries, unitType, withUnit } from "@/lib/p2-capacity";

const now = new Date(2026, 11, 22, 14, 5).getTime();
const people = p2People(now);

describe("P2 capacity from the tracker", () => {
  it("puts each person in one place: in a bed once admitted, due in once a unit has accepted, otherwise waiting", () => {
    expect(stateOf({ name: "A", unit: "Alton Ward", admitted: -3 })).toBe("In a bed");
    expect(stateOf({ name: "B", unit: "Alton Ward", planned: 1 })).toBe("Due in");
    expect(stateOf({ name: "C", firstUnit: "Staveley" })).toBe("Waiting");
  });
  it("matches the tracker's totals", () => {
    expect(capacityTotals(people)).toEqual({ inBed: 216, dueIn: 20, waiting: 23, ready: 51, booked: 8 });
  });
  it("adds up by unit, with P2a and P2b read from the destination list", () => {
    const units = unitSummaries(people, now);
    expect(units.reduce((n, u) => n + u.inBed, 0)).toBe(216);
    expect(units.reduce((n, u) => n + u.dueIn, 0)).toBe(20);
    expect(units.find((u) => u.unit === "Bennerley Fields")).toMatchObject({ type: "P2a", inBed: 39 });
    expect(unitType("Butterley Ward")).toBe("P2b");
    expect(units.at(-1)?.unit).toBe(NO_UNIT);
  });
  it("leaves out people admitted with no unit recorded, so no unit row is shown for them", () => {
    const shown = withUnit(people);
    expect(people.length - shown.length).toBe(47);
    expect(capacityTotals(shown)).toMatchObject({ inBed: 169, dueIn: 20, waiting: 23 });
    const units = unitSummaries(shown, now);
    expect(units.some((u) => u.unit === NO_UNIT)).toBe(false);
    expect(units.reduce((n, u) => n + u.inBed, 0)).toBe(169);
  });
  it("counts a delay reason for everyone who is ready to leave", () => {
    expect(delayReasons(people).reduce((n, r) => n + r.count, 0)).toBe(51);
  });
});
