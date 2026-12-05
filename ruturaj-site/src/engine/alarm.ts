import type { AppState, Settings } from '@/lib/schema';
import type { WakeLog } from '@/lib/records';
import { addDays, istDateISO, istClock, isWeekend } from './dates';
import { formatClock, toMinutes, dayClock } from './clock';
import { programInfo } from './program';
import { slotsFor } from './day-plan';
import { todayWork } from './today-items';
import { executionStreak } from './scoring';

/**
 * The alarm, as rules the app and the checks share. He sets any times he
 * likes (7:30 to 7:45 AM by default) and can add a one-off "in 20 minutes".
 * Each alarm rings from its time until he solves the sums, for up to an
 * hour; once he solves one, every other alarm from that one to an hour
 * after he got up stays quiet (the 7:35, 7:40 and 7:45 backups). Dates are
 * IST calendar dates: an alarm belongs to the day it rings on.
 *
 * On Saturday and Sunday every morning alarm moves later by as much as his
 * weekend wake-up is later (7:30 to 7:45 become 8:45 to 9:00 with a 9:00 AM
 * weekend): the timetable gives him that sleep, so the alarm must not take it.
 */

export type AlarmSettings = Pick<Settings, 'alarmTimes'> & Partial<Pick<Settings, 'wakeTime' | 'weekendWakeTime'>>;

/** How long an unsolved alarm keeps ringing, and how long a solved one keeps the next ones quiet. */
export const RING_WINDOW = 60;

/** One ring: the calendar date and the "HH:MM" it rings at. */
export interface AlarmAt {
  date: string;
  time: string;
}

/** The moment an alarm rings, in milliseconds. */
export const alarmMs = (a: AlarmAt): number => Date.parse(`${a.date}T${a.time}:00+05:30`);

/** Minutes the weekend morning alarms move later: the gap between the two wake-ups, never earlier. */
export function weekendShift(settings: AlarmSettings): number {
  if (!settings.wakeTime || !settings.weekendWakeTime) return 0;
  return Math.max(0, toMinutes(settings.weekendWakeTime) - toMinutes(settings.wakeTime));
}

const hhmm = (m: number): string => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** The daily alarm times as they ring on this date: morning ones later at the weekend. */
export function alarmTimesOn(settings: AlarmSettings, date: string): string[] {
  const shift = isWeekend(date) ? weekendShift(settings) : 0;
  const times = settings.alarmTimes.map((t) => (shift && toMinutes(t) < 12 * 60 ? hhmm(Math.min(toMinutes(t) + shift, 12 * 60 - 1)) : t));
  return [...new Set(times)].sort();
}

/** Every ring from yesterday to tomorrow for these daily times, plus one-offs, oldest first. */
function occurrences(settings: AlarmSettings, now: Date, extra: readonly AlarmAt[]): AlarmAt[] {
  const today = istDateISO(now);
  const daily = [addDays(today, -1), today, addDays(today, 1)].flatMap((date) => alarmTimesOn(settings, date).map((time) => ({ date, time })));
  return [...daily, ...extra].sort((a, b) => alarmMs(a) - alarmMs(b));
}

/** True when a solved alarm covers this one: from that alarm's time to an hour after he got up. */
export function handled(a: AlarmAt, wake: Record<string, WakeLog[]>): boolean {
  const t = toMinutes(a.time);
  return (wake[a.date] ?? []).some((w) => {
    const from = toMinutes(w.alarm);
    const up = toMinutes(w.at) + (toMinutes(w.at) < from ? 1440 : 0);
    return from <= t && t <= up + RING_WINDOW;
  });
}

/** The alarm ringing at `now`: the latest one reached in the last hour that he has not solved. */
export function dueAlarm(
  settings: AlarmSettings,
  wake: Record<string, WakeLog[]>,
  now: Date = new Date(),
  extra: readonly AlarmAt[] = [],
): AlarmAt | null {
  const ms = now.getTime();
  const ringing = occurrences(settings, now, extra).filter((a) => {
    const at = alarmMs(a);
    return at <= ms && ms <= at + RING_WINDOW * 60_000 && !handled(a, wake);
  });
  return ringing.pop() ?? null;
}

