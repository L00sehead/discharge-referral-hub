import { describe, expect, it } from "vitest";
import { capacityTotals, COMMUNITY_BEDS } from "@/lib/p2-capacity";

describe("Community bed capacity", () => {
  it("counts occupied, available and unavailable beds in the total", () => {
    expect(capacityTotals([{ occupied: 4, available: 2, unavailable: 1 }, { occupied: 3, available: 1, unavailable: 2 }]))
      .toEqual({ occupied: 7, available: 3, unavailable: 3, total: 13 });
  });

  it("shows consistent synthetic totals", () => {
    expect(capacityTotals(COMMUNITY_BEDS)).toEqual({ occupied: 78, available: 16, unavailable: 6, total: 100 });
  });

  it("returns zero when there are no units", () => {
    expect(capacityTotals([])).toEqual({ occupied: 0, available: 0, unavailable: 0, total: 0 });
  });
});