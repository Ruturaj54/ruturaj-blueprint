import type { AppState } from '@/lib/schema';
import type { BusyWindow, DayEdit } from '@/lib/records';
import type { Slot, SlotItem } from './schedule';
import { HHMM, blockMinutes, dayClock, forwardMinutes, toHHMM, toMinutes } from './clock';

/**
 * The day editor: his changes to one day, on top of the usual timetable.
 *
 * Every day is a chain of blocks, each ending where the next begins, so an
 * edit moves a boundary: a block starts at a new time and the block before it
 * ends there. A skipped block keeps its time but holds nothing. A moved task
 * goes into the block he picked before anything else is placed; "tomorrow"
 * takes it off the day, and off that day's score. A shifted evening (a
 * freelance call) starts every block from the first evening study block on
 * that many minutes later; the block before it stretches to meet it, and the
 * night is that much shorter. A blocked-out time (a company dinner) cuts the
 * blocks it overlaps and shows as its own entry; what no longer fits moves
 * to tomorrow.
 */

export const TOMORROW = 'tomorrow';

/** The shortest a block may become through an edit. */
const MIN_BLOCK = 5;

/** Blocks that can be skipped, and blocks a task can be moved into. */
const SKIPPABLE = new Set<Slot['kind']>(['study', 'work', 'walk']);
const TARGETS = new Set<Slot['kind']>(['study', 'work', 'free']);

export const canSkip = (slot: Pick<Slot, 'kind' | 'study'>): boolean => SKIPPABLE.has(slot.kind) && slot.study !== 'office';
export const canTarget = (slot: Pick<Slot, 'kind' | 'study' | 'skipped'>): boolean =>
  TARGETS.has(slot.kind) && slot.study !== 'office' && !slot.skipped;

/** The edit for a date, or undefined when there is nothing in it. */
export function dayEditFor(state: AppState, date: string): DayEdit | undefined {
  const e = state.dayEdits[date];
  if (!e) return undefined;
  const any =
    Object.keys(e.starts ?? {}).length > 0 ||
    (e.skipped?.length ?? 0) > 0 ||
    Object.keys(e.moves ?? {}).length > 0 ||
    (e.shift ?? 0) > 0 ||
    Boolean(e.busy);
  return any ? e : undefined;
}

/** Evening shifts he can pick for a day, in minutes. */
export const SHIFT_CHOICES = [30, 45, 60] as const;

/** The evening starts at the first study block from 17:00 on: block 1 on a weekday. */
const EVENING_FROM = dayClock('17:00');

/** The index of the first block a shift moves, or -1 when the day has no evening study block. */
export function shiftFrom(slots: Slot[]): number {
  return slots.findIndex((s) => s.kind === 'study' && s.study !== 'office' && dayClock(s.start) >= EVENING_FROM);
}

/** Every block from the evening on starts `minutes` later; the block before stretches, the night shortens. */
function shiftEvening(slots: Slot[], minutes: number): void {
  const k = shiftFrom(slots);
  if (k < 0 || minutes <= 0) return;
  const prev = slots[k - 1];
  for (let i = k; i < slots.length; i += 1) {
    const s = slots[i] as Slot;
    s.start = toHHMM(toMinutes(s.start) + minutes);
    if (s.kind !== 'sleep') s.end = toHHMM(toMinutes(s.end) + minutes);
    s.edited = true;
  }
  if (prev) {
    prev.end = (slots[k] as Slot).start;
    prev.edited = true;
  }
}

/** The block before `i` when the two touch (the first block's is the night before). */
function previousOf(slots: Slot[], i: number): Slot | null {
  const prev = slots[i === 0 ? slots.length - 1 : i - 1];
  const slot = slots[i];
  return prev && slot && prev !== slot && prev.end === slot.start ? prev : null;
}

