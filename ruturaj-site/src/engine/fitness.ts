import type { AppState, WorkoutLog } from '@/lib/schema';
import { SESSIONS, WEEKLY_SESSION, sessionById, type Session } from '@/data/fitness';
import { todayISO, addDays, weekdayOf } from './dates';
import type { ExerciseSlot } from './schedule';

/**
 * Runs are in the morning (08:00 on a weekday, from 2 Dec 2026). A weekday
 * whose morning was missed can move that day's run to the evening, after
 * block 1, in place of the break and system design; any day can be a planned
 * rest. Weekends stay morning.
 */
export function exerciseSlotFor(state: AppState, date: string): ExerciseSlot {
  const override = state.exerciseOverrides[date];
  if (override === 'rest') return 'rest';
  const dow = weekdayOf(date);
  return override === 'evening' && dow >= 1 && dow <= 5 ? 'evening' : 'morning';
}

export interface TodaySession {
  date: string;
  session: Session;
  slot: ExerciseSlot;
  /** The log for this date, if any. */
  logged: WorkoutLog | null;
  done: boolean;
}

export function sessionFor(state: AppState, date: string = todayISO()): TodaySession {
  const slot = exerciseSlotFor(state, date);
  const id = WEEKLY_SESSION[weekdayOf(date)] ?? 'run-easy';
  const session = sessionById(id) ?? (SESSIONS[0] as Session);
  const logged = state.runs.find((r) => r.date === date && r.kind !== 'rest') ?? null;
  return { date, session, slot, logged, done: Boolean(logged) };
}

export interface FitnessWeek {
  days: Array<{ date: string; logged: WorkoutLog | null; planned: Session }>;
  sessions: number;
  minutes: number;
  km: number;
}

/** The last seven days ending today. */
export function fitnessWeek(state: AppState, today: string = todayISO()): FitnessWeek {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, -6 + i)).map((date) => ({
    date,
    logged: state.runs.find((r) => r.date === date && r.kind !== 'rest') ?? null,
    planned: sessionById(WEEKLY_SESSION[weekdayOf(date)] ?? 'run-easy') ?? (SESSIONS[0] as Session),
  }));
  const logs = days.map((d) => d.logged).filter((l): l is WorkoutLog => Boolean(l));
  return {
    days,
    sessions: logs.length,
    minutes: logs.reduce((n, l) => n + l.minutes, 0),
    km: Math.round(logs.reduce((n, l) => n + (l.km ?? 0), 0) * 10) / 10,
  };
}

/** Consecutive days with a logged session, counting back from today or yesterday. */
export function fitnessStreak(state: AppState, today: string = todayISO()): number {
  const dates = new Set(state.runs.filter((r) => r.kind !== 'rest').map((r) => r.date));
  let streak = 0;
  let cursor = dates.has(today) ? today : addDays(today, -1);
  while (dates.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function logWorkout(
  draft: AppState,
  input: { date: string; slot: 'morning' | 'evening'; kind: WorkoutLog['kind']; minutes: number; km?: number; parts?: string[] },
): void {
  draft.runs.push({
    id: `wo-${Date.now()}`,
    date: input.date,
    slot: input.slot,
    kind: input.kind,
    minutes: Math.max(0, Math.round(input.minutes)),
    ...(input.km && input.km > 0 ? { km: Math.round(input.km * 100) / 100 } : {}),
    ...(input.parts?.length ? { parts: input.parts } : {}),
  });
}

/** Moves one day's run to the evening, marks it rest, or (morning / null) puts it back. */
export function setExerciseOverride(draft: AppState, date: string, slot: ExerciseSlot | null): void {
  if (slot === 'rest' || slot === 'evening') draft.exerciseOverrides[date] = slot;
  else delete draft.exerciseOverrides[date];
}
