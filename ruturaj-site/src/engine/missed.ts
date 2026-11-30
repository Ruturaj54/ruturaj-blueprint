import type { AppState } from '@/lib/schema';

/**
 * Not done, said out loud. A task he marks with the cross stays on the day's
 * plan, so it counts against the score like any open item, and the planner
 * brings it back first tomorrow (open course modules carry over; open sheet
 * problems, design topics and stories are next in their order anyway). Once a
 * day is over, anything planned and not ticked is a miss too, cross or not.
 */

export function setMissed(draft: AppState, date: string, id: string, missed: boolean, plannedIds: string[]): void {
  const log = (draft.days[date] ??= { planned: plannedIds, completed: [] });
  const set = new Set(log.missed ?? []);
  if (missed) set.add(id);
  else set.delete(id);
  if (set.size > 0) log.missed = [...set];
  else delete log.missed;
}

/** Ids marked not done on this date that were not ticked afterwards. */
export function missedIds(state: AppState, date: string): Set<string> {
  const log = state.days[date];
  const done = new Set(log?.completed ?? []);
  return new Set((log?.missed ?? []).filter((id) => !done.has(id)));
}

/** Planned items left open on a finished day: the ones he crossed and the ones he never ticked. */
export function dayMisses(state: AppState, date: string): number {
  const log = state.days[date];
  if (!log) return 0;
  const done = new Set(log.completed);
  return log.planned.filter((id) => !done.has(id)).length;
}
