/**
 * His settings: the timetable the whole day is built from, mail times,
 * study preferences and appearance. Split out of schema.ts (which re-exports
 * everything here) so each file stays readable.
 */

/**
 * Timetable keys were renamed on 25 Oct 2026 (v2), his day was rebuilt on
 * 23 Nov 2026 (v3) and again on 30 Nov 2026 (v4: wake 09:00 and a home
 * workout, three study blocks, the run at 19:30, sleep at 02:00). An older
 * blob keeps its preferences and takes the new timetable.
 */
export const SETTINGS_VERSION = 4;

/** Light is the default; system follows the device. */
export type Theme = 'light' | 'dark' | 'system';

export interface Settings {
  settingsVersion: number;
  name: string;
  /* weekday timetable, 24h "HH:MM" IST */
  wakeTime: string;
  /** The morning home workout. */
  exerciseStart: string;
  exerciseEnd: string;
  /** Leaving home to leaving the office. */
  officeStart: string;
  officeEnd: string;
  /** Spare light study at the office; 0 by default. */
  officeStudyHours: number;
  /** Block 1: the AI track. Starts after the trip home from officeEnd. */
  studyBlock1Start: string;
  studyBlock1End: string;
  /** Weekend startup and freelance blocks; off gives that time back as free time. */
  freelanceEnabled: boolean;
  /** The run on a weekday runs from studyBlock1End to dinnerStart. */
  dinnerStart: string;
  /** Block 2: Java DSA, then the DSA sheet (its last 45 minutes). */
  studyBlock2Start: string;
  studyBlock2End: string;
  /** The walk (and the call home) runs from studyBlock2End to walkEnd. */
  walkEnd: string;
  /** Block 3, from walkEnd: the AI track again, system design, then revise and plan. */
  studyBlock3End: string;
  studyBlock3Enabled: boolean;
  /* weekend */
  weekendWakeTime: string;
  weekendSleepTime: string;
  /* exercise */
  /** The evening walk he aims for, in km. */
  walkTargetKm: number;
  /** During surprise prep, the lecture block holds the next Apna College module. */
  parallelLecture: boolean;
  /* the switch */
  /** Two years in his current role: the plan's anchor for applications (YYYY-MM-DD). */
  twoYearMark: string;
  /** From this date the Sunday 21:00 block is story prep (STAR), two stories a week. */
  storiesFrom: string;
  /* email */
  timezone: string;
  morningEmailTime: string;
  eveningEmailTime: string;
  emailEnabled: boolean;
  /* study */
  deepWorkMinutes: number;
  dsaTargetPerDay: number;
  /* appearance */
  theme: Theme;
}

/**
 * His day as he described it on 30 Nov 2026: up at 09:00 with a home workout,
 * the office until 17:00, study 17:30 to 19:30, a run at 19:30, dinner until
 * 21:15, study until 23:15, a walk until midnight, study until 02:00, then
 * seven hours of sleep. Apna College AI/ML gets about three hours a day,
 * Java DSA and the DSA sheet two, system design the rest.
 */
export const DEFAULT_SETTINGS: Settings = {
  settingsVersion: SETTINGS_VERSION,
  name: 'Ruturaj',
  wakeTime: '09:00',
  exerciseStart: '09:10',
  exerciseEnd: '09:40',
  officeStart: '10:15',
  officeEnd: '17:00',
  officeStudyHours: 0,
  studyBlock1Start: '17:30',
  studyBlock1End: '19:30',
  freelanceEnabled: true,
  dinnerStart: '20:30',
  studyBlock2Start: '21:15',
  studyBlock2End: '23:15',
  walkEnd: '00:00',
  studyBlock3End: '02:00',
  studyBlock3Enabled: true,
  weekendWakeTime: '09:00',
  weekendSleepTime: '23:45',
  walkTargetKm: 5,
  parallelLecture: true,
  twoYearMark: '2027-01-15',
  storiesFrom: '2027-01-03',
  timezone: 'Asia/Kolkata',
  morningEmailTime: '08:45',
  eveningEmailTime: '17:15',
  emailEnabled: true,
  deepWorkMinutes: 50,
  dsaTargetPerDay: 3,
  theme: 'light',
};

/** Preferences that survive a timetable migration or an epoch change. */
export const PREFERENCE_KEYS = ['emailEnabled', 'dsaTargetPerDay', 'deepWorkMinutes', 'name', 'theme', 'walkTargetKm', 'twoYearMark', 'storiesFrom'] as const;
