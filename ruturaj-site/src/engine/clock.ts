import { DAY_START_HOUR } from './dates';

/**
 * Wall-clock arithmetic on "HH:MM" strings, shared by the timetable, the day
 * editor and the focus timer. Split out of schedule.ts (which re-exports the
 * public helpers) to keep both files readable.
 */

export const HHMM = /^\d{1,2}:\d{2}$/;

export const toMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

export const toHHMM = (minutes: number): string => {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** Minutes from `a` forward to `b` round the clock, 0–1439. */
export const forwardMinutes = (a: string, b: string): number => (((toMinutes(b) - toMinutes(a)) % 1440) + 1440) % 1440;

/** Handles blocks that cross midnight, e.g. 23:30 → 01:00. */
export function blockMinutes(start: string, end: string): number {
  const a = toMinutes(start);
  const b = toMinutes(end);
  if (b === a) return 0;
  if (b > a) return b - a;
  // Crossing midnight (23:30 -> 01:00, sleep). An inverted pair from a bad
  // setting (20:30 -> 20:00) would read as 23.5 h, so over 14 h counts as empty.
  const wrapped = 24 * 60 - a + b;
  return wrapped > 14 * 60 ? 0 : wrapped;
}

/** Minutes on the mission day's own clock: 01:00 sorts after 23:00. */
export function dayClock(hhmm: string): number {
  const m = toMinutes(hhmm);
  return m < DAY_START_HOUR * 60 ? m + 1440 : m;
}

/** "17:30" as "5:30 PM", the way he reads a clock: midnight is "12:00 AM", noon "12:00 PM". */
export function formatClock(hhmm: string): string {
  if (!HHMM.test(hhmm)) return hhmm;
  const total = toMinutes(hhmm) % 1440;
  const h = Math.floor(total / 60);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(total % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** "5:30–7:30 PM", or "11:45 PM – 12:00 AM" when the two sit either side of noon or midnight. */
export function formatClockRange(start: string, end: string): string {
  const a = formatClock(start);
  const b = formatClock(end);
  const [ta, pa] = a.split(' ');
  const [tb, pb] = b.split(' ');
  return pa === pb ? `${ta}–${tb} ${pb}` : `${a} – ${b}`;
}

export function formatRange(slot: { start: string; end: string }): string {
  return formatClockRange(slot.start, slot.end);
}

export function formatHM(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
