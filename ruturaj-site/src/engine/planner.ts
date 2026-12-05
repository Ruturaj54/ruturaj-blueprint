import type { AppState } from '@/lib/schema';
import { dayContext, type DayContext } from './mission';
import { gateStatus } from './foundation';
import { rankTasks, type ScoredTask } from './priority';
import { weakPatternIds, patternStats } from './dsa';
import { isBehindSchedule } from './scoring';
import { FOUNDATION_SUBJECTS, streamOf, type Stream } from '@/data/foundation';
import { currentDay, addDays } from './dates';
import { streamQueue, streamCapacity, budgetsFor, takeToFill, type QueueSlot } from './streams';
import { TOMORROW } from './day-edit';
import type { FoundationMilestone, FoundationSubject } from './types';

export { dayScore, dayExtras, plannedHits, executionStreak, isBehindSchedule } from './scoring';

/**
 * Turns state into "what should Ruturaj do today".
 *
 * Before the Foundation Gate opens, a day is: revise recent modules first,
 * then the AI track (Apna Prime, then 5ME, then practice) and the DSA track
 * (Apna Alpha) to their budgets in streams.ts. After the gate the priority
 * engine takes over. Either way, anything planned on an earlier day and not
 * finished comes first: missed work carries forward instead of dropping off.
 */

export interface FoundationMission {
  kind: 'foundation';
  subject: FoundationSubject;
  milestone: FoundationMilestone;
  stream: Stream;
  /** Date this was originally planned on, when it is carried over unfinished. */
  carriedFrom?: string;
}

export interface TaskMission {
  kind: 'task';
  scored: ScoredTask;
  carriedFrom?: string;
}

export type Mission = FoundationMission | TaskMission;

export interface DsaMission {
  headline: string;
  pattern?: string;
  note: string;
  target: number;
  /**
   * False while the Alpha DSA track is running: each Alpha part already
   * includes that chapter's questions, so a separate problem count would
   * double-book the evening.
   */
  active: boolean;
}

/** Revise first: recent modules, recalled from memory before anything new. */
export interface RecallItem {
  id: typeof RECALL_ID;
  title: string;
  modules: string[];
  minutes: number;
}

export const RECALL_ID = 'recall';

export interface DailyPlan {
  ctx: DayContext;
  gateOpen: boolean;
  missions: Mission[];
  dsa: DsaMission;
  /** Already done today, for the planned-vs-actual view. */
  completedToday: string[];
  plannedIds: string[];
  estimatedMinutes: number;
  /** How many of today's missions are carried over from an earlier day. */
  carriedCount: number;
  recall: RecallItem | null;
}

const MISSIONS_PER_DAY = 3;
/** How far back an unfinished plan still counts as carried over. */
const CARRY_LOOKBACK_DAYS = 7;

function isDone(state: AppState, id: string): boolean {
  // Revision is a fresh item every day; yesterday's is never carried.
  if (id === RECALL_ID) return true;
  const task = state.tasks[id]?.status;
  return Boolean(state.foundation[id]) || task === 'done' || task === 'skipped';
}

/**
 * Items planned on an earlier day and still open, mapped to the most recent
 * date they were planned for, plus tasks he sent to "tomorrow" in the day
 * editor (they left that day's plan, so they would otherwise be missed). This
 * is what makes missed and moved work reappear first.
 */
export function carriedOver(state: AppState, date: string): Map<string, string> {
  const out = new Map<string, string>();
  for (let i = 1; i <= CARRY_LOOKBACK_DAYS; i += 1) {
    const d = addDays(date, -i);
    const moved = Object.entries(state.dayEdits[d]?.moves ?? {}).filter(([, t]) => t === TOMORROW).map(([id]) => id);
    for (const id of [...moved, ...(state.days[d]?.planned ?? [])]) {
      if (!out.has(id) && !isDone(state, id)) out.set(id, d);
    }
  }
  return out;
}

/**
 * Today's course missions. A milestone ticked today stays in today's plan, so
 * a ticked item shows as done instead of vanishing and pulling the next one
 * in. Carried work leads its track; each track then fills to its budget.
 */
function nextFoundationMissions(state: AppState, date: string, recallMinutes = 0): FoundationMission[] {
  const carried = carriedOver(state, date);
  const doneToday = new Set(state.days[date]?.completed ?? []);
  const openToday = (id: string) => !state.foundation[id] || doneToday.has(id);
  const mission = ({ subject, milestone }: QueueSlot): FoundationMission => ({
    kind: 'foundation',
    subject,
    milestone,
    stream: streamOf(subject.tier),
    carriedFrom: carried.get(milestone.id),
  });

  const queue = (stream: Stream): QueueSlot[] => {
    const all = streamQueue(stream, openToday);
    return [...all.filter((x) => carried.has(x.milestone.id)), ...all.filter((x) => !carried.has(x.milestone.id))];
  };
  const ai = queue('ai');
  const dsa = queue('dsa');

  if (ai.length === 0 && dsa.length === 0) {
    // Every mandatory milestone is done: optional work, any tier, three a day.
    return FOUNDATION_SUBJECTS.flatMap((subject) => subject.milestones.map((milestone) => ({ subject, milestone })))
      .filter((x) => openToday(x.milestone.id))
      .slice(0, MISSIONS_PER_DAY)
      .map(mission);
  }

  // Revision comes out of the AI track's first block, so it comes out of its budget.
  const cap = streamCapacity(state, date);
  const budget = budgetsFor({ ai: Math.max(0, cap.ai - recallMinutes), dsa: cap.dsa }, ai.length > 0, dsa.length > 0);
  const minutes = (x: QueueSlot) => x.milestone.estMinutes;
  return [
    ...(budget.ai > 0 ? takeToFill(ai, minutes, budget.ai) : []),
    ...(budget.dsa > 0 ? takeToFill(dsa, minutes, budget.dsa) : []),
  ].map(mission);
}

