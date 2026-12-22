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
    expect(capacityTotals(people)).toMatchObject({ inBed: 216, dueIn: 20, waiting: 23, ready: 51, booked: 8 });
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
  it("uses the team's bed numbers: 197 open with Fenton flexed from 8 to 10, and free beds are beds less people in a bed", () => {
    const shown = withUnit(people), units = unitSummaries(shown, now);
    expect(units.find((u) => u.unit === "Bennerley Fields")).toMatchObject({ beds: 40, free: 1 });
    expect(units.find((u) => u.unit === "Fenton Ward")).toMatchObject({ beds: 10, usualBeds: 8, inBed: 6, free: 4 });
    expect(units.map((u) => u.beds)).toEqual([40, 24, 32, 19, 12, 16, 10, 16, 16, 12]);
    expect(capacityTotals(shown)).toMatchObject({ beds: 197, free: 28 });
  });
  it("counts a delay reason for everyone who is ready to leave", () => {
    expect(delayReasons(people).reduce((n, r) => n + r.count, 0)).toBe(51);
  });
});
