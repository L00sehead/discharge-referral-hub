import type { Queue, Referral } from "@/domain/types";
import { queueOf } from "@/domain/workflow";

/** Open referrals with their queue and search text worked out once, so typing in the search box stays fast. */
export interface OpenRow { r: Referral; queue: Queue; name: string; nhs: string; pin: string }

export function openRows(all: Referral[]): OpenRow[] {
  const rows: OpenRow[] = [];
  for (const r of all) {
    const queue = queueOf(r);
    if (queue) rows.push({ r, queue, name: r.name.toLowerCase(), nhs: r.nhsNumber ?? "", pin: r.mosaicPin ?? "" });
  }
  return rows.sort((a, b) => a.r.received - b.r.received);
}
/** Matches a name, an NHS number with or without spaces, or a Mosaic PIN. */
export function matchesSearch(row: OpenRow, text: string): boolean {
  const t = text.trim().toLowerCase();
  if (!t) return true;
  if (row.name.includes(t)) return true;
  const digits = t.replace(/\s/g, "");
  return /^\d+$/.test(digits) && (row.nhs.includes(digits) || row.pin.includes(digits));
}
