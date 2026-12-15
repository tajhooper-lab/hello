// Dates are stored as local "YYYY-MM-DD" keys so a task stays on the same
// calendar day regardless of time zone, and keys sort correctly as strings.

const pad = (n: number) => String(n).padStart(2, "0");

export function toKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function todayKey(): string {
  return toKey(new Date());
}

export function isValidKey(key: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  return toKey(fromKey(key)) === key; // rejects e.g. 2026-02-31
}

export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function addMonths(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

/** Whole days from today to `key` (negative = past). */
function daysFromToday(key: string): number {
  const today = fromKey(todayKey());
  return Math.round((fromKey(key).getTime() - today.getTime()) / 86_400_000);
}

function relativeName(key: string): string | null {
  switch (daysFromToday(key)) {
    case 0:
      return "Today";
    case 1:
      return "Tomorrow";
    case -1:
      return "Yesterday";
    default:
      return null;
  }
}

function withYearIfNeeded(key: string, opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormatOptions {
  return fromKey(key).getFullYear() === new Date().getFullYear() ? opts : { ...opts, year: "numeric" };
}

/** Compact label for a task row, e.g. "Tomorrow" or "18 Dec". */
export function formatShort(key: string): string {
  return (
    relativeName(key) ??
    fromKey(key).toLocaleDateString(undefined, withYearIfNeeded(key, { day: "numeric", month: "short" }))
  );
}

/** Full heading, e.g. "Tomorrow · Wednesday 16 December". */
export function formatHeading(key: string): string {
  const full = fromKey(key).toLocaleDateString(
    undefined,
    withYearIfNeeded(key, { weekday: "long", day: "numeric", month: "long" }),
  );
  const rel = relativeName(key);
  return rel ? `${rel} · ${full}` : full;
}
