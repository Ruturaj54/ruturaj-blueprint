import type { AppState, Settings } from '@/lib/schema';
import { DEFAULT_SETTINGS } from '@/lib/schema';
import { ROUTINES, type DayType, type EntryKind, type StudyRole, type Condition } from '@/data/routine';
import type { DayEdit } from '@/lib/records';
import { weekdayOf } from './dates';
import { FOUNDATION_SUBJECTS } from '@/data/foundation';
import { HHMM, toMinutes, toHHMM, blockMinutes, dayClock } from './clock';
import { applyDayEdit, placePinned } from './day-edit';

export { blockMinutes, dayClock, formatHM, formatRange } from './clock';

/**
 * Turns the day's work into the whole day's timetable.
 *
 * Every entry of the routine is returned (wake, run, office, meals, walk,
 * sleep) and the study entries are filled with the day's items by role:
 * surprise prep in the deep block, the lecture in the lecture block, spill-over
 * into the lighter blocks. Capacity is real; a long item spills into the next
 * block, and only what fits nowhere today is reported as continuing tomorrow.
 * It is never silently dropped.
 */

/**
 * When the day's run is: in the evening on a weekday (after block 1), in the
 * morning at the weekend, or a planned rest. Weekday mornings hold the home
 * workout either way.
 */
export type ExerciseSlot = 'morning' | 'evening' | 'rest';

/** Which labels the study blocks wear: surprise prep, or the general roadmap after it. */
export type DayMode = 'prep' | 'general';

/**
 * amazon/revision/lecture: surprise prep. ai, alpha, recall: the two daily
 * tracks and revision. sheet, design, story: the day's DSA sheet problems,
 * system design topic and STAR stories.
 */
export type ItemKind = 'amazon' | 'revision' | 'lecture' | 'course' | 'build' | 'dsa' | 'ai' | 'alpha' | 'recall' | 'design' | 'story' | 'sheet';

export interface SlotItem {
  id: string;
  title: string;
  context: string;
  minutes: number;
  kind: ItemKind;
  totalMinutes?: number;
  partial?: boolean;
  carried?: boolean;
  /** He moved it into this block himself (day editor). */
  pinned?: boolean;
}

export interface Slot {
  id: string;
  label: string;
  kind: EntryKind;
  study?: StudyRole;
  start: string;
  end: string;
  capacity: number;
  items: SlotItem[];
  used: number;
  note: string;
  /** Its times differ from his usual day because of a day edit. */
  edited?: boolean;
  /** Skipped for this day: the time stays, nothing is placed in it. */
  skipped?: boolean;
}

export interface DaySchedule {
  dayType: DayType;
  slots: Slot[];
  totalPlanned: number;
  totalCapacity: number;
  overflow: SlotItem[];
}

/** Settings plus the restart-day start, whether story prep has begun and whether Apna (Course 1) is still open. */
export type ScheduleSettings = Settings & { kickoffFrom?: string; storiesActive?: boolean; apnaOpen?: boolean };

/** "HH:MM", a Settings key, or a key plus a minute offset ("walkEnd+30"). */
export function resolveTime(ref: string, settings: ScheduleSettings): string {
  if (HHMM.test(ref)) return ref;
  const match = /^([A-Za-z0-9]+)([+-]\d+)?$/.exec(ref);
  if (!match) return '00:00';
  const key = match[1] as keyof ScheduleSettings;
  const isTime = (v: unknown): v is string => typeof v === 'string' && HHMM.test(v);
  const raw = settings[key];
  const fallback = key === 'kickoffFrom' || key === 'storiesActive' || key === 'apnaOpen' ? undefined : DEFAULT_SETTINGS[key];
  const base = isTime(raw) ? raw : isTime(fallback) ? fallback : '00:00';
  return toHHMM(toMinutes(base) + Number(match[2] ?? 0));
}

export function dayTypeOf(iso: string): DayType {
  const dow = weekdayOf(iso);
  return dow === 6 ? 'saturday' : dow === 0 ? 'sunday' : 'weekday';
}

/** The day type with the restart kickoff applied. */
export function dayTypeFor(state: AppState, iso: string): DayType {
  return state.program.kickoff?.date === iso ? 'kickoff' : dayTypeOf(iso);
}

/** True while Apna College Prime AI/ML (Course 1) has mandatory modules open. */
export function apnaOpen(state: AppState): boolean {
  return FOUNDATION_SUBJECTS.some((s) => s.tier === 1 && s.milestones.some((m) => m.mandatory && !state.foundation[m.id]));
}

