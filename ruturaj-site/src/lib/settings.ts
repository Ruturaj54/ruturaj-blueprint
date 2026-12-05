/**
 * His settings: the timetable the whole day is built from, mail times,
 * study preferences and appearance. Split out of schema.ts (which re-exports
 * everything here) so each file stays readable.
 */

/**
 * Timetable keys were renamed on 25 Oct 2026 (v2), his day was rebuilt on
 * 23 Nov 2026 (v3), on 30 Nov 2026 (v4: wake 09:00, three study blocks, the
 * run at 19:30, sleep at 02:00) and on 1 Dec 2026 (v5: wake 07:45, the run
 * 08:00 to 09:00, lights out at midnight). An older blob keeps its
 * preferences and takes the new timetable.
 */
export const SETTINGS_VERSION = 5;

/** Light is the default; system follows the device. */
export type Theme = 'light' | 'dark' | 'system';

export interface Settings {
  settingsVersion: number;
  name: string;
  /* weekday timetable, 24h "HH:MM" IST */
  wakeTime: string;
  /** The morning run and exercise. */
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
  /** After block 1: a 15-minute break, then system design until dinnerStart. */
  dinnerStart: string;
  /** Block 2: Java DSA, then the DSA sheet (its last 45 minutes). */
  studyBlock2Start: string;
  studyBlock2End: string;
  /** The walk (and the call home) runs from studyBlock2End to walkEnd. */
  walkEnd: string;
  /** From walkEnd: revise today and plan tomorrow; lights out at studyBlock3End. */
  studyBlock3End: string;
  studyBlock3Enabled: boolean;
  /* weekend */
  weekendWakeTime: string;
  weekendSleepTime: string;
  /* exercise */
  /** The evening walk he aims for, in km. */
  walkTargetKm: number;
  /**
   * His own names for the daily stack (5 Dec 2026): what he takes on waking,
   * after the run and at night with warm milk. Kept in the private synced
   * settings, never in source; the routine says "morning supplement" until set.
   */
  stackMorning: string;
  stackAfterRun: string;
  stackNight: string;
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
  /* alarm (bedside mode) */
  /** Alarms, "HH:MM" IST, any time of day, up to eight; once he solves one, the others in the next hour stay quiet. */
  alarmTimes: string[];
  /** Sums to solve before a ringing alarm stops, 1 to 5. */
  alarmPuzzles: number;
  /** Spoken lines when he is up, and at the start of block 1. */
  alarmVoice: boolean;
  /** The voice he picked for them, by name; empty for the best female voice the phone has. */
  alarmVoiceName: string;
  /** A chime and one spoken line when block 1 starts, if the app is open. */
  studyBell: boolean;
  /* appearance */
  theme: Theme;
}

/**
 * His day as he set it on 1 Dec 2026: up at 07:45, the run and exercise 08:00
 * to 09:00, bath and breakfast until 10:00, at the office by 10:15 and out at
 * 17:00. Block 1 at 17:30 (the AI track), a break, system design, dinner at
 * 20:30, Java DSA and the DSA sheet 21:00 to 23:00, the walk, revise and plan,
 * lights out at midnight: seven hours forty-five of sleep.
 */
export const DEFAULT_SETTINGS: Settings = {
  settingsVersion: SETTINGS_VERSION,
  name: 'Ruturaj',
  wakeTime: '07:45',
  exerciseStart: '08:00',
  exerciseEnd: '09:00',
  officeStart: '10:00',
  officeEnd: '17:00',
  officeStudyHours: 0,
  studyBlock1Start: '17:30',
  studyBlock1End: '19:30',
  freelanceEnabled: true,
  dinnerStart: '20:30',
  studyBlock2Start: '21:00',
  studyBlock2End: '23:00',
  walkEnd: '23:45',
  studyBlock3End: '00:00',
  studyBlock3Enabled: true,
  weekendWakeTime: '09:00',
  weekendSleepTime: '23:45',
  walkTargetKm: 5,
  stackMorning: '',
  stackAfterRun: '',
  stackNight: '',
  parallelLecture: true,
  twoYearMark: '2027-01-15',
  storiesFrom: '2027-01-03',
  timezone: 'Asia/Kolkata',
  morningEmailTime: '07:30',
  eveningEmailTime: '17:15',
  emailEnabled: true,
  deepWorkMinutes: 50,
  dsaTargetPerDay: 3,
  alarmTimes: ['07:30', '07:35', '07:40', '07:45'],
  alarmPuzzles: 3,
  alarmVoice: true,
  alarmVoiceName: '',
  studyBell: true,
  theme: 'light',
};

/** At most this many morning alarms. */
export const MAX_ALARMS = 8;

/** Preferences that survive a timetable migration or an epoch change. */
export const PREFERENCE_KEYS = ['emailEnabled', 'dsaTargetPerDay', 'deepWorkMinutes', 'name', 'theme', 'walkTargetKm', 'twoYearMark', 'storiesFrom', 'alarmTimes', 'alarmPuzzles', 'alarmVoice', 'alarmVoiceName', 'studyBell', 'stackMorning', 'stackAfterRun', 'stackNight'] as const;
