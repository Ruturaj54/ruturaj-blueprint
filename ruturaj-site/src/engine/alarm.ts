import type { AppState, Settings } from '@/lib/schema';
import type { WakeLog } from '@/lib/records';
import { addDays, todayISO, istMinutes } from './dates';
import { formatClock, toMinutes } from './clock';
import { programInfo } from './program';
import { slotsFor } from './day-plan';
import { todayWork } from './today-items';
import { executionStreak } from './scoring';

/**
 * The morning alarm, as rules the app and the checks share. He sets up to
 * five times (7:30 to 7:45 by default). From the first one the alarm rings
 * until he solves the sums; once he has, the rest of that morning stay quiet.
 * Opening the app more than an hour after the last alarm rings nothing: the
 * morning has gone and a late ring would only startle.
 */

/** After the last alarm, how long an unsolved morning still rings. */
export const RING_WINDOW = 60;

export interface NextAlarm {
  date: string;
  time: string;
}

const sorted = (settings: Pick<Settings, 'alarmTimes'>): string[] => [...settings.alarmTimes].sort();

/** The alarm ringing at `now`, or null: the latest time already reached, until he solves it or the window closes. */
export function dueAlarm(settings: Pick<Settings, 'alarmTimes'>, wake: Record<string, WakeLog>, now: Date = new Date()): string | null {
  const times = sorted(settings);
  const first = times[0];
  const last = times[times.length - 1];
  if (!first || !last || wake[todayISO(now)]) return null;
  const m = istMinutes(now);
  if (m < toMinutes(first) || m > toMinutes(last) + RING_WINDOW) return null;
  return times.filter((t) => toMinutes(t) <= m).pop() ?? null;
}

/** The next alarm still to come: today's if this morning is not over, else tomorrow's first. */
export function nextAlarm(settings: Pick<Settings, 'alarmTimes'>, wake: Record<string, WakeLog>, now: Date = new Date()): NextAlarm | null {
  const times = sorted(settings);
  if (!times.length) return null;
  const today = todayISO(now);
  const m = istMinutes(now);
  // Before 04:00 the mission day is still yesterday, so the morning ahead is "tomorrow" either way.
  const ahead = wake[today] || m < 4 * 60 ? undefined : times.find((t) => toMinutes(t) > m);
  return ahead ? { date: today, time: ahead } : { date: addDays(today, 1), time: times[0] as string };
}

/** Minutes from `now` until the alarm, for "rings in 7 h 20 min". */
export function minutesUntil(alarm: NextAlarm, now: Date = new Date()): number {
  const m = istMinutes(now);
  const target = toMinutes(alarm.time);
  const sameCalendarDay = alarm.date === todayISO(now) || m < 4 * 60;
  return sameCalendarDay ? Math.max(0, target - m) : 1440 - m + target;
}

/* ---------- the sums ------------------------------------------------------------- */

export interface Puzzle {
  text: string;
  answer: number;
}

/** One sum a sleepy brain can do but not skip: two-digit plus or minus, or a times table. */
export function makePuzzle(rand: () => number = Math.random): Puzzle {
  const int = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
  const kind = int(0, 2);
  if (kind === 0) {
    const a = int(12, 69);
    const b = int(12, 29);
    return { text: `${a} + ${b}`, answer: a + b };
  }
  if (kind === 1) {
    const a = int(41, 98);
    const b = int(12, a - 11);
    return { text: `${a} − ${b}`, answer: a - b };
  }
  const a = int(3, 9);
  const b = int(6, 14);
  return { text: `${a} × ${b}`, answer: a * b };
}

/* ---------- what he hears ---------------------------------------------------------- */

/** Our own lines, no quotes from anyone: short enough to hear once and remember. */
const WAKE_CLOSERS = [
  'You did the hardest part already. You got up.',
  'This is how the switch gets built: one morning at a time.',
  'Up on time. The people moving ahead start exactly like this.',
  'Water, shoes, out the door. Go.',
  'Same promise as yesterday. Keep it.',
];

const dayIndex = (date: string): number => Number(date.replace(/-/g, '')) % WAKE_CLOSERS.length;

/** A title as it should sound: "Python Fundamentals Part 3 (6)" without the module number. */
const spoken = (title: string): string => title.replace(/\s*\(\d+\)\s*$/, '');

/** The line he hears when he taps "I've woken up": the real day, nothing invented. */
export function wakeLine(state: AppState, date: string, at: string): string {
  const name = state.settings.name || 'Ruturaj';
  const info = programInfo(state, date);
  const slots = slotsFor(state, date);
  const run = slots.find((s) => s.kind === 'move');
  const block1 = slots.find((s) => s.kind === 'study' && s.capacity > 0 && s.study !== 'office');
  const first = todayWork(state, date).items.find((i) => i.kind !== 'recall');
  const day = info.started && !info.upcoming ? `Day ${info.day}. ` : '';
  const streak = info.started && !info.upcoming ? executionStreak(state, date) : 0;
  const parts = [
    `Good morning, ${name}. You're up at ${formatClock(at)}.`,
    `${day}${run ? `Run at ${formatClock(run.start)}` : 'Move first'}${block1 ? `, then block one at ${formatClock(block1.start)}` : ''}${first ? `: ${spoken(first.title)}` : ''}.`,
    streak >= 2 ? `${streak} days in a row. Make it ${streak + 1}.` : '',
    WAKE_CLOSERS[dayIndex(date)] ?? '',
  ];
  return parts.filter(Boolean).join(' ');
}

/** The line at the start of block one, when the app is open. */
export function bellLine(state: AppState, date: string): string | null {
  const slots = slotsFor(state, date);
  const block1 = slots.find((s) => s.kind === 'study' && s.capacity > 0 && s.study !== 'office');
  if (!block1) return null;
  const first = todayWork(state, date).items.find((i) => i.kind !== 'recall');
  return `It's ${formatClock(block1.start)}. Block one${first ? `: ${spoken(first.title)}` : ''}. Phone in the other room. Let's go.`;
}

/** Records the morning: when he solved it, which alarm rang, how many sums. */
export function logWake(draft: AppState, date: string, at: string, alarm: string, puzzles: number): void {
  draft.wake[date] = { at, alarm, puzzles };
}
