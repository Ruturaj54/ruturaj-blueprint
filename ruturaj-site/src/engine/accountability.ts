import type { AppState } from '@/lib/schema';
import { TOUGH_LINES, NO_HISTORY_LINES, type Tone } from '@/data/tough-lines';
import { addDays, daysBetween, dayForDate } from './dates';
import { dayScore, plannedHits, executionStreak } from './scoring';
import { missedIds } from './missed';
import { courseProgress } from './courses';

export type { Tone } from '@/data/tough-lines';

/**
 * How he is actually doing, said plainly: the last three finished days decide
 * the tone (strong, steady, slipping, off), and today can only make it worse
 * once block 1 is over with nothing ticked, or better once the plan is done.
 * The same day always gets the same line, so the app and the mails agree.
 */

export interface RealityCheck {
  tone: Tone;
  line: string;
  headline: string;
  /** Average score of the finished days counted, or null with no history yet. */
  avg: number | null;
  streak: number;
  today: { planned: number; hits: number; missed: number };
}

const ORDER: Tone[] = ['off', 'slipping', 'steady', 'strong'];
const BLOCK1_END = 19 * 60 + 30;

function toneFromAvg(avg: number): Tone {
  if (avg >= 75) return 'strong';
  if (avg >= 50) return 'steady';
  if (avg >= 20) return 'slipping';
  return 'off';
}

/** Day of the epoch as a stable index, so a date always picks the same line. */
const dayIndex = (date: string): number => Math.abs(daysBetween('2026-01-01', date));

/** `nowMinutes` is on the mission clock: 00:30 is 24:30, it still belongs to today. */
export function realityCheck(state: AppState, today: string, nowMinutes: number | null = null): RealityCheck {
  const startedOn = state.program.startedOn ?? today;
  const recent: number[] = [];
  let yesterdayLine = '';
  for (let i = 1; i <= 7 && recent.length < 3; i += 1) {
    const date = addDays(today, -i);
    if (date < startedOn) break;
    const score = dayScore(state, date);
    if (score === undefined) continue;
    if (recent.length === 0) {
      const log = state.days[date];
      yesterdayLine = `${plannedHits(state, date)} of ${log?.planned.length ?? 0} planned done on your last day`;
    }
    recent.push(score);
  }
  const avg = recent.length ? Math.round(recent.reduce((a, b) => a + b, 0) / recent.length) : null;
  let tone: Tone = avg === null ? 'fresh' : toneFromAvg(avg);

  const log = state.days[today];
  const planned = log?.planned.length ?? 0;
  const hits = plannedHits(state, today);
  const missed = missedIds(state, today).size;
  // Today counts too: an empty evening after block 1 drags the tone down; a finished plan lifts it.
  if (planned > 0 && hits >= planned) tone = 'strong';
  else if (planned > 0 && hits === 0 && nowMinutes !== null && nowMinutes >= BLOCK1_END) {
    tone = tone === 'off' || tone === 'slipping' ? 'off' : 'slipping';
  } else if (missed > 0 && (tone === 'strong' || tone === 'fresh')) {
    tone = ORDER[Math.max(0, ORDER.indexOf(tone === 'fresh' ? 'steady' : tone) - 1)] as Tone;
  }

  const streak = executionStreak(state, today);
  // No finished day yet: a lowered tone talks about today, never a yesterday that is not on record.
  const pool = avg === null && tone !== 'fresh' && tone !== 'strong' ? NO_HISTORY_LINES : TOUGH_LINES[tone];
  const line = `${pool[dayIndex(today) % pool.length] as string}${stakes(state, today, tone, hits, planned)}`;
  const headline =
    tone === 'fresh'
      ? 'No finished day on record yet'
      : tone === 'strong' && streak >= 2
        ? `${streak} days in a row at 50% or more`
        : avg !== null
          ? `Last ${recent.length === 1 ? 'day' : `${recent.length} days`}: ${avg}% of the plan done${yesterdayLine && tone !== 'strong' ? ` · ${yesterdayLine}` : ''}`
          : 'Today is what counts';
  return { tone, line, headline, avg, streak, today: { planned, hits, missed } };
}

/**
 * The line made personal with his own numbers, so it lands: days to the
 * two-year mark and what is left of Course 1, from state, never estimated.
 * A strong day hears that the numbers are moving; a weak one hears what an
 * empty evening costs against them.
 */
function stakes(state: AppState, today: string, tone: Tone, hits: number, planned: number): string {
  const mark = state.settings.twoYearMark;
  const daysToMark = mark ? daysBetween(today, mark) : null;
  const c1 = courseProgress(state, Math.max(1, dayForDate(today))).find((c) => c.tier === 1);
  const left = c1 && c1.status !== 'done' ? c1.total - c1.done : null;
  const parts: string[] = [];
  if (daysToMark !== null && daysToMark > 0) parts.push(`${daysToMark} days to your two-year mark`);
  if (left !== null) parts.push(`${left} Apna modules left`);
  if (!parts.length) return '';
  const facts = parts.join(', ');
  if (tone === 'strong') return planned > 0 && hits >= planned ? ` ${facts}, and today moved them.` : ` ${facts}. Keep closing.`;
  if (tone === 'off' || tone === 'slipping') return ` ${facts.charAt(0).toUpperCase()}${facts.slice(1)}. An empty evening spends one of those days for nothing.`;
  return '';
}