/** The settings the timetable for `iso` is built from. */
export function scheduleSettingsFor(state: AppState, iso: string): ScheduleSettings {
  const k = state.program.kickoff;
  return {
    ...state.settings,
    storiesActive: iso >= state.settings.storiesFrom,
    apnaOpen: apnaOpen(state),
    ...(k?.date === iso ? { kickoffFrom: k.from } : {}),
  };
}

function conditionHolds(when: Condition | undefined, exercise: ExerciseSlot, settings: ScheduleSettings): boolean {
  switch (when) {
    case 'kick-long':
    case 'kick-short': {
      const from = toMinutes(settings.kickoffFrom ?? settings.studyBlock1Start);
      const long = from + 180 <= toMinutes(settings.dinnerStart);
      return when === 'kick-long' ? long : !long;
    }
    case undefined: return true;
    case 'run': return exercise !== 'rest';
    case 'rest': return exercise === 'rest';
    // The hour after midnight is AI while Apna runs, DSA after; both need block 3 on.
    case 'apna': return settings.studyBlock3Enabled && settings.apnaOpen !== false;
    case 'noapna': return settings.studyBlock3Enabled && settings.apnaOpen === false;
    case 'stories': return settings.storiesActive === true;
    case 'nostories': return settings.storiesActive !== true;
    case 'block3': return settings.studyBlock3Enabled;
    case 'noblock3': return !settings.studyBlock3Enabled;
    case 'freelance': return settings.freelanceEnabled;
    case 'nofreelance': return !settings.freelanceEnabled;
  }
}

/** The day's entries after conditions, with their study capacity in minutes. */
export function daySlots(settings: ScheduleSettings, dayType: DayType, exercise: ExerciseSlot = 'morning', mode: DayMode = 'prep'): Slot[] {
  const slots: Slot[] = ROUTINES[dayType]
    .filter((e) => conditionHolds(e.when, exercise, settings))
    .map((e) => {
      const start = resolveTime(e.start, settings);
      const end = resolveTime(e.end, settings);
      const capacity =
        e.study === 'office'
          ? Math.round(settings.officeStudyHours * 60)
          : e.study && e.study !== 'review'
            ? blockMinutes(start, end)
            : 0;
      const label = mode === 'general' && e.general ? e.general : e.label;
      return { id: e.id, label, kind: e.kind, study: e.study, start, end, capacity, items: [], used: 0, note: e.note };
    });
  // A block squeezed to nothing by the settings (Sunday's free time after a late wake) is not shown.
  return slots.filter((x) => x.kind === 'sleep' || blockMinutes(x.start, x.end) > 0);
}

/** Study minutes available on a day of this type. Office spare time is excluded. */
export function studyCapacity(settings: ScheduleSettings, dayType: DayType, exercise: ExerciseSlot = 'morning'): number {
  return daySlots(settings, dayType, exercise)
    .filter((s) => s.capacity > 0 && s.study !== 'office')
    .reduce((n, s) => n + s.capacity, 0);
}

/** Minutes in the blocks of one role, e.g. the lecture blocks that surprise prep leaves alone. */
export function roleCapacity(settings: ScheduleSettings, dayType: DayType, role: StudyRole, exercise: ExerciseSlot = 'morning'): number {
  return daySlots(settings, dayType, exercise)
    .filter((s) => s.study === role)
    .reduce((n, s) => n + s.capacity, 0);
}

/**
 * Where each kind of work may go, in order of preference. Surprise prep fills
 * the deep block first and reaches the lecture block only as a last resort
 * (when the parallel lecture is off); the lecture itself never leaves it.
 */
const PLACEMENT: Record<ItemKind, StudyRole[]> = {
  amazon: ['deep', 'sheet', 'dsa', 'course', 'light', 'lecture'],
  revision: ['deep', 'sheet', 'dsa', 'course', 'light', 'lecture'],
  lecture: ['lecture'],
  course: ['lecture', 'course', 'office', 'deep', 'light'],
  build: ['deep', 'course', 'light', 'lecture'],
  dsa: ['dsa', 'deep', 'course', 'lecture'],
  ai: ['deep', 'course', 'light', 'lecture'],
  recall: ['deep', 'course', 'light', 'lecture'],
  alpha: ['lecture', 'dsa', 'light', 'deep'],
  design: ['design'],
  story: ['stories'],
  // The sheet's own block first; once Alpha is done it also takes the Java DSA blocks.
  sheet: ['sheet', 'lecture', 'dsa', 'light'],
};

