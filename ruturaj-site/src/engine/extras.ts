import type { AppState } from '@/lib/schema';
import { daySlots, dayTypeFor, scheduleSettingsFor, type SlotItem } from './schedule';
import { exerciseSlotFor } from './fitness';
import { takeByBudget } from './streams';
import { DESIGN_TOPICS, DESIGN_GROUP_LABEL } from '@/data/system-design';
import { AMAZON_LP } from '@/data/amazon';

/**
 * The two weekly extras the switch needs beyond the courses: system design in
 * the Saturday design block, and, from his story start date, two STAR stories
 * in the Sunday 21:00 block. Each fills its block in order; a topic ticked
 * today stays in today's list rather than pulling the next one in.
 */

export const STORY_MINUTES = 30;

export interface ExtraItem {
  id: string;
  title: string;
  minutes: number;
  kind: 'design' | 'story';
  context: string;
  reason: string;
  done: boolean;
}

/** Minutes in the date's usual blocks of one role (budgets ignore day edits). */
export function roleMinutesOn(state: AppState, date: string, role: 'design' | 'stories'): number {
  return daySlots(scheduleSettingsFor(state, date), dayTypeFor(state, date), exerciseSlotFor(state, date))
    .filter((s) => s.study === role)
    .reduce((n, s) => n + s.capacity, 0);
}

/** A story's question, up to its first colon: the part that reads as a title. */
export const storyTitle = (q: string): string => q.split(':')[0]?.trim() ?? q;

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

/** Ticks a design topic (on the course record) or a story (on the prep tracker), and the day log. */
export function tickExtra(draft: AppState, item: Pick<ExtraItem, 'id' | 'kind'>, done: boolean, date: string, plannedIds: string[]): void {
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
