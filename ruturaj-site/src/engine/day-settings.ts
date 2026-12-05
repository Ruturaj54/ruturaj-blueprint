import type { AppState, Settings } from '@/lib/schema';
import type { DayType } from '@/data/routine';
import { FOUNDATION_SUBJECTS } from '@/data/foundation';
import { weekdayRestart } from '@/lib/restart';
import { weekdayOf } from './dates';

/*
 * Which timetable applies on a date, and the settings it is built from: the
 * day type with a restart kickoff applied, whether story prep has begun and
 * whether Apna (Course 1) is still open. Split out of schedule.ts, which
 * re-exports all of it.
 */

/** Settings plus the restart-day start, whether story prep has begun and whether Apna (Course 1) is still open. */
export type ScheduleSettings = Settings & { kickoffFrom?: string; kickoffNextWake?: string; storiesActive?: boolean; apnaOpen?: boolean };

export function dayTypeOf(iso: string): DayType {
  const dow = weekdayOf(iso);
  return dow === 6 ? 'saturday' : dow === 0 ? 'sunday' : 'weekday';
}

/**
 * The restart kickoff that applies on `iso`, if any. One stored for a weekday
 * is ignored: the usual evening, block 1 at 17:30, is the right day.
 */
export function kickoffOn(state: AppState, iso: string): { date: string; from: string } | undefined {
  const k = state.program.kickoff;
  return k?.date === iso && !weekdayRestart(iso) ? k : undefined;
}

/** The day type with the restart kickoff applied. */
export function dayTypeFor(state: AppState, iso: string): DayType {
  return kickoffOn(state, iso) ? 'kickoff' : dayTypeOf(iso);
}

/** True while Apna College Prime AI/ML (Course 1) has mandatory modules open. */
export function apnaOpen(state: AppState): boolean {
  return FOUNDATION_SUBJECTS.some((s) => s.tier === 1 && s.milestones.some((m) => m.mandatory && !state.foundation[m.id]));
}

/** The settings the timetable for `iso` is built from. */
export function scheduleSettingsFor(state: AppState, iso: string): ScheduleSettings {
  const k = kickoffOn(state, iso);
  return {
    ...state.settings,
    storiesActive: iso >= state.settings.storiesFrom,
    apnaOpen: apnaOpen(state),
    // A Saturday restart wakes into Sunday's late morning; a Sunday one into Monday's run.
    ...(k ? { kickoffFrom: k.from, kickoffNextWake: weekdayOf(iso) === 6 ? state.settings.weekendWakeTime : state.settings.wakeTime } : {}),
  };
}
