import { FEMALE, SURNAMES } from "@/data/people";
import { STATUS } from "@/domain/listChoices";
import type { Referral } from "@/domain/types";
import { nhsNumberValid } from "@/domain/workflow";

/** Helpers for the "Try an example" buttons on the New referral page. */

/** A valid NHS number starting 999 that no referral in the demo uses. */
export function unusedNhsNumber(all: Referral[]): string {
  const used = new Set(all.map((r) => r.nhsNumber));
  for (let base = 999_900_000; base <= 999_999_999; base++) {
    for (let check = 0; check < 10; check++) {
      const n = `${base}${check}`;
      if (nhsNumberValid(n) && !used.has(n)) return n;
    }
  }
  return "";
}
/** The same number with two neighbouring digits swapped, so that it fails the check. */
export function mistype(nhs: string): string {
  for (let i = nhs.length - 2; i >= 3; i--) {
    const swapped = `${nhs.slice(0, i)}${nhs[i + 1] ?? ""}${nhs[i] ?? ""}${nhs.slice(i + 2)}`;
    if (swapped !== nhs && !nhsNumberValid(swapped)) return swapped;
  }
  return nhs;
}
/** A name from the demo's invented name lists that no referral uses. */
export function unusedName(all: Referral[]): string {
  const used = new Set(all.map((r) => r.name));
  for (const surname of SURNAMES) for (const first of FEMALE) if (!used.has(`${first} ${surname}`)) return `${first} ${surname}`;
  return "";
}
export const firstOpenWithNhs = (all: Referral[]): Referral | undefined => all.find((r) => r.status !== STATUS.closed && r.nhsNumber !== null && nhsNumberValid(r.nhsNumber));