/**
 * The blocks each daily track owns: on a weekday AI has the 17:30 block and
 * the first hour after midnight, Java DSA the after-dinner block; at the
 * weekend AI also takes the lecture block. The planner's budgets are these
 * real minutes.
 */
export function trackRoles(track: 'ai' | 'dsa', dayType: DayType): StudyRole[] {
  const aiGetsLecture = dayType === 'saturday' || dayType === 'sunday';
  if (track === 'ai') return aiGetsLecture ? ['deep', 'course', 'lecture'] : ['deep', 'course'];
  return aiGetsLecture ? ['dsa', 'light'] : ['lecture', 'dsa', 'light'];
}

const uniq = (roles: StudyRole[]): StudyRole[] => roles.filter((r, i) => roles.indexOf(r) === i);

/** A track's own blocks first, then spill-over into the other track's. */
function placementFor(kind: ItemKind, dayType: DayType): StudyRole[] {
  // AI never spills into Java DSA's blocks; what does not fit continues tomorrow.
  if (kind === 'ai' || kind === 'recall') return uniq([...trackRoles('ai', dayType), 'light']);
  if (kind === 'alpha') return uniq([...trackRoles('dsa', dayType), 'lecture', 'deep']);
  return PLACEMENT[kind];
}

/** A sliver shorter than this is not a plan, so a long item skips it. */
const MIN_PIECE_MINUTES = 20;

export function buildSchedule(
  settings: ScheduleSettings,
  items: SlotItem[],
  dayType: DayType,
  exercise: ExerciseSlot = 'morning',
  mode: DayMode = 'prep',
  edit?: DayEdit,
): DaySchedule {
  // His edits first: block times and skips, then the tasks he moved by hand.
  const slots = applyDayEdit(daySlots(settings, dayType, exercise, mode), edit);
  const placeable = placePinned(slots, items, edit);
  const overflow: SlotItem[] = [];
  // The lecture claims its block before prep can spill into it.
  const ordered = [...placeable.filter((i) => i.kind === 'lecture'), ...placeable.filter((i) => i.kind !== 'lecture')];

  for (const item of ordered) {
    const order = placementFor(item.kind, dayType).flatMap((role) => slots.filter((x) => x.study === role && x.capacity > 0));
    let remaining = item.minutes;
    const pieces: Array<{ slot: Slot; minutes: number }> = [];
    for (const slot of order) {
      if (remaining <= 0) break;
      let take = Math.min(slot.capacity - slot.used, remaining);
      if (take <= 0 || (take < MIN_PIECE_MINUTES && take < remaining)) continue;
      // A sliver left over (a 90-minute module with 75 minutes of room) runs
      // the block a few minutes long rather than splitting across the walk.
      if (remaining - take > 0 && remaining - take < MIN_PIECE_MINUTES) take = remaining;
      pieces.push({ slot, minutes: take });
      slot.used += take;
      remaining -= take;
    }
    const split = pieces.length > 1 || remaining > 0;
    for (const { slot, minutes } of pieces) slot.items.push({ ...item, minutes, totalMinutes: item.minutes, partial: split });
    if (remaining > 0) overflow.push({ ...item, minutes: remaining, totalMinutes: item.minutes, partial: true });
  }

  return {
    dayType,
    slots,
    totalPlanned: slots.reduce((n, x) => n + x.used, 0),
    totalCapacity: slots.reduce((n, x) => n + x.capacity, 0),
    overflow,
  };
}

/** The entry happening at `hhmm`, or null between entries. */
export function slotAt(slots: Slot[], hhmm: string): Slot | null {
  const now = dayClock(hhmm);
  for (const slot of slots) {
    if (blockMinutes(slot.start, slot.end) === 0) continue;
    const a = dayClock(slot.start);
    let b = dayClock(slot.end);
    if (b <= a) b += 1440;
    if ((now >= a && now < b) || (now + 1440 >= a && now + 1440 < b)) return slot;
  }
  return null;
}

/** The first entry that has not started yet at `hhmm`. */
export function nextSlot(slots: Slot[], hhmm: string): Slot | null {
  const now = dayClock(hhmm);
  return slots.find((x) => dayClock(x.start) > now) ?? null;
}

/** Hours of sleep the weekday settings allow. */
export function weekdaySleepHours(settings: Settings): number {
  const end = settings.studyBlock3Enabled ? settings.studyBlock3End : settings.walkEnd;
  return Math.round((blockMinutes(end, settings.wakeTime) / 60) * 10) / 10;
}
