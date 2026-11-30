import type { AppState } from '@/lib/schema';
import { FOUNDATION_SUBJECTS, SEQUENTIAL_TIERS, AI_TIERS, DSA_TIERS, type Stream } from '@/data/foundation';
import type { FoundationMilestone, FoundationSubject, FoundationTier } from './types';
import { daySlots, dayTypeFor, scheduleSettingsFor, trackRoles } from './schedule';
import { exerciseSlotFor } from './fitness';

/**
 * The two daily tracks and how much of each a day holds.
 *
 * AI track: Apna College Prime AI/ML, then Five Minute Engineering, then the
 * practice tier. DSA track: Apna Alpha (Java). A track's budget is the real
 * minutes of the blocks it owns that day (trackRoles in schedule.ts): on a
 * weekday the 17:30 block for AI and the lecture block for Java DSA; at the
 * weekend AI also takes the lecture blocks. Change a block in Settings and the
 * budgets, the plan and the forecasts all follow.
 */
/** An item may overshoot the budget by this share before the day stops taking more. */
const GRACE = 1.1;

/** Items in order while they fit the budget; always at least one. */
export function takeByBudget<T>(queue: readonly T[], minutesOf: (t: T) => number, budget: number): T[] {
  const out: T[] = [];
  let used = 0;
  for (const item of queue) {
    const m = minutesOf(item);
    if (out.length > 0 && used + m > budget * GRACE) break;
    out.push(item);
    used += m;
    if (used >= budget) break;
  }
  return out;
}

/** Less than this left in the day is a natural stop, not a reason to start a module. */
const MIN_START = 30;

/**
 * A track's work for the day, filling its blocks: whole items while they fit,
 * then one more if at least half an hour is left, so a one-hour block after a
 * 90-minute module is not left empty. What does not fit continues tomorrow.
 */
export function takeToFill<T>(queue: readonly T[], minutesOf: (t: T) => number, budget: number): T[] {
  const out: T[] = [];
  let used = 0;
  for (const item of queue) {
    if (used >= budget || (out.length > 0 && budget - used < MIN_START)) break;
    out.push(item);
    used += minutesOf(item);
  }
  return out;
}

export interface QueueSlot {
  subject: FoundationSubject;
  milestone: FoundationMilestone;
}

const tiersOf = (stream: Stream): readonly FoundationTier[] => (stream === 'dsa' ? DSA_TIERS : AI_TIERS);

/**
 * Mandatory milestones in a tier for which `open` holds. Courses come back in
 * module order; the practice tier interleaves its subjects so C, C++ and LSP
 * move together.
 */
function tierQueue(tier: FoundationTier, open: (id: string) => boolean): QueueSlot[] {
  const queues = FOUNDATION_SUBJECTS.filter((s) => s.tier === tier).map((subject) =>
    subject.milestones.filter((m) => m.mandatory && open(m.id)).map((milestone) => ({ subject, milestone })),
  );
  if (SEQUENTIAL_TIERS.has(tier)) return queues.flat();
  const out: QueueSlot[] = [];
  const longest = Math.max(0, ...queues.map((q) => q.length));
  for (let i = 0; i < longest; i += 1) {
    for (const q of queues) {
      const slot = q[i];
      if (slot) out.push(slot);
    }
  }
  return out;
}

/** The track's queue: mandatory work for which `open` holds, in track order. */
export function streamQueue(stream: Stream, open: (id: string) => boolean): QueueSlot[] {
  return tiersOf(stream).flatMap((t) => tierQueue(t, open));
}

/** True while the track still has unticked mandatory work. */
export function streamOpen(state: AppState, stream: Stream): boolean {
  return streamQueue(stream, (id) => !state.foundation[id]).length > 0;
}

/** Minutes in each track's own blocks on `date`. */
export function streamCapacity(state: AppState, date: string): Record<Stream, number> {
  const type = dayTypeFor(state, date);
  const settings = scheduleSettingsFor(state, date);
  const slots = daySlots(settings, type, exerciseSlotFor(state, date), 'general');
  const sum = (stream: Stream) => {
    const roles = trackRoles(stream, type);
    return slots.filter((x) => x.study !== undefined && roles.includes(x.study)).reduce((n, x) => n + x.capacity, 0);
  };
  return { ai: sum('ai'), dsa: sum('dsa') };
}

/**
 * The day's budgets. Once Java DSA (Alpha) is done its blocks go to the DSA
 * sheet (src/engine/extras.ts), not to the AI track; once the AI track is
 * done its blocks go to Java DSA.
 */
export function budgetsFor(cap: Record<Stream, number>, aiOpen: boolean, dsaOpen: boolean): Record<Stream, number> {
  if (!dsaOpen) return { ai: cap.ai, dsa: 0 };
  if (!aiOpen) return { ai: 0, dsa: cap.ai + cap.dsa };
  return { ...cap };
}
