/**
 * Calendar-date utilities.
 *
 * All session dates are local calendar dates ("YYYY-MM-DD"). Every computation
 * constructs local Date objects (year, month, day) and NEVER uses
 * Date.toISOString() or Date.parse() on date-only strings, which would
 * introduce UTC timezone shifts.
 */

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

export interface CalendarDate {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
}

/** Strictly validates and parses a YYYY-MM-DD local calendar date. */
export function parseISODate(value: string): CalendarDate | null {
  const match = ISO_DATE_RE.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const candidate = new Date(year, month - 1, day, 12);
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

/** Formats a local Date object as YYYY-MM-DD using local calendar components. */
export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Returns today's local calendar date. */
export function todayISO(now: Date = new Date()): string {
  return toISODate(now);
}

/** Constructs a local Date at noon for a valid ISO date (DST-safe). */
export function localNoon(iso: string): Date | null {
  const parts = parseISODate(iso);
  if (!parts) return null;
  return new Date(parts.year, parts.month - 1, parts.day, 12, 0, 0, 0);
}

/** Adds a whole number of days to an ISO date using local calendar arithmetic. */
export function addDaysISO(iso: string, deltaDays: number): string {
  const parts = parseISODate(iso);
  if (!parts) throw new Error(`Invalid ISO date: ${iso}`);
  return toISODate(new Date(parts.year, parts.month - 1, parts.day + deltaDays, 12));
}

/** Returns whole days from `fromISO` to `toISO` (positive when toISO is later). */
export function daysBetweenISO(fromISO: string, toISO: string): number {
  const from = localNoon(fromISO);
  const to = localNoon(toISO);
  if (!from || !to) throw new Error('Invalid ISO date in daysBetweenISO');
  return Math.round((to.getTime() - from.getTime()) / MS_PER_DAY);
}

/** Lexicographic comparison for valid YYYY-MM-DD strings. */
export function compareISO(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/**
 * The reporting window: today plus the six preceding days = 7 dates.
 * Returned in chronological order (oldest first).
 */
export function lastSevenDates(today: string): string[] {
  return Array.from({ length: 7 }, (_, index) => addDaysISO(today, index - 6));
}

/** The seven days immediately preceding the last-seven-days window. */
export function previousSevenDates(today: string): string[] {
  return Array.from({ length: 7 }, (_, index) => addDaysISO(today, index - 13));
}

export function isWithinLastSevenDays(iso: string, today: string): boolean {
  const diff = daysBetweenISO(iso, today);
  return diff >= 0 && diff <= 6;
}

/** e.g. "Fri" for a short axis label. */
export function formatShortWeekday(iso: string): string {
  const date = localNoon(iso);
  if (!date) return iso;
  return new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(date);
}

/** e.g. "Thu, Dec 24, 2026". */
export function formatLongDate(iso: string): string {
  const date = localNoon(iso);
  if (!date) return iso;
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

/** e.g. "Dec 24" for compact history rows. */
export function formatCompactDate(iso: string): string {
  const date = localNoon(iso);
  if (!date) return iso;
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date);
}

/** e.g. "Dec 24, 2026" for filter labels. */
export function formatMediumDate(iso: string): string {
  const date = localNoon(iso);
  if (!date) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}
