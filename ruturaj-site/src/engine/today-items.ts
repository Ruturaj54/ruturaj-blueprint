import type { AppState } from '@/lib/schema';
import type { SlotItem } from './schedule';
import { buildAmazonDay, type AmazonDayPlan } from './amazon-plan';
import { buildPlan, type DailyPlan } from './planner';
import { programInfo } from './program';
import { todayISO, clampDay, dayForDate, addDays } from './dates';
import { formatHM, type DayMode } from './schedule';
import { lecturePlan, lectureSlotItems, type LectureModule } from './lecture';
import { TOMORROW } from './day-edit';
import { extrasFor, extraSlotItems, type ExtraItem } from './extras';

/**
 * What today's study blocks hold, whichever phase he is in. During surprise
 * prep that is the prep set plus the parallel Apna College lecture. Before
 * Day 1 is started this previews Day 1, so the Start card and the morning
 * mail can show real content rather than a placeholder.
 */

export interface TodayWork {
  phase: 'amazon' | 'general' | 'not-started';
  /** Prep items first, then the lecture: the order the mail numbers them in. */
  items: SlotItem[];
  amazon?: AmazonDayPlan;
  /** Tonight's Apna College module(s) while surprise prep runs; empty otherwise. */
  lecture: Array<LectureModule & { minutes: number }>;
  general?: DailyPlan;
  /** One line: what today is about. */
  focus: string;
  minutes: number;
  /** Item ids the day is scored against (same ids as the day snapshot). */
  plannedIds: string[];
  /** Tasks he sent to tomorrow from this day: off its plan and its score, still listed so he can bring them back. */
  deferred: DeferredItem[];
  /** The week's extras on this day: system design (Saturday) and STAR stories (Sunday, from his start date). */
  extras: ExtraItem[];
}

export interface DeferredItem {
  id: string;
  title: string;
  minutes: number;
  context: string;
}

const idOf = (m: DailyPlan['missions'][number]): string => (m.kind === 'foundation' ? m.milestone.id : m.scored.task.id);

/**
 * The day editor's "tomorrow" moves: those tasks leave the day's items, its
 * plan and its score, and are listed as deferred. A task moved here from
 * yesterday reads as carried over.
 */
function applyMoves(state: AppState, date: string, work: TodayWork): TodayWork {
  const moves = state.dayEdits[date]?.moves ?? {};
  const fromYesterday = state.dayEdits[addDays(date, -1)]?.moves ?? {};
  const off = (id: string) => moves[id] === TOMORROW;
  if (!work.items.some((i) => off(i.id) || fromYesterday[i.id] === TOMORROW)) return work;
  const items = work.items.filter((i) => !off(i.id)).map((i) => (fromYesterday[i.id] === TOMORROW ? { ...i, carried: true } : i));
  const amazonPlanned = work.amazon?.planned.filter((p) => !off(p.id));
  return {
    ...work,
    items,
    ...(work.amazon && amazonPlanned
      ? {
          amazon: {
            ...work.amazon,
            planned: amazonPlanned,
            plannedIds: work.amazon.plannedIds.filter((id) => !off(id)),
            totalMinutes: amazonPlanned.reduce((n, p) => n + p.minutes, 0),
          },
        }
      : {}),
    ...(work.general
      ? {
          general: {
            ...work.general,
            missions: work.general.missions.filter((m) => !off(idOf(m))),
            recall: work.general.recall && off(work.general.recall.id) ? null : work.general.recall,
            plannedIds: work.general.plannedIds.filter((id) => !off(id)),
          },
        }
      : {}),
    lecture: work.lecture.filter((l) => !off(l.milestone.id)),
    extras: work.extras.filter((e) => !off(e.id)),
    plannedIds: work.plannedIds.filter((id) => !off(id)),
    minutes: items.reduce((n, i) => n + i.minutes, 0),
    deferred: work.items.filter((i) => off(i.id)).map(({ id, title, minutes, context }) => ({ id, title, minutes, context })),
  };
}

export function amazonSlotItems(plan: AmazonDayPlan): SlotItem[] {
  return plan.planned.map((p) => ({
    id: p.id,
    title: p.revision ? `Re-solve cold: ${p.item.title}` : p.item.title,
    context: p.revision ? 'Revision' : p.item.type === 'lc' ? p.item.topic : p.item.kind,
    minutes: p.minutes,
    kind: p.revision ? 'revision' : 'amazon',
  }));
}