/** The next alarm still to come that nothing has made quiet. */
export function nextAlarm(
  settings: AlarmSettings,
  wake: Record<string, WakeLog[]>,
  now: Date = new Date(),
  extra: readonly AlarmAt[] = [],
): AlarmAt | null {
  const ms = now.getTime();
  return occurrences(settings, now, extra).find((a) => alarmMs(a) > ms && !handled(a, wake)) ?? null;
}

/** Every ring still to come in the next day and a half, for the phone to schedule. */
export function upcomingAlarms(
  settings: AlarmSettings,
  wake: Record<string, WakeLog[]>,
  now: Date = new Date(),
  extra: readonly AlarmAt[] = [],
): AlarmAt[] {
  const ms = now.getTime();
  return occurrences(settings, now, extra).filter((a) => alarmMs(a) > ms && alarmMs(a) - ms <= 36 * 3_600_000 && !handled(a, wake));
}

/** Whole minutes from `now` until the alarm, for "rings in 7 h 20 min". */
export const minutesUntil = (alarm: AlarmAt, now: Date = new Date()): number =>
  Math.max(0, Math.ceil((alarmMs(alarm) - now.getTime()) / 60_000));

/** A one-off alarm `minutes` from now, to the nearest minute. */
export function alarmIn(minutes: number, now: Date = new Date()): AlarmAt {
  const at = new Date(Math.round((now.getTime() + minutes * 60_000) / 60_000) * 60_000);
  return { date: istDateISO(at), time: istClock(at) };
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
const CLOSERS = [
  'You did the hardest part already. You got up.',
  'This is how the switch gets built: one promise kept at a time.',
  'Up on time. The people moving ahead start exactly like this.',
  'Water, shoes, out the door. Go.',
  'Same promise as yesterday. Keep it.',
];

const dayIndex = (date: string): number => Number(date.replace(/-/g, '')) % CLOSERS.length;

/** A title as it should sound: "Python Fundamentals Part 3 (6)" without the module number. */
const spoken = (title: string): string => title.replace(/\s*\(\d+\)\s*$/, '');

const greeting = (at: string): string => {
  const m = toMinutes(at);
  return m < 12 * 60 ? 'Good morning' : m < 17 * 60 ? 'Good afternoon' : 'Good evening';
};

/** The line he hears when he taps "I've woken up": the real day, nothing invented. */
export function wakeLine(state: AppState, date: string, at: string): string {
  const name = state.settings.name || 'Ruturaj';
  const info = programInfo(state, date);
  const live = info.started && !info.upcoming;
  const slots = slotsFor(state, date);
  const first = todayWork(state, date).items.find((i) => i.kind !== 'recall');
  const parts = [`${greeting(at)}, ${name}. You're up at ${formatClock(at)}.`];
  if (toMinutes(at) < 12 * 60) {
    const run = slots.find((s) => s.kind === 'move');
    const block1 = slots.find((s) => s.kind === 'study' && s.capacity > 0 && s.study !== 'office');
    parts.push(
      `${live ? `Day ${info.day}. ` : ''}${run ? `Run at ${formatClock(run.start)}` : 'Move first'}${block1 ? `, then block one at ${formatClock(block1.start)}` : ''}${first ? `: ${spoken(first.title)}` : ''}.`,
    );
  } else {
    const next = slots.find((s) => s.kind !== 'sleep' && dayClock(s.start) >= dayClock(at));
    if (next) parts.push(`Next: ${next.label.split(' — ')[0]} at ${formatClock(next.start)}.`);
  }
  const streak = live ? executionStreak(state, date) : 0;
  if (streak >= 2) parts.push(`${streak} days in a row. Make it ${streak + 1}.`);
  parts.push(CLOSERS[dayIndex(date)] ?? '');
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

/** Records the alarm he got up to: when he solved it and how many sums. */
export function logWake(draft: AppState, alarm: AlarmAt, at: string, puzzles: number): void {
  const list = (draft.wake[alarm.date] ??= []);
  list.push({ at, alarm: alarm.time, puzzles });
}
