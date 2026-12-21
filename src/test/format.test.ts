import { describe, expect, it } from "vitest";

import { generateReferrals, HERO_ID } from "@/data/generate";
import { formatNhs } from "@/domain/workflow";
import { dateFieldValue, formatDateTime, fromDateInput, toDateInput } from "@/lib/format";
import { matchesSearch, openRows } from "@/lib/queue-search";

describe("dates", () => {
  it("shows UK format with 24-hour time", () => {
    expect(formatDateTime(new Date(2026, 11, 21, 14, 5).getTime())).toBe("Mon 21 Dec, 14:05");
  });
  it("reads a date input as local midnight", () => {
    expect(fromDateInput("2026-12-21")).toBe(new Date(2026, 11, 21).getTime());
    expect(toDateInput(new Date(2026, 11, 21, 23, 30).getTime())).toBe("2026-12-21");
    expect(fromDateInput("")).toBeNull();
  });
  it("keeps the original time when the date was not changed", () => {
    const original = new Date(2026, 11, 21, 9, 45).getTime();
    expect(dateFieldValue("2026-12-21", original)).toBe(original);
    expect(dateFieldValue("2026-12-22", original)).toBe(new Date(2026, 11, 22).getTime());
  });
});

describe("queue search", () => {
  const rows = openRows(generateReferrals(new Date(2026, 11, 21, 14, 0).getTime()));
  const hero = rows.find((row) => row.r.id === HERO_ID);
  const found = (text: string) => rows.filter((row) => matchesSearch(row, text)).map((row) => row.r.id);

  it("finds a patient by name, whatever the capitals", () => {
    expect(found("edith FAIRBROTHER")).toContain(HERO_ID);
  });
  it("finds an NHS number with or without spaces", () => {
    const nhs = hero?.r.nhsNumber ?? "";
    expect(nhs).toHaveLength(10);
    expect(found(nhs)).toEqual([HERO_ID]);
    expect(found(formatNhs(nhs))).toEqual([HERO_ID]);
  });
  it("only searches open referrals", () => {
    expect(rows.length).toBeGreaterThan(150);
    expect(rows.length).toBeLessThan(260);
  });
});