/**
 * The general plan as timetable items, in the order the day runs: revision,
 * the AI track, the DSA track, then pattern practice once Alpha is done.
 */
export function generalSlotItems(plan: DailyPlan): SlotItem[] {
  const low = new Set(['watch', 'notes']);
  const recall: SlotItem[] = plan.recall
    ? [{ id: plan.recall.id, title: plan.recall.title, context: 'Revision', minutes: plan.recall.minutes, kind: 'recall' }]
    : [];
  const missions = plan.missions.map<SlotItem>((m) =>
    m.kind === 'foundation'
      ? {
          id: m.milestone.id,
          title: m.milestone.title,
          context: m.subject.name,
          minutes: m.milestone.estMinutes,
          kind: m.stream === 'dsa' ? 'alpha' : 'ai',
          carried: Boolean(m.carriedFrom),
        }
      : {
          id: m.scored.task.id,
          title: m.scored.task.title,
          context: m.scored.task.track,
          minutes: m.scored.task.estMinutes,
          kind: low.has(m.scored.task.proof) ? 'course' : 'build',
          carried: Boolean(m.carriedFrom),
        },
  );
  const dsa: SlotItem[] = plan.dsa.active
    ? [{ id: 'dsa-today', title: plan.dsa.headline, context: 'DSA', minutes: plan.dsa.target * 25, kind: 'dsa' }]
    : [];
  return [...recall, ...missions, ...dsa];
}

export function todayWork(state: AppState, date: string = todayISO()): TodayWork {
  return applyMoves(state, date, withExtras(state, date, baseWork(state, date)));
}

/** The day's system design and story items, after the phase's own work. */
function withExtras(state: AppState, date: string, work: TodayWork): TodayWork {
  const extras = extrasFor(state, date);
  if (extras.length === 0) return work;
  const items = extraSlotItems(extras);
  return {
    ...work,
    items: [...work.items, ...items],
    extras,
    plannedIds: [...work.plannedIds, ...items.map((i) => i.id)],
    minutes: work.minutes + items.reduce((n, i) => n + i.minutes, 0),
  };
}

function baseWork(state: AppState, date: string): TodayWork {
  const info = programInfo(state, date);
  // Before Day 1 the preview is the courses too; only a resumed surprise prep plans prep.
  if (info.phase === 'amazon') {
    const amazon = buildAmazonDay(state, date);
    const lecture = amazon.mode === 'interview-day' ? [] : lecturePlan(state, date);
    const lectureItems = lectureSlotItems(lecture);
    return {
      phase: info.started ? 'amazon' : 'not-started',
      items: [...amazonSlotItems(amazon), ...lectureItems],
      amazon,
      lecture,
      focus: amazon.focus,
      minutes: amazon.totalMinutes + lectureItems.reduce((n, i) => n + i.minutes, 0),
      plannedIds: [...amazon.plannedIds, ...lectureItems.map((i) => i.id)],
      deferred: [],
      extras: [],
    };
  }
  const general = buildPlan(state, clampDay(dayForDate(date)));
  const items = generalSlotItems(general);
  const minutes = items.reduce((n, i) => n + i.minutes, 0);
  const lead = general.missions.find((m) => m.kind === 'foundation' && m.stream === 'ai') ?? general.missions[0];
  const focus = lead
    ? lead.kind === 'foundation'
      ? `${lead.subject.name} · ${lead.milestone.title}`
      : lead.scored.task.title
    : 'Roadmap';
  return {
    phase: 'general',
    items,
    general,
    lecture: [],
    focus: `${focus} · ${formatHM(minutes)}`,
    minutes,
    plannedIds: general.plannedIds,
    deferred: [],
    extras: [],
  };
}

/** Title for a planned id, for day logs and mails. */
export function titleForPlannedId(state: AppState, id: string): string {
  const work = todayWork(state);
  return work.items.find((i) => i.id === id)?.title ?? id;
}

/** Which labels the day's blocks wear: surprise prep until that phase is complete. */
export function dayModeFor(state: AppState, date: string = todayISO()): DayMode {
  const info = programInfo(state, date);
  return info.phase === 'general' ? 'general' : 'prep';
}