/** The earliest and latest start a block can take without squeezing a neighbour under five minutes. */
export function boundaryRange(slots: Slot[], i: number): { min: string; max: string } | null {
  const slot = slots[i];
  if (!slot) return null;
  const prev = previousOf(slots, i);
  const from = prev ? prev.start : slot.start;
  return { min: toHHMM(toMinutes(from) + MIN_BLOCK), max: toHHMM(toMinutes(slot.end) - MIN_BLOCK) };
}

/** True when block `i` may start at `t`: inside the span of it and the block before, neither under five minutes. */
export function boundaryOk(slots: Slot[], i: number, t: string): boolean {
  const slot = slots[i];
  if (!slot || !HHMM.test(t)) return false;
  const prev = previousOf(slots, i);
  if (!prev) {
    const left = forwardMinutes(t, slot.end);
    return left >= MIN_BLOCK && left <= blockMinutes(slot.start, slot.end) + forwardMinutes(t, slot.start);
  }
  const into = forwardMinutes(prev.start, t);
  const span = forwardMinutes(prev.start, slot.end);
  return into >= MIN_BLOCK && span - into >= MIN_BLOCK;
}

/** A block's span on the mission clock, with the night's sleep running past midnight to the morning. */
function span(s: Slot): [number, number] {
  const a = dayClock(s.start);
  const b = dayClock(s.end);
  return [a, b <= a ? b + 1440 : b];
}

/** Cuts the blocks the busy window overlaps (splitting one that holds it whole) and puts the window in. */
function blockOut(slots: Slot[], busy: BusyWindow): Slot[] {
  const from = dayClock(busy.start);
  const to = dayClock(busy.end) > from ? dayClock(busy.end) : dayClock(busy.end) + 1440;
  const out: Slot[] = [];
  for (const s of slots) {
    const [a, b] = span(s);
    if (b <= from || a >= to) out.push(s);
    else if (a < from && b > to) out.push({ ...s, end: busy.start, edited: true }, { ...s, id: `${s.id}~2`, start: busy.end, items: [], used: 0, edited: true });
    else if (a < from) out.push({ ...s, end: busy.start, edited: true });
    else if (b > to) out.push({ ...s, start: busy.end, edited: true });
  }
  out.push({
    id: 'busy',
    label: busy.label,
    kind: 'free',
    start: busy.start,
    end: busy.end,
    capacity: 0,
    items: [],
    used: 0,
    note: 'Blocked out for this day. The plan works around it; what no longer fits continues tomorrow.',
    edited: true,
  });
  return out.sort((x, y) => span(x)[0] - span(y)[0]);
}

/** The day's blocks with his start times and skips applied. Returns new objects. */
export function applyDayEdit(slots: Slot[], edit?: DayEdit): Slot[] {
  if (!edit) return slots;
  let out = slots.map((s) => ({ ...s }));
  if (edit.shift) shiftEvening(out, edit.shift);
  if (edit.busy) out = blockOut(out, edit.busy);
  out.forEach((slot, i) => {
    const t = edit.starts?.[slot.id];
    if (!t || t === slot.start || !boundaryOk(out, i, t)) return;
    const prev = previousOf(out, i);
    if (prev) {
      prev.end = t;
      prev.edited = true;
    }
    slot.start = t;
    slot.edited = true;
  });
  const skipped = new Set(edit.skipped ?? []);
  for (const s of out) {
    if (s.study && s.study !== 'office' && s.study !== 'review') s.capacity = blockMinutes(s.start, s.end);
    if (skipped.has(s.id) && canSkip(s)) {
      s.skipped = true;
      s.capacity = 0;
    }
  }
  return out;
}

/**
 * Puts each task he moved into the block he chose, whole, even past the
 * block's length (he asked for it there). Returns the tasks left to place.
 */
