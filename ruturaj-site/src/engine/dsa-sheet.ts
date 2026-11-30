import type { AppState } from '@/lib/schema';
import type { Priority } from './types';
import { AMAZON_ITEMS, revisionsDue, type AmazonItem } from './amazon';
import { addDays } from './dates';

/**
 * The DSA sheet: the paused prep tracker's LeetCode problems, one of each, in
 * the order they are worth doing: every P0 and P1 problem in the curriculum's
 * day order first (one pass across every pattern), then P2, then P3. Progress
 * is the record the tracker already keeps (`state.amazon.items`), so nothing
 * is lost if prep is ever resumed. Labels: the problems, tiers and asked marks
 * come from the tracker (LeetCode's company tag and candidate reports); the
 * order is our own inference.
 */

const TIER_RANK: Record<Priority, number> = { P0: 0, P1: 0, P2: 1, P3: 2 };

export const SHEET: readonly AmazonItem[] = AMAZON_ITEMS.filter((i) => i.type === 'lc' && !i.repeat)
  .map((item, order) => ({ item, order }))
  .sort((a, b) => TIER_RANK[a.item.tier] - TIER_RANK[b.item.tier] || a.order - b.order)
  .map(({ item }) => item);

export type SheetPart = 'core' | 'more' | 'extra';

export const SHEET_PART_LABEL: Record<SheetPart, string> = {
  core: 'Core · P0 and P1',
  more: 'Second pass · P2',
  extra: 'Extra · P3',
};

export const sheetPart = (i: AmazonItem): SheetPart => (TIER_RANK[i.tier] === 0 ? 'core' : i.tier === 'P2' ? 'more' : 'extra');

/** The tracker's day topic without its mock-day notes: "Linked lists + mock 1" reads "Linked lists". */
export const sheetTopic = (i: AmazonItem): string =>
  i.topic
    .replace(/^Full mock day \+ /i, '')
    .replace(/\s*\+\s*(mock \d+|Bar Raiser rehearsal)$/i, '')
    .replace(/^./, (c) => c.toUpperCase());

export interface SheetPick {
  item: AmazonItem;
  /** A cold re-solve of a problem logged earlier. */
  revision: boolean;
}

/**
 * The day's candidates in order: cold re-solves that are due (or were done
 * today), oldest first, then new problems in sheet order. A problem ticked
 * today stays in today's list rather than pulling the next one in.
 */
export function sheetCandidates(state: AppState, date: string): SheetPick[] {
  const completed = new Set(state.days[date]?.completed ?? []);
  const isLc = (i: AmazonItem | undefined): i is AmazonItem => Boolean(i && i.type === 'lc');
  const doneToday = SHEET.filter((i) => completed.has(`rev:${i.key}`));
  const due = revisionsDue(state, date).filter(isLc).filter((i) => !doneToday.includes(i));
  const fresh = SHEET.filter((i) => !state.amazon.items[i.key] || (completed.has(i.key) && state.amazon.items[i.key]?.doneOn === date));
  return [...doneToday.map((item) => ({ item, revision: true })), ...due.map((item) => ({ item, revision: true })), ...fresh.map((item) => ({ item, revision: false }))];
}

export interface SheetProgress {
  done: number;
  total: number;
  coreDone: number;
  coreTotal: number;
  /** Logged on his own, the first time. */
  independent: number;
}

export function sheetProgress(state: AppState): SheetProgress {
  const logged = SHEET.filter((i) => state.amazon.items[i.key]);
  const core = SHEET.filter((i) => sheetPart(i) === 'core');
  return {
    done: logged.length,
    total: SHEET.length,
    coreDone: core.filter((i) => state.amazon.items[i.key]).length,
    coreTotal: core.length,
    independent: logged.filter((i) => state.amazon.items[i.key]?.outcome === 'independent').length,
  };
}

/**
 * The date the open core problems are reached, repeating a usual week of sheet
 * minutes (`week[0]` is today). Null when the week holds no sheet time.
 */
export function sheetCoreDate(state: AppState, today: string, week: readonly number[]): string | null {
  let left = SHEET.filter((i) => sheetPart(i) === 'core' && !state.amazon.items[i.key]).reduce((n, i) => n + i.minutes, 0);
  if (left <= 0) return today;
  if (week.reduce((a, b) => a + b, 0) <= 0) return null;
  for (let d = 0; d < 7 * 52; d += 1) {
    left -= week[d % 7] ?? 0;
    if (left <= 0) return addDays(today, d);
  }
  return null;
}
