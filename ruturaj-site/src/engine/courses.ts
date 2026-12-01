import type { AppState } from '@/lib/schema';
import { FOUNDATION_SUBJECTS, TIER_LABEL, TIER_SHORT, COURSE_ORDER, streamOf, type Stream } from '@/data/foundation';
import type { FoundationTier } from './types';
import { currentDay, dateForDay, missionTotalDays, daysBetween } from './dates';
import { missionPhases } from './mission';
import { streamQueue, streamCapacity, budgetsFor, type QueueSlot } from './streams';

/**
 * Both tracks in order, with a forecast finish day for each course: the
 * planner's own daily budgets played forward from today over the work still
 * unticked. A forecast, not a promise; a slow week moves it and a strong one
 * pulls it in.
 */

/** He set the goal on 29 Nov 2026: Apna College Prime AI/ML in about a month. */
export const COURSE1_GOAL_DAYS = 30;

export type CourseStatus = 'done' | 'active' | 'next' | 'queued';

export interface CourseProgress {
  tier: FoundationTier;
  stream: Stream;
  label: string;
  short: string;
  total: number;
  done: number;
  pct: number;
  /** Minutes of mandatory work still open. */
  minutesLeft: number;
  status: CourseStatus;
  etaDay: number | null;
  etaDate: string | null;
}

/** The state with every module of one course ticked: how a later day looks once it closes. */
export function withCourseClosed(state: AppState, tier: FoundationTier): AppState {
  const ticks = Object.fromEntries(FOUNDATION_SUBJECTS.filter((s) => s.tier === tier).flatMap((s) => s.milestones.map((m) => [m.id, true])));
  return { ...state, foundation: { ...state.foundation, ...ticks } };
}

/** Roadmap day on which each tier's last mandatory milestone is planned. */
function forecast(state: AppState, fromDay: number): Map<FoundationTier, number> {
  const open = (id: string) => !state.foundation[id];
  const queues: Record<Stream, QueueSlot[]> = { ai: streamQueue('ai', open), dsa: streamQueue('dsa', open) };
  const lastOf = new Map<FoundationTier, string>();
  for (const q of Object.values(queues)) for (const x of q) lastOf.set(x.subject.tier, x.milestone.id);
  const eta = new Map<FoundationTier, number>();
  const remaining = new Map<string, number>();
  // Once Apna closes, the 19:45 session is system design: play the rest forward with that day.
  const apnaDone = withCourseClosed(state, 1);
  const horizon = fromDay + 400;
  // About what the daily revision takes out of the AI track's first block.
  const RECALL = 25;

  for (let day = fromDay; day < horizon && (queues.ai.length || queues.dsa.length); day += 1) {
    const date = dateForDay(day);
    const cap = streamCapacity(eta.has(1) ? apnaDone : state, date);
    const budget = budgetsFor({ ai: Math.max(0, cap.ai - RECALL), dsa: cap.dsa }, queues.ai.length > 0, queues.dsa.length > 0);
    // Minutes, not whole modules: a module started tonight finishes tomorrow.
    for (const stream of ['ai', 'dsa'] as const) {
      let left = budget[stream];
      while (left > 0 && queues[stream].length > 0) {
        const head = queues[stream][0] as QueueSlot;
        const rem = remaining.get(head.milestone.id) ?? head.milestone.estMinutes;
        if (rem > left) {
          remaining.set(head.milestone.id, rem - left);
          left = 0;
          break;
        }
        left -= rem;
        queues[stream] = queues[stream].slice(1);
        if (lastOf.get(head.subject.tier) === head.milestone.id) eta.set(head.subject.tier, day);
      }
    }
  }
  return eta;
}

export function courseProgress(state: AppState, day: number = currentDay()): CourseProgress[] {
  const total = missionTotalDays();
  const eta = forecast(state, day);
  const seen: Record<Stream, number> = { ai: 0, dsa: 0 };

  return COURSE_ORDER.map((tier) => {
    const stream = streamOf(tier);
    const milestones = FOUNDATION_SUBJECTS.filter((s) => s.tier === tier).flatMap((s) => s.milestones.filter((m) => m.mandatory));
    const count = milestones.length;
    const open = milestones.filter((m) => !state.foundation[m.id]);
    const left = open.length;
    // Within a track: the first unfinished course is active, the next one is next.
    const status: CourseStatus = left === 0 ? 'done' : (['active', 'next'] as const)[seen[stream]] ?? 'queued';
    if (left > 0) seen[stream] += 1;
    const etaDay = left === 0 ? null : eta.get(tier) ?? null;
    return {
      tier,
      stream,
      label: TIER_LABEL[tier],
      short: TIER_SHORT[tier],
      total: count,
      done: count - left,
      pct: count === 0 ? 100 : Math.round(((count - left) / count) * 100),
      minutesLeft: open.reduce((n, m) => n + m.estMinutes, 0),
      status,
      etaDay,
      etaDate: etaDay === null || etaDay > total ? null : dateForDay(etaDay),
    };
  });
}

export interface CourseGoal {
  goalDay: number;
  goalDate: string;
  /** Forecast finish day of Course 1; null once done. */
  etaDay: number | null;
  done: boolean;
  /** Modules he should have ticked by the end of today to be on the straight-line pace. */
  expected: number;
  ticked: number;
  total: number;
  /** Modules behind the straight-line pace; negative when ahead. */
  behind: number;
  daysLeft: number;
}

/** Course 1 against the 30-day goal: the forecast, and a simple straight-line pace check. */
export function course1Goal(state: AppState, day: number = currentDay()): CourseGoal {
  const c1 = courseProgress(state, day).find((c) => c.tier === 1) as CourseProgress;
  const goalDate = dateForDay(COURSE1_GOAL_DAYS);
  const expected = Math.min(c1.total, Math.round((c1.total * Math.min(day, COURSE1_GOAL_DAYS)) / COURSE1_GOAL_DAYS));
  return {
    goalDay: COURSE1_GOAL_DAYS,
    goalDate,
    etaDay: c1.etaDay,
    done: c1.status === 'done',
    expected,
    ticked: c1.done,
    total: c1.total,
    behind: expected - c1.done,
    daysLeft: Math.max(0, daysBetween(dateForDay(day), goalDate) + 1),
  };
}

/** The Foundation Gate deadline: the last day of phase 1. */
export function gateDeadlineDay(): number {
  return (missionPhases()[0] as { endDay: number }).endDay;
}
