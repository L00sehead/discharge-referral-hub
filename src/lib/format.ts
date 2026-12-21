/** Display helpers. Dates are epoch milliseconds and are always shown and read in local time. */
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
const two = (n: number) => String(n).padStart(2, "0");

/** "Mon 21 Dec" */
export function formatDate(ms: number): string {
  const d = new Date(ms);
  return `${DAYS[d.getDay()] ?? ""} ${d.getDate()} ${MONTHS[d.getMonth()] ?? ""}`;
}
/** "Mon 21 Dec, 14:05" */
export function formatDateTime(ms: number): string {
  const d = new Date(ms);
  return `${formatDate(ms)}, ${two(d.getHours())}:${two(d.getMinutes())}`;
}
/** Value for a date input, in local time. */
export function toDateInput(ms: number | null): string {
  if (ms === null) return "";
  const d = new Date(ms);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
/** Local midnight for a date input value, or null when it is blank. */
export function fromDateInput(value: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
}
/** 24-hour time, e.g. "14:05". */
export function formatTime(ms: number): string {
  const d = new Date(ms);
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
}
/** Value for a date-and-time input, in local time. */
export function toDateTimeInput(ms: number): string {
  const d = new Date(ms);
  return `${toDateInput(ms)}T${two(d.getHours())}:${two(d.getMinutes())}`;
}
/** Local time for a date-and-time input value, or null when it is blank. */
export function fromDateTimeInput(value: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5])).getTime();
}
/** Keeps the original time of day when the date shown in the form wasn't changed. */
export function dateFieldValue(value: string, original: number | null): number | null {
  if (original !== null && value === toDateInput(original)) return original;
  return fromDateInput(value);
}
/** "1942-03-12" becomes "12 Mar 1942". */
export function formatDob(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1] ?? ""} ${m[1] ?? ""}`;
}
export const errorMessage = (e: unknown): string => (e instanceof Error && e.message ? e.message : "That didn't work. Please try again.");
