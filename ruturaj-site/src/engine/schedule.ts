import type { AppState, Settings } from '@/lib/schema';
import { DEFAULT_SETTINGS } from '@/lib/schema';
import { ROUTINES, type DayType, type EntryKind, type StudyRole, type Condition } from '@/data/routine';
import { weekdayOf, DAY_START_HOUR } from './dates';
import { FOUNDATION_SUBJECTS } from '@/data/foundation';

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

/** Runs are morning-only; a day can be marked rest. */
export type ExerciseSlot = 'morning' | 'rest';

/** Which labels the study blocks wear: surprise prep, or the general roadmap after it. */
export type DayMode = 'prep' | 'general';

/** amazon/revision/lecture: surprise prep. ai, alpha, recall: the two daily tracks and revision. */
export type ItemKind = 'amazon' | 'revision' | 'lecture' | 'course' | 'build' | 'dsa' | 'ai' | 'alpha' | 'recall';

export interface SlotItem {
  id: string;
  title: string;
  context: string;
  minutes: number;
  kind: ItemKind;
  totalMinutes?: number;
  partial?: boolean;
  carried?: boolean;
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
}

export interface DaySchedule {
  dayType: DayType;
  slots: Slot[];
  totalPlanned: number;
  totalCapacity: number;
  overflow: SlotItem[];
}

const HHMM = /^\d{1,2}:\d{2}$/;

const toMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

const toHHMM = (minutes: number): string => {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** Handles blocks that cross midnight, e.g. 23:30 → 01:00. */
export function blockMinutes(start: string, end: string): number {
  const a = toMinutes(start);
  const b = toMinutes(end);
  if (b === a) return 0;
  if (b > a) return b - a;
  // Crossing midnight (23:30 -> 01:00, sleep). An inverted pair from a bad
  // setting (20:30 -> 20:00) would read as 23.5 h, so over 14 h counts as empty.
  const wrapped = 24 * 60 - a + b;
  return wrapped > 14 * 60 ? 0 : wrapped;
}

/** Settings plus the restart-day start and whether the AI sprint holds today. */
export type ScheduleSettings = Settings & { kickoffFrom?: string; sprintActive?: boolean };

/** "HH:MM", a Settings key, or a key plus a minute offset ("walkEnd+30"). */
export function resolveTime(ref: string, settings: ScheduleSettings): string {
  if (HHMM.test(ref)) return ref;
  const match = /^([A-Za-z0-9]+)([+-]\d+)?$/.exec(ref);
  if (!match) return '00:00';
  const key = match[1] as keyof ScheduleSettings;
  const isTime = (v: unknown): v is string => typeof v === 'string' && HHMM.test(v);
  const raw = settings[key];
  const fallback = key === 'kickoffFrom' || key === 'sprintActive' ? undefined : DEFAULT_SETTINGS[key];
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

/** True while the AI sprint holds: the setting is on and Course 1 has mandatory modules open. */
export function sprintActive(state: AppState): boolean {
  if (!state.settings.aiSprint) return false;
  return FOUNDATION_SUBJECTS.some((s) => s.tier === 1 && s.milestones.some((m) => m.mandatory && !state.foundation[m.id]));
}

/** The settings the timetable for `iso` is built from. */
export function scheduleSettingsFor(state: AppState, iso: string): ScheduleSettings {
  const k = state.program.kickoff;
  return { ...state.settings, sprintActive: sprintActive(state), ...(k?.date === iso ? { kickoffFrom: k.from } : {}) };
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
    case 'am-run': return exercise === 'morning';
    case 'am-rest': return exercise === 'rest';
    case 'block3': return settings.studyBlock3Enabled;
    case 'noblock3': return !settings.studyBlock3Enabled;
    case 'freelance': return settings.freelanceEnabled;
    case 'nofreelance': return !settings.freelanceEnabled;
  }
}

/** The day's entries after conditions, with their study capacity in minutes. */
export function daySlots(settings: ScheduleSettings, dayType: DayType, exercise: ExerciseSlot = 'morning', mode: DayMode = 'prep'): Slot[] {
  return ROUTINES[dayType]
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
  amazon: ['deep', 'dsa', 'course', 'light', 'lecture'],
  revision: ['deep', 'dsa', 'course', 'light', 'lecture'],
  lecture: ['lecture'],
  course: ['lecture', 'course', 'office', 'deep', 'light'],
  build: ['deep', 'course', 'light', 'lecture'],
  dsa: ['dsa', 'deep', 'course', 'lecture'],
  ai: ['deep', 'course', 'light', 'lecture'],
  recall: ['deep', 'course', 'light', 'lecture'],
  alpha: ['lecture', 'dsa', 'light', 'deep'],
};

/**
 * The blocks each daily track owns: on a weekday AI has the 17:30 block and
 * Java DSA the lecture block; at the weekend (or in the AI sprint) AI also
 * takes the lecture blocks. The planner's budgets are these real minutes.
 */
export function trackRoles(track: 'ai' | 'dsa', dayType: DayType, sprint = false): StudyRole[] {
  // The AI sprint hands the weekday lecture block to the AI track too; the
  // restart day keeps its night block for Java DSA either way.
  const aiGetsLecture = dayType === 'saturday' || dayType === 'sunday' || (sprint && dayType === 'weekday');
  if (track === 'ai') return aiGetsLecture ? ['deep', 'course', 'lecture'] : ['deep', 'course'];
  return aiGetsLecture ? ['dsa', 'light'] : ['lecture', 'dsa', 'light'];
}

const uniq = (roles: StudyRole[]): StudyRole[] => roles.filter((r, i) => roles.indexOf(r) === i);

/** A track's own blocks first, then spill-over into the other track's. */
function placementFor(kind: ItemKind, dayType: DayType, sprint: boolean): StudyRole[] {
  if (kind === 'ai' || kind === 'recall') return uniq([...trackRoles('ai', dayType, sprint), 'light', 'lecture', 'dsa']);
  if (kind === 'alpha') return uniq([...trackRoles('dsa', dayType, sprint), 'lecture', 'deep']);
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
): DaySchedule {
  const slots = daySlots(settings, dayType, exercise, mode);
  const overflow: SlotItem[] = [];
  // The lecture claims its block before prep can spill into it.
  const ordered = [...items.filter((i) => i.kind === 'lecture'), ...items.filter((i) => i.kind !== 'lecture')];

  for (const item of ordered) {
    const order = placementFor(item.kind, dayType, settings.sprintActive === true).flatMap((role) => slots.filter((x) => x.study === role && x.capacity > 0));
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

  const study = slots.filter((x) => x.capacity > 0);
  return {
    dayType,
    slots,
    totalPlanned: study.reduce((n, x) => n + x.used, 0),
    totalCapacity: study.reduce((n, x) => n + x.capacity, 0),
    overflow,
  };
}

/** Minutes on the mission day's own clock: 01:00 sorts after 23:00. */
export function dayClock(hhmm: string): number {
  const m = toMinutes(hhmm);
  return m < DAY_START_HOUR * 60 ? m + 1440 : m;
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

export function formatRange(slot: Pick<Slot, 'start' | 'end'>): string {
  return `${slot.start} – ${slot.end}`;
}

export function formatHM(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/** Hours of sleep the weekday settings allow. */
export function weekdaySleepHours(settings: Settings): number {
  const end = settings.studyBlock3Enabled ? settings.studyBlock3End : settings.walkEnd;
  return Math.round((blockMinutes(end, settings.wakeTime) / 60) * 10) / 10;
}
