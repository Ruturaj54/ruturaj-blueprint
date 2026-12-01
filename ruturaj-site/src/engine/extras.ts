import type { AppState } from '@/lib/schema';
import { daySlots, dayTypeFor, scheduleSettingsFor, type SlotItem } from './schedule';
import { exerciseSlotFor } from './fitness';
import { takeByBudget, streamCapacity, streamOpen } from './streams';
import { programInfo } from './program';
import { sheetCandidates, sheetTopic } from './dsa-sheet';
import { DESIGN_TOPICS, DESIGN_GROUP_LABEL } from '@/data/system-design';
import { AMAZON_LP } from '@/data/amazon';

/**
 * The work beyond the two course tracks, each in its own blocks: the DSA
 * sheet (after Java DSA every weekday, and Sunday's timed set), system
 * design (Saturday afternoon, and after block 1 on a weekday once Apna is
 * done) and, from his story start date, two STAR stories in the Sunday 21:00
 * block. Each fills its blocks in order; an item ticked today stays in
 * today's list rather than pulling the next one in.
 */

export const STORY_MINUTES = 30;

const OUTCOME_LABEL: Record<string, string> = { independent: 'on your own', hint: 'with a hint', solution: 'from the solution' };

export interface ExtraItem {
  id: string;
  title: string;
  minutes: number;
  kind: 'design' | 'story' | 'sheet';
  context: string;
  reason: string;
  done: boolean;
  /** Sheet problems: the tracker key, and whether this is a cold re-solve. */
  key?: string;
  revision?: boolean;
}

type ExtraRole = 'design' | 'stories' | 'sheet';

/** Minutes in the date's usual blocks of one role (budgets ignore day edits). */
export function roleMinutesOn(state: AppState, date: string, role: ExtraRole): number {
  return daySlots(scheduleSettingsFor(state, date), dayTypeFor(state, date), exerciseSlotFor(state, date))
    .filter((s) => s.study === role)
    .reduce((n, s) => n + s.capacity, 0);
}

/**
 * The DSA sheet's minutes on a date: its own blocks, plus the Java DSA blocks
 * once Alpha is done. None while surprise prep is the daily programme, whose
 * own set already holds these problems.
 */
export function sheetMinutesOn(state: AppState, date: string, dsaOpen: boolean = streamOpen(state, 'dsa')): number {
  const info = programInfo(state, date);
  if (info.started && info.phase === 'amazon') return 0;
  return roleMinutesOn(state, date, 'sheet') + (dsaOpen ? 0 : streamCapacity(state, date).dsa);
}

/** A story's question, up to its first colon: the part that reads as a title. */
export const storyTitle = (q: string): string => q.split(':')[0]?.trim() ?? q;

function sheetExtras(state: AppState, date: string): ExtraItem[] {
  const minutes = sheetMinutesOn(state, date);
  if (!minutes) return [];
  const completed = new Set(state.days[date]?.completed ?? []);
  return takeByBudget(sheetCandidates(state, date), (p) => p.item.minutes, minutes).map(({ item, revision }) => {
    const log = state.amazon.items[item.key];
    const id = revision ? `rev:${item.key}` : item.key;
    const last = log?.history?.length ? log.history[log.history.length - 1] : undefined;
    const prior = revision && completed.has(id) ? last?.outcome : log?.outcome;
    return {
      id,
      key: item.key,
      revision,
      title: revision ? `Re-solve: ${item.title}` : item.title,
      minutes: item.minutes,
      kind: 'sheet',
      context: revision ? 'Cold re-solve' : 'DSA sheet',
      reason: revision
        ? `Cold re-solve · first logged ${OUTCOME_LABEL[prior ?? ''] ?? 'earlier'}; solve it again without looking`
        : `${item.tier} · ${sheetTopic(item)}${item.asked ? ' · asked in a candidate report' : ''}`,
      done: completed.has(id),
    };
  });
}

export function extrasFor(state: AppState, date: string): ExtraItem[] {
  const completed = new Set(state.days[date]?.completed ?? []);
  const designMin = roleMinutesOn(state, date, 'design');
  const storyMin = roleMinutesOn(state, date, 'stories');
  const design = designMin
    ? takeByBudget(DESIGN_TOPICS.filter((t) => !state.foundation[t.id] || completed.has(t.id)), (t) => t.minutes, designMin)
    : [];
  const stories = storyMin
    ? takeByBudget(AMAZON_LP.filter((s) => !state.amazon.items[s.id] || completed.has(s.id)), () => STORY_MINUTES, storyMin)
    : [];
  return [
    ...sheetExtras(state, date),
    ...design.map<ExtraItem>((t) => ({
      id: t.id,
      title: t.title,
      minutes: t.minutes,
      kind: 'design',
      context: 'System design',
      reason: `${t.tier} · ${DESIGN_GROUP_LABEL[t.group]} · ${t.why}`,
      done: Boolean(state.foundation[t.id]),
    })),
    ...stories.map<ExtraItem>((s) => ({
      id: s.id,
      title: storyTitle(s.q),
      minutes: STORY_MINUTES,
      kind: 'story',
      context: 'Stories',
      reason: `STAR story · ${s.p.join(', ')}`,
      done: Boolean(state.amazon.items[s.id]),
    })),
  ];
}

export function extraSlotItems(extras: ExtraItem[]): SlotItem[] {
  return extras.map(({ id, title, context, minutes, kind }) => ({ id, title, context, minutes, kind }));
}

/**
 * Ticks a design topic (on the course record) or a story (on the prep
 * tracker), and the day log. Sheet problems log through the tracker's own
 * outcome flow (logAmazonItem), which asks how it went.
 */
export function tickExtra(draft: AppState, item: Pick<ExtraItem, 'id' | 'kind'>, done: boolean, date: string, plannedIds: string[]): void {
  if (item.kind === 'sheet') return;
  if (item.kind === 'design') {
    if (done) draft.foundation[item.id] = true;
    else delete draft.foundation[item.id];
  } else if (done) {
    draft.amazon.items[item.id] ??= { doneOn: date, revisits: 0 };
  } else {
    delete draft.amazon.items[item.id];
  }
  const log = (draft.days[date] ??= { planned: plannedIds, completed: [] });
  const set = new Set(log.completed);
  if (done) set.add(item.id);
  else set.delete(item.id);
  log.completed = [...set];
}