/** Milestone title lookup across every course. */
function milestoneTitle(id: string): string | null {
  for (const s of FOUNDATION_SUBJECTS) {
    const m = s.milestones.find((x) => x.id === id);
    if (m) return m.title;
  }
  return null;
}

/**
 * What to revise before anything new: modules ticked one, three and seven
 * days ago (spaced recall). With no history yet (the first days after a
 * restart) it is the last two modules finished in the AI track's course order.
 */
function buildRecall(state: AppState, date: string): RecallItem | null {
  const recent = [1, 3, 7]
    .flatMap((n) => state.days[addDays(date, -n)]?.completed ?? [])
    .filter((id, i, all) => all.indexOf(id) === i && milestoneTitle(id) !== null);
  let ids = recent.slice(0, 4);
  if (ids.length === 0) {
    const finished = streamQueue('ai', (id) => Boolean(state.foundation[id]));
    ids = finished.slice(-2).map((x) => x.milestone.id);
  }
  if (ids.length === 0) return null;
  const modules = ids.map((id) => milestoneTitle(id) as string);
  return {
    id: RECALL_ID,
    title: `Revise first: ${modules.join(' · ')}`,
    modules,
    minutes: Math.min(30, 15 + 5 * modules.length),
  };
}

function nextTaskMissions(state: AppState, ctx: DayContext): TaskMission[] {
  const carried = carriedOver(state, ctx.date);
  const ranked = rankTasks({
    state,
    phase: ctx.phase,
    weakPatterns: weakPatternIds(state),
    behindSchedule: isBehindSchedule(state),
  });
  const ordered = [
    ...ranked.filter((s) => carried.has(s.task.id)),
    ...ranked.filter((s) => !carried.has(s.task.id)),
  ];
  return ordered
    .slice(0, MISSIONS_PER_DAY)
    .map((scored) => ({ kind: 'task', scored, carriedFrom: carried.get(scored.task.id) }));
}

function buildDsaMission(state: AppState, ctx: DayContext): DsaMission {
  const target = state.settings.dsaTargetPerDay;
  // While Alpha is running, its parts carry the practice questions.
  const active = streamQueue('dsa', (id) => !state.foundation[id]).length === 0;

  if (ctx.isSunday) {
    return {
      headline: 'Weekly timed set',
      note: 'Three problems under time, no hints. Log your solve times — that number is the one that matters.',
      target: 3,
      active,
    };
  }

  const weak = weakPatternIds(state, 1);
  if (weak.length > 0) {
    const stats = patternStats(state).find((s) => s.pattern.id === weak[0]);
    if (stats) {
      return {
        headline: `${stats.pattern.name} — ${target} problems`,
        pattern: stats.pattern.id,
        note: `Flagged as your weakest pattern. ${stats.uniqueProblems} of ${stats.pattern.targetProblems} covered so far.`,
        target,
        active,
      };
    }
  }

  return {
    headline: `${target} problems, pattern-tagged`,
    note: 'Then re-solve one older problem cold. Retention is the metric, not the running total.',
    target,
    active,
  };
}

export function buildPlan(state: AppState, day: number = currentDay()): DailyPlan {
  const ctx = dayContext(day);
  const gateOpen = gateStatus(state).unlocked;

  // Revision opens a day with room for it; a single short block (a late restart) goes to the module.
  const recall = gateOpen || streamCapacity(state, ctx.date).ai < 100 ? null : buildRecall(state, ctx.date);
  const missions: Mission[] = gateOpen
    ? nextTaskMissions(state, ctx)
    : nextFoundationMissions(state, ctx.date, recall?.minutes ?? 0);
  const plannedIds = [
    ...(recall ? [recall.id] : []),
    ...missions.map((m) => (m.kind === 'foundation' ? m.milestone.id : m.scored.task.id)),
  ];

  return {
    ctx,
    gateOpen,
    missions,
    dsa: buildDsaMission(state, ctx),
    completedToday: state.days[ctx.date]?.completed ?? [],
    plannedIds,
    estimatedMinutes:
      (recall?.minutes ?? 0) +
      missions.reduce((sum, m) => sum + (m.kind === 'task' ? m.scored.task.estMinutes : m.milestone.estMinutes), 0),
    carriedCount: missions.filter((m) => m.carriedFrom).length,
    recall,
  };
}
