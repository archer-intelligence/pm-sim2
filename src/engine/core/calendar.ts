// Calendar: week ↔ date and the House sitting pattern. Ported from v1.
// Dates are ISO strings handled in UTC only (never the local clock), so the engine stays pure.

export function parseIso(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d);
}

export function toIso(ms: number): string {
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const DAY = 86_400_000;

export const addDays = (iso: string, days: number): string => toIso(parseIso(iso) + days * DAY);

/** Monday of game week `week`, as ISO. */
export const weekMonday = (startIso: string, week: number): string => addDays(startIso, week * 7);

/** Whole weeks from start Monday to the week containing `iso`. */
export function weeksBetween(startIso: string, iso: string): number {
  return Math.floor((parseIso(iso) - parseIso(startIso)) / (7 * DAY));
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function formatDate(iso: string, style: 'long' | 'short' | 'month' = 'long'): string {
  const dt = new Date(parseIso(iso));
  const d = dt.getUTCDate();
  const m = dt.getUTCMonth();
  const y = dt.getUTCFullYear();
  if (style === 'short') return `${d} ${MONTHS_SHORT[m]}`;
  if (style === 'month') return `${MONTHS[m]} ${y}`;
  return `${d} ${MONTHS[m]} ${y}`;
}

export const dayName = (day: number): string => DAYS[day] ?? '';
export const monthOf = (iso: string): number => new Date(parseIso(iso)).getUTCMonth() + 1;
export const yearOf = (iso: string): number => new Date(parseIso(iso)).getUTCFullYear();

/** nth Monday (1-based) of a month, as ISO. */
export function nthMonday(year: number, month: number, n: number): string {
  const first = Date.UTC(year, month - 1, 1);
  const dow = (new Date(first).getUTCDay() + 6) % 7; // 0 = Monday
  const offset = (7 - dow) % 7;
  return toIso(first + (offset + (n - 1) * 7) * DAY);
}

function lastMonday(year: number, month: number): string {
  const last = Date.UTC(year, month, 0);
  const dow = (new Date(last).getUTCDay() + 6) % 7;
  return toIso(last - dow * DAY);
}

/** Easter Sunday (Gregorian, anonymous algorithm). */
export function easter(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return toIso(Date.UTC(year, month - 1, day));
}

/** Victoria Day: the Monday before 25 May. */
function victoriaDay(year: number): string {
  const may24 = Date.UTC(year, 4, 24);
  const dow = (new Date(may24).getUTCDay() + 6) % 7;
  return toIso(may24 - dow * DAY);
}

const sittingCache = new Map<number, Set<string>>();

/**
 * Sitting weeks for a calendar year, following the Standing Order 28(2) pattern:
 * spring sitting from the last Monday of January to mid-June, fall sitting from the week after
 * Labour Day to mid-December, with constituency weeks for Family Day, March break, Easter,
 * Victoria Day, Thanksgiving and Remembrance Day. About 27 weeks a year.
 *
 * Changed from v1: the House sits in the week before Easter, because the supply period ends on
 * March 26 and the estimates have to be voted by then, and March has one break week, not two.
 * The House's published 2027 calendar has NOT been checked against this (see PROGRESS.md).
 */
export function sittingWeeks(year: number): Set<string> {
  const cached = sittingCache.get(year);
  if (cached) return cached;
  const weeks = new Set<string>();
  const breaks = new Set<string>();
  breaks.add(nthMonday(year, 2, 3)); // Family Day week
  breaks.add(nthMonday(year, 3, 3)); // March break
  const easterMonday = addDays(easter(year), 1);
  breaks.add(addDays(easterMonday, 7)); // second Easter week
  breaks.add(easterMonday); // Easter Monday week
  breaks.add(victoriaDay(year));
  breaks.add(nthMonday(year, 10, 2)); // Thanksgiving
  const nov11 = Date.UTC(year, 10, 11);
  breaks.add(toIso(nov11 - ((new Date(nov11).getUTCDay() + 6) % 7) * DAY)); // Remembrance Day week

  for (let w = parseIso(lastMonday(year, 1)); w <= Date.UTC(year, 5, 17); w += 7 * DAY) {
    const iso = toIso(w);
    if (!breaks.has(iso)) weeks.add(iso);
  }
  const labourDay = nthMonday(year, 9, 1);
  for (let w = parseIso(addDays(labourDay, 7)); w <= Date.UTC(year, 11, 10); w += 7 * DAY) {
    const iso = toIso(w);
    if (!breaks.has(iso)) weeks.add(iso);
  }
  sittingCache.set(year, weeks);
  return weeks;
}

export const isSittingWeek = (mondayIso: string): boolean => sittingWeeks(yearOf(mondayIso)).has(mondayIso);
