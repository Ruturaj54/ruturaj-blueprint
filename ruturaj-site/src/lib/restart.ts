import { todayISO, istMinutes, weekdayOf } from '@/engine/dates';
import {
  defaultState,
  DEFAULT_SETTINGS,
  DEFAULT_AMAZON,
  DEFAULT_PROGRAM,
  EPOCH_DAY1,
  PREP_WINDOW_DAYS,
  type AppState,
  type Program,
  type Settings,
} from './schema';

/* Restarts: the epoch migration and the manual reset. Split out of schema.ts
   so each file stays under the 300-line rule. */

/** Real-life records survive every restart: what he ran, walked and measured happened. */
function keepRecords(fresh: AppState, from: AppState): void {
  fresh.health.supplements = from.health.supplements;
  fresh.health.labs = from.health.labs;
  fresh.health.nextTestDate = from.health.nextTestDate;
  fresh.health.focus = from.health.focus;
  fresh.health.weight = from.health.weight;
  fresh.health.sleep = from.health.sleep;
  fresh.runs = from.runs;
  fresh.activity = from.activity;
  fresh.work = from.work;
  fresh.applications = from.applications;
  fresh.switchSteps = from.switchSteps;
  fresh.wake = from.wake;
  fresh.applied = from.applied;
}

const hhmm = (m: number): string => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

const minutesOf = (t: string, fallback: number): number => {
  const [h, m] = t.split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? (h as number) * 60 + (m as number) : fallback;
};

/**
 * True on Monday to Friday: an office day, whose usual evening (block 1 at
 * 17:30) is the right timetable whenever the app is opened. On 1 Dec 2026 one
 * copy was first opened at 16:45 and another at 18:15, and each rebuilt the
 * day from that minute; he wants 17:30 either way.
 */
export function weekdayRestart(date: string): boolean {
  const dow = weekdayOf(date);
  return dow >= 1 && dow <= 5;
}

/**
 * The rest of the restart day as study, when the restart happens on a
 * weekend afternoon or evening. Afternoon: blocks until dinner, then the usual
 * evening. After dinner (as on 5 Dec 2026, back from a late run at 10 PM):
 * one 90-minute lecture (a whole Apna module), then the night routine and
 * sleep at the usual time. Opened up to 75 minutes before lights out it still
 * counts, with the lecture pulled back to start 105 minutes before lights out
 * so the night routine keeps its quarter hour. Before noon the normal day
 * still has its blocks ahead; just before dinner there is no room for a block;
 * a weekday keeps its usual evening. None of those gets a kickoff.
 */
export function kickoffFor(now: Date, today: string, settings: Settings): Program['kickoff'] {
  if (todayISO(now) !== today || weekdayRestart(today)) return undefined;
  const dinner = minutesOf(settings.dinnerStart, 20 * 60 + 30);
  const lightsOut = minutesOf(settings.studyBlock3End, 0) || 24 * 60;
  const from = Math.floor(istMinutes(now) / 15) * 15;
  if (from < 12 * 60) return undefined;
  const afternoon = from <= dinner - 45;
  const evening = from >= dinner && from <= lightsOut - 75;
  if (!afternoon && !evening) return undefined;
  return { date: today, from: hhmm(evening ? Math.min(from, lightsOut - 105) : from) };
}

/**
 * A restart epoch (29 Nov, 1 Dec, then 2 Dec 2026): Day 1 is the epoch's
 * date (EPOCH_DAY1), whenever this copy first reads the new version: the day
 * before shows "Day 1 is tomorrow", a later day keeps the logs from Day 1 on.
 * The checks pass `day1` to replay an earlier restart.
 *
 * Forgotten, so the record starts clean: day logs, DSA attempts, deep-work
 * sessions, habits, praise, weekly reviews, rest-day overrides. Kept: course
 * ticks (finished lectures, not a streak), the prep tracker, the whole
 * timetable (his current settings, migrated to the newest day if older),
 * and every real-life record. Surprise prep is paused, not completed: the
 * courses are the daily programme and prep resumes in one tap.
 */
export function freshForNewEpoch(from: AppState, today: string = todayISO(), now: Date = new Date(), day1: string = EPOCH_DAY1): AppState {
  const fresh = defaultState();
  // A blob that was never written (a first deploy) stays "Day 1 is waiting". A copy an
  // earlier epoch migrated but nothing has touched since also carries no timestamp
  // (so a real server copy still wins the sync), but it holds Day 1 and his ticks: it
  // is migrated, never wiped. On 3 Dec 2026 wiping one brought surprise prep back.
  const blank = !from.program.startedOn && Object.keys(from.foundation).length === 0 && Object.keys(from.days).length === 0;
  if (from.updatedAt === new Date(0).toISOString() && blank) return fresh;
  fresh.settings = { ...from.settings };
  fresh.settings.wakeTime = DEFAULT_SETTINGS.wakeTime;
  fresh.settings.exerciseStart = DEFAULT_SETTINGS.exerciseStart;
  fresh.settings.exerciseEnd = DEFAULT_SETTINGS.exerciseEnd;
  fresh.amazon = structuredClone(from.amazon);
  // Epoch 6 already wiped the older ticks; anything ticked since is real.
  if (from.dataEpoch >= 6) {
    fresh.foundation = { ...from.foundation };
    fresh.tasks = structuredClone(from.tasks);
    if (from.foundationUnlockedAt) fresh.foundationUnlockedAt = from.foundationUnlockedAt;
    if (from.foundationOverride) fresh.foundationOverride = true;
  }
  keepRecords(fresh, from);
  // What he ticked from Day 1 on, before this copy loaded the new version, still counts.
  for (const [date, log] of Object.entries(from.days)) if (date >= day1 && date <= today) fresh.days[date] = structuredClone(log);
  const { amazonCompletedOn: _done, kickoff: _kick, ...program } = from.program;
  fresh.program = {
    ...program,
    amazonWindowDays: from.program.amazonWindowDays || PREP_WINDOW_DAYS,
    amazonExtendedDays: 0,
    startedOn: day1,
    phase: 'general',
    generalStartedOn: day1,
    amazonPausedOn: day1,
  };
  // Only the restart day itself can become a kickoff day.
  const kickoff = day1 === today ? kickoffFor(now, today, fresh.settings) : undefined;
  if (kickoff) fresh.program.kickoff = kickoff;
  return fresh;
}

/**
 * The manual reset in Settings: a full start-over. Progress, the prep tracker
 * and Day 1 go; the timetable, preferences and real-life records stay.
 */
export function freshKeepingSettings(from: AppState): AppState {
  const fresh = defaultState();
  fresh.settings = { ...DEFAULT_SETTINGS, ...from.settings };
  fresh.amazon = { ...DEFAULT_AMAZON, items: {}, extras: {}, solidTopics: [] };
  fresh.program = { ...DEFAULT_PROGRAM };
  keepRecords(fresh, from);
  return fresh;
}
