import type { AppState, AmazonOutcome } from '@/lib/schema';
import type { DeepWorkOutcome } from './types';
import type { ItemKind, SlotItem } from './schedule';
import { todayWork } from './today-items';
import { scheduleFor } from './day-plan';
import { logAmazonItem, amazonItem } from './amazon';
import { toggleLecture } from './lecture';
import { tickExtra } from './extras';
import { lcUrl } from '@/data/amazon';

/**
 * Focus mode: today's tasks one at a time, in the order the timetable runs
 * them, with a timer that lives in state (timestamps, so a locked phone or a
 * reload loses nothing) and a finish that writes the same records the rest of
 * the app reads: the course or prep log, the day log, a deep-work session.
 */

export interface FocusItem {
  id: string;
  title: string;
  minutes: number;
  kind: ItemKind;
  context: string;
  /** One line on why it is today's work. */
  reason: string;
  url?: string;
  /** A LeetCode problem: finishing asks how it went. */
  lc: boolean;
  done: boolean;
  /** Marked not done today with the cross. */
  missed: boolean;
  block?: { label: string; start: string; end: string };
}

/** Today's tasks in timetable order, done or not. */
export function focusQueue(state: AppState, date: string): FocusItem[] {
  const work = todayWork(state, date);
  const schedule = scheduleFor(state, date, work.items);
  const completed = new Set(state.days[date]?.completed ?? []);
  const crossed = new Set(state.days[date]?.missed ?? []);
  const prep = new Map((work.amazon?.planned ?? []).map((p) => [p.id, p]));
  const missions = new Map((work.general?.missions ?? []).map((m) => [m.kind === 'foundation' ? m.milestone.id : m.scored.task.id, m]));
  const extras = new Map(work.extras.map((e) => [e.id, e]));
  const seen = new Set<string>();
  const out: FocusItem[] = [];

  const add = (item: SlotItem, block?: FocusItem['block']) => {
    if (seen.has(item.id)) return;
    seen.add(item.id);
    const p = prep.get(item.id);
    const m = missions.get(item.id);
    const sheet = extras.get(item.id)?.kind === 'sheet' ? amazonItem(extras.get(item.id)?.key ?? '') : undefined;
    const slug = p?.item.slug ?? sheet?.slug;
    const lesson = m?.kind === 'foundation' ? m.milestone.link?.url : undefined;
    const lc = Boolean((p && p.item.type === 'lc') || sheet?.type === 'lc');
    const reason = p
      ? p.reason
      : extras.has(item.id)
        ? (extras.get(item.id)?.reason ?? item.context)
        : m
        ? m.kind === 'foundation'
          ? `${m.subject.name} · ${m.carriedFrom ? 'carried over' : 'next in course order'}`
          : (m.scored.reasons[0]?.label ?? 'Ranked by the priority engine')
        : item.kind === 'recall'
          ? 'Revise first: write what you remember, then check'
          : item.context;
    out.push({
      id: item.id,
      title: item.title,
      minutes: item.totalMinutes ?? item.minutes,
      kind: item.kind,
      context: item.context,
      reason,
      ...(lc && slug ? { url: lcUrl(slug) } : lesson ? { url: lesson } : {}),
      lc,
      done: completed.has(item.id),
      missed: crossed.has(item.id) && !completed.has(item.id),
      ...(block ? { block } : {}),
    });
  };
  for (const slot of schedule.slots) for (const item of slot.items) add(item, { label: slot.label, start: slot.start, end: slot.end });
  for (const item of schedule.overflow) add(item);
  return out;
}

/* ---------- the timer ------------------------------------------------------- */

/** Seconds worked in the session so far, paused time excluded. */
export function focusElapsed(state: AppState, nowMs: number): number {
  const s = state.focus;
  if (!s) return 0;
  const running = s.startedAt ? Math.max(0, Math.floor((nowMs - Date.parse(s.startedAt)) / 1000)) : 0;
  return s.bankedSeconds + running;
}

/** Starts (or restarts) a session on a task; resumes when it is the same task. Apply inside storage.update. */
export function startFocus(draft: AppState, input: { date: string; itemId?: string; label: string; totalSeconds: number }, nowIso: string): void {
  const s = draft.focus;
  if (s && s.itemId === input.itemId && s.date === input.date) {
    if (!s.startedAt) s.startedAt = nowIso;
    return;
  }
  draft.focus = { ...input, bankedSeconds: 0, startedAt: nowIso };
}

export function pauseFocus(draft: AppState, nowMs: number): void {
  const s = draft.focus;
  if (!s?.startedAt) return;
  s.bankedSeconds += Math.max(0, Math.floor((nowMs - Date.parse(s.startedAt)) / 1000));
  delete s.startedAt;
}

export function extendFocus(draft: AppState, seconds: number): void {
  if (draft.focus) draft.focus.totalSeconds = Math.min(6 * 3600, draft.focus.totalSeconds + seconds);
}

/** Ends the session, recording it as deep work when it ran a minute or more. Returns the minutes. */
export function endFocus(draft: AppState, nowMs: number, outcome: DeepWorkOutcome): number {
  const s = draft.focus;
  if (!s) return 0;
  const minutes = Math.round(focusElapsed(draft, nowMs) / 60);
  if (minutes >= 1) {
    draft.deepWork.push({
      id: `dw-${nowMs}`,
      date: s.date,
      ...(s.itemId ? { taskId: s.itemId } : {}),
      label: s.label,
      plannedMinutes: Math.round(s.totalSeconds / 60),
      actualMinutes: minutes,
      outcome,
    });
  }
  delete draft.focus;
  return minutes;
}

/* ---------- finishing a task -------------------------------------------------- */

/**
 * Marks a task done the way its own screen would: a prep problem with its
 * outcome (and the spaced re-solve that follows), the lecture or a course
 * module ticked on the course, everything in the day log.
 */
export function completeFocusItem(
  draft: AppState,
  item: Pick<FocusItem, 'id' | 'kind' | 'lc'>,
  date: string,
  plannedIds: string[],
  opts: { outcome?: AmazonOutcome; minutes?: number } = {},
): void {
  const markDone = () => {
    const log = (draft.days[date] ??= { planned: plannedIds, completed: [] });
    if (!log.completed.includes(item.id)) log.completed.push(item.id);
  };
  switch (item.kind) {
    case 'amazon':
    case 'revision':
    case 'sheet': {
      const key = item.id.startsWith('rev:') ? item.id.slice(4) : item.id;
      logAmazonItem(draft, key, { ...(item.lc ? { outcome: opts.outcome ?? 'independent' } : {}), ...(opts.minutes ? { minutes: opts.minutes } : {}) }, date);
      return;
    }
    case 'lecture':
      toggleLecture(draft, item.id, true, date, plannedIds);
      return;
    case 'design':
    case 'story':
      tickExtra(draft, { id: item.id, kind: item.kind }, true, date, plannedIds);
      return;
    case 'ai':
    case 'alpha':
      draft.foundation[item.id] = true;
      markDone();
      return;
    case 'course':
    case 'build':
      draft.tasks[item.id] = { ...draft.tasks[item.id], status: 'done', completedOn: date };
      markDone();
      return;
    default:
      markDone();
  }
}
