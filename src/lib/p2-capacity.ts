/** Synthetic community-bed examples, not records from MS Lists or real providers. */
export const COMMUNITY_BEDS = [
  { unit: "Meadow community unit", area: "Demo area A", occupied: 16, available: 4, unavailable: 0, note: "Beds available" },
  { unit: "Brookside community unit", area: "Demo area A", occupied: 14, available: 2, unavailable: 2, note: "Two beds temporarily unavailable" },
  { unit: "Willow community unit", area: "Demo area B", occupied: 12, available: 0, unavailable: 0, note: "No beds available" },
  { unit: "Orchard community unit", area: "Demo area B", occupied: 15, available: 5, unavailable: 0, note: "Beds available" },
  { unit: "Hillside community unit", area: "Demo area C", occupied: 10, available: 3, unavailable: 3, note: "Three beds temporarily unavailable" },
  { unit: "Riverside community unit", area: "Demo area C", occupied: 11, available: 2, unavailable: 1, note: "One bed temporarily unavailable" },
] as const;

type BedCounts = { occupied: number; available: number; unavailable: number };

export function capacityTotals(units: readonly BedCounts[]) {
  const totals = units.reduce((sum, unit) => ({
    occupied: sum.occupied + unit.occupied,
    available: sum.available + unit.available,
    unavailable: sum.unavailable + unit.unavailable,
  }), { occupied: 0, available: 0, unavailable: 0 });
  return { ...totals, total: totals.occupied + totals.available + totals.unavailable };
}