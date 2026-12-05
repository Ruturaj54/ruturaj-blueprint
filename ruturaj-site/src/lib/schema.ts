import type { DsaAttempt, DeepWorkSession, TaskState, Priority } from '@/engine/types';
import type {
  WorkoutLog,
  DayLog,
  ActivityLog,
  DayEdit,
  FocusSession,
  WakeLog,
  WorkAchievement,
  Application,
  HealthState,
  WeeklyReview,
} from './records';
import { DEFAULT_SETTINGS, type Settings } from './settings';

export { SETTINGS_VERSION, DEFAULT_SETTINGS, PREFERENCE_KEYS, MAX_ALARMS } from './settings';
export type { Settings, Theme } from './settings';

export type {
  WorkoutKind,
  WorkoutLog,
  DayLog,
  ActivityLog,
  DayEdit,
  FocusSession,
  WakeLog,
  WorkAchievement,
  ApplicationStage,
  Application,
  LabValue,
  Supplement,
  HealthState,
  WeeklyReview,
} from './records';

export const STATE_VERSION = 3;

/**
 * Bumped when stored progress must be discarded rather than migrated.
 *
 * Epoch 5 (28 Oct 2026): the first clean restart.
 *
 * Epoch 6 (23 Nov 2026): the restart he asked for when he got serious about
 * surprise prep. Old course ticks, day logs, DSA attempts and deep-work
 * sessions go. What stays: his preferences, the prep tracker, the work log,
 * applications, and every real-life record (runs, daily activity, weight,
 * labs). If Day 1 had been pressed it re-anchors to the day the app (or the
 * next mail) first reads the new epoch, so that day is Day 1. The prep window
 * goes to the tracker's full 28 days, because his weekday prep block is now
 * two hours rather than five.
 *
 * Epoch 7 (29 Nov 2026): the restart after an inconsistent week. Day 1 is
 * the day the app is next opened; surprise prep pauses so the courses come
 * first. See freshForNewEpoch in restart.ts.
 *
 * Epoch 8 (1 Dec 2026): December starts clean, as he asked. Day 1 is 1 Dec
 * (EPOCH_DAY1), even for a copy that first reads the new version later (the
 * Home Screen app keeps its own storage, a browser left closed, the mails
 * before any device has synced); course ticks, the sheets, the prep tracker
 * and every real-life record stay, and so do the logs from Day 1 on.
 *
 * Epoch 9 (2 Dec 2026): he could not start on 1 or 2 Dec and asked for Day 1
 * to be Thursday 3 Dec, the morning he begins. Every copy restarts with Day 1
 * on 3 Dec: one that reads it on 2 Dec shows "Day 1 is tomorrow", a later one
 * keeps its logs from 3 Dec on. Kept as in epoch 8.
 *
 * Epoch 10 (5 Dec 2026): freelance and office work took 3 and 4 Dec, and on
 * Saturday evening he asked for a clean Day 1 that night: back from a late run
 * at about 10 PM, one lecture, then sleep. Day 1 is Saturday 5 Dec; a copy
 * that reads it that evening gets the late restart block (kickoffFor). Kept as
 * in epoch 8.
 */
export const DATA_EPOCH = 10;

/** Day 1 of the current epoch: every copy restarted for it starts here. */
export const EPOCH_DAY1 = '2026-12-05';

/* ---------- program: Day 1, phases ---------------------------------------- */

export type ProgramPhase = 'amazon' | 'general';

/** Runs are in the morning; a weekday can move it to the evening once, or be marked rest. */
export type ExerciseOverride = 'rest' | 'evening';

export interface Program {
  /** Day 1, set by the explicit "Start Day 1" action. Absent = not started. */
  startedOn?: string;
  phase: ProgramPhase;
  /** Surprise-prep window in days (the Amazon tracker), plus any extensions. */
  amazonWindowDays: number;
  amazonExtendedDays: number;
  amazonCompletedOn?: string;
  /** Set while surprise prep is paused (not finished) so the courses come first. */
  amazonPausedOn?: string;
  /** A restart made in the afternoon: that day's remaining hours become study blocks from `from`. */
  kickoff?: { date: string; from: string };
  /** Day 1 of the general roadmap; set when the Amazon phase is marked complete. */
  generalStartedOn?: string;
}

/* ---------- Amazon SDE-1 ---------------------------------------------------- */

export type AmazonStage = 'awaiting_invite' | 'interview_scheduled' | 'interview_done';
export type AmazonOutcome = 'independent' | 'hint' | 'reviewed';

export interface AmazonItemLog {
  doneOn: string;
  outcome?: AmazonOutcome;
  minutes?: number;
  note?: string;
  /** Next cold re-solve date, from the spaced-revision rules. */
  revisitOn?: string;
  revisits: number;
  /** What each re-solve overwrote, newest last, so a mis-tap can be reverted. */
  history?: Array<{ on: string; outcome?: AmazonOutcome; revisitOn?: string }>;
}

export interface AmazonState {
  stage: AmazonStage;
  /** Online assessment date, as he reported it. */
  oaDate: string;
  interviewDate?: string;
  interviewNote?: string;
  /** Curriculum item key -> log. Only a logged outcome counts; opening does not. */
  items: Record<string, AmazonItemLog>;
  /** Frequency-list extras (xkey) -> date ticked. */
  extras: Record<string, string>;
  /** Topic coverage ids he marked solid, so their basics drop to optional. */
  solidTopics: string[];
}

export interface AppState {
  version: number;
  dataEpoch: number;
  updatedAt: string;
  program: Program;
  amazon: AmazonState;
  foundation: Record<string, boolean>;
  foundationUnlockedAt?: string;
  foundationOverride?: boolean;
  tasks: Record<string, TaskState>;
  days: Record<string, DayLog>;
  praiseSeen: Record<string, boolean>;
  habits: Record<string, string[]>;
  dsa: DsaAttempt[];
  deepWork: DeepWorkSession[];
  runs: WorkoutLog[];
  /** ISO date -> 'rest' when that day's run is skipped on purpose. */
  exerciseOverrides: Record<string, ExerciseOverride>;
  /** ISO date -> the day's movement numbers (steps, km, calories). */
  activity: Record<string, ActivityLog>;
  /** ISO date -> his edits to that day's timetable (block times, skips, moved tasks). */
  dayEdits: Record<string, DayEdit>;
  /** The focus session running or paused, if any. */
  focus?: FocusSession;
  /** Alarms he got up to, by the alarm's date. */
  wake: Record<string, WakeLog[]>;
  /** One-off changes already applied to his data (src/lib/one-off.ts), so each runs once. */
  applied: string[];
  /** Switch-plan step id -> the date he ticked it (résumé, profile, referrals...). */
  switchSteps: Record<string, string>;
  work: WorkAchievement[];
  applications: Application[];
  health: HealthState;
  settings: Settings;
  weeklyReviews: Record<string, WeeklyReview>;
}

/** The tracker's own length: 28 days fits its plan into a two-hour weekday prep block. */
export const PREP_WINDOW_DAYS = 28;

/** The courses are the programme; surprise prep runs only when he resumes it (Settings). */
export const DEFAULT_PROGRAM: Program = {
  phase: 'general',
  amazonWindowDays: PREP_WINDOW_DAYS,
  amazonExtendedDays: 0,
};

export const DEFAULT_AMAZON: AmazonState = {
  stage: 'awaiting_invite',
  oaDate: '2026-10-19',
  items: {},
  extras: {},
  solidTopics: [],
};

export function defaultState(): AppState {
  return {
    version: STATE_VERSION,
    dataEpoch: DATA_EPOCH,
    // "Never written": a fresh device must lose to any real copy on the server.
    updatedAt: new Date(0).toISOString(),
    program: { ...DEFAULT_PROGRAM },
    amazon: { ...DEFAULT_AMAZON, items: {}, extras: {}, solidTopics: [] },
    foundation: {},
    tasks: {},
    days: {},
    praiseSeen: {},
    habits: {},
    dsa: [],
    deepWork: [],
    runs: [],
    exerciseOverrides: {},
    activity: {},
    dayEdits: {},
    wake: {},
    applied: [],
    switchSteps: {},
    work: [],
    applications: [],
    health: { supplements: [], labs: [], sleep: {}, adherence: {}, focus: [], weight: {} },
    settings: { ...DEFAULT_SETTINGS },
    weeklyReviews: {},
  };
}

export const PRIORITY_LABEL: Record<Priority, string> = {
  P0: 'Must do',
  P1: 'High value',
  P2: 'Useful',
  P3: 'Optional',
};

export function isStaleEpoch(state: AppState): boolean {
  return state.dataEpoch < DATA_EPOCH;
}