export function placePinned(slots: Slot[], items: SlotItem[], edit?: DayEdit): SlotItem[] {
  const moves = edit?.moves;
  if (!moves) return items;
  const rest: SlotItem[] = [];
  for (const item of items) {
    const target = moves[item.id];
    const slot = target && target !== TOMORROW ? slots.find((s) => s.id === target && canTarget(s)) : undefined;
    if (!slot) {
      rest.push(item);
      continue;
    }
    slot.items.push({ ...item, pinned: true });
    slot.used += item.minutes;
  }
  return rest;
}

/* ---------- mutations (apply inside storage.update) ------------------------ */

const editOf = (draft: AppState, date: string): DayEdit => (draft.dayEdits[date] ??= {});

/** Drops empty parts, and the whole edit when nothing is left. */
function tidy(draft: AppState, date: string): void {
  const e = draft.dayEdits[date];
  if (!e) return;
  if (e.starts && Object.keys(e.starts).length === 0) delete e.starts;
  if (e.skipped && e.skipped.length === 0) delete e.skipped;
  if (e.moves && Object.keys(e.moves).length === 0) delete e.moves;
  if (e.shift !== undefined && e.shift <= 0) delete e.shift;
  if (e.busy === undefined) delete e.busy;
  if (Object.keys(e).length === 0) delete draft.dayEdits[date];
}

/** Blocks out a time that day (a company dinner, a meeting); null gives it back. */
export function setBusy(draft: AppState, date: string, busy: BusyWindow | null): void {
  const e = editOf(draft, date);
  if (busy && HHMM.test(busy.start) && HHMM.test(busy.end) && busy.start !== busy.end) {
    e.busy = { start: busy.start, end: busy.end, label: busy.label.trim().slice(0, 60) || 'Busy' };
  } else delete e.busy;
  tidy(draft, date);
}

/** That day's evening starts `minutes` later (a freelance call); null or 0 puts it back. */
export function setEveningShift(draft: AppState, date: string, minutes: number | null): void {
  const e = editOf(draft, date);
  if (minutes && minutes > 0) e.shift = minutes;
  else delete e.shift;
  tidy(draft, date);
}

/** A block starts at `hhmm` that day; null puts it back to the usual time. */
export function setBlockStart(draft: AppState, date: string, slotId: string, hhmm: string | null): void {
  const e = editOf(draft, date);
  if (hhmm && HHMM.test(hhmm)) (e.starts ??= {})[slotId] = hhmm;
  else if (e.starts) delete e.starts[slotId];
  tidy(draft, date);
}

export function setSkipped(draft: AppState, date: string, slotId: string, skipped: boolean): void {
  const e = editOf(draft, date);
  const set = new Set(e.skipped ?? []);
  if (skipped) set.add(slotId);
  else set.delete(slotId);
  e.skipped = [...set];
  tidy(draft, date);
}

/**
 * Moves a task to a block that day, to tomorrow, or (null) back to wherever
 * the planner puts it. Off to tomorrow also leaves the day's planned list, so
 * the day is scored on what he actually kept; bringing it back restores it.
 */
export function moveItem(draft: AppState, date: string, itemId: string, target: string | null): void {
  const e = editOf(draft, date);
  const was = e.moves?.[itemId];
  if (target) (e.moves ??= {})[itemId] = target;
  else if (e.moves) delete e.moves[itemId];
  const log = draft.days[date];
  if (log && target === TOMORROW) log.planned = log.planned.filter((id) => id !== itemId);
  if (log && was === TOMORROW && target !== TOMORROW && !log.planned.includes(itemId)) log.planned.push(itemId);
  tidy(draft, date);
}

/** Back to his usual day. Tasks sent to tomorrow come back to it. */
export function resetDay(draft: AppState, date: string): void {
  const log = draft.days[date];
  for (const [id, target] of Object.entries(draft.dayEdits[date]?.moves ?? {})) {
    if (log && target === TOMORROW && !log.planned.includes(id)) log.planned.push(id);
  }
  delete draft.dayEdits[date];
}
