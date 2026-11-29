import type { AppState } from '@/lib/schema';
import { buildSchedule, daySlots, dayTypeFor, scheduleSettingsFor, type DaySchedule, type Slot, type SlotItem } from './schedule';
import { exerciseSlotFor } from './fitness';
import { dayModeFor } from './today-items';
import { applyDayEdit, dayEditFor } from './day-edit';

/**
 * One way to ask for a date's timetable, used by My Day, the Now card, the
 * editors, Focus and both mails: the usual day for that date (restart day,
 * rest morning, phase labels) with his day edits applied.
 */
export function scheduleFor(state: AppState, date: string, items: SlotItem[]): DaySchedule {
  return buildSchedule(
    scheduleSettingsFor(state, date),
    items,
    dayTypeFor(state, date),
    exerciseSlotFor(state, date),
    dayModeFor(state, date),
    dayEditFor(state, date),
  );
}

/** The date's blocks with his edits and no work placed. */
export function slotsFor(state: AppState, date: string): Slot[] {
  const blocks = daySlots(scheduleSettingsFor(state, date), dayTypeFor(state, date), exerciseSlotFor(state, date), dayModeFor(state, date));
  return applyDayEdit(blocks, dayEditFor(state, date));
}

/** The usual blocks for the date, before any edit: what "reset" goes back to. */
export function usualSlotsFor(state: AppState, date: string): Slot[] {
  return daySlots(scheduleSettingsFor(state, date), dayTypeFor(state, date), exerciseSlotFor(state, date), dayModeFor(state, date));
}
