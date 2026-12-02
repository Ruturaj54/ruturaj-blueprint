import type { AppState } from '@/lib/schema';
import { DESIGN_TOPICS } from '@/data/system-design';
import { addDays, daysBetween, dayForDate, formatShort, TARGET_DATE } from './dates';
import { courseProgress, withCourseClosed, type CourseProgress } from './courses';
import { roleMinutesOn, sheetMinutesOn, STORY_MINUTES } from './extras';
import { streamOpen } from './streams';
import { sheetCoreDate } from './dsa-sheet';

/**
 * The switch, planned around two years in his current role
 * (settings.twoYearMark, 15 Jan 2027 by default) and the target date. Four
 * phases: build the skills, package them, apply, interview. Every date comes
 * from his settings. Labels: the phase list and the steps are general advice
 * for a product-company switch at two years; the split of the weeks and the
 * course comparison are our own inference from the planner's forecasts.
 */

export type SwitchPhaseId = 'build' | 'package' | 'apply' | 'interview';

export interface SwitchStep {
  id: string;
  text: string;
}

export interface SwitchPhase {
  id: SwitchPhaseId;
  title: string;
  from: string;
  to: string;
  aim: string;
  steps: readonly SwitchStep[];
}

/** Three weeks of applications from the mark, then interviews to the target date. */
export const APPLY_DAYS = 21;

const PHASE_COPY: Record<SwitchPhaseId, { title: string; aim: string; steps: SwitchStep[] }> = {
  build: {
    title: 'Build the skills',
    aim: 'Close both courses and the P0 system design topics. No new course until they are done.',
    steps: [
      { id: 'sw-notice', text: 'Find your notice period in your offer letter. Recruiters ask it on the first call, and it sets your earliest joining date.' },
      { id: 'sw-wins', text: 'Start a wins file: every Friday, one line on what you shipped or fixed at work, with the number if there is one.' },
      { id: 'sw-github', text: 'Every course project on GitHub, each with a README that says what it does and how to run it.' },
    ],
  },
  package: {
    title: 'Package them',
    aim: 'Two STAR stories every Sunday at 9:00 PM, the résumé and your profile. The courses keep running.',
    steps: [
      { id: 'sw-resume', text: 'A one-page résumé where every line is a result. Where a number is missing, write Metric needed and go and find it.' },
      { id: 'sw-profile', text: 'LinkedIn and Naukri updated, with open-to-work visible to recruiters only.' },
      { id: 'sw-targets', text: 'A list of 25 companies you would join, with one person at each who could refer you.' },
    ],
  },
  apply: {
    title: 'Apply',
    aim: 'Two years in your current role from day one. Referrals first; the daily plan keeps you sharp between calls.',
    steps: [
      { id: 'sw-referrals', text: 'Ask for referrals first; apply directly only where you have none.' },
      { id: 'sw-mocks', text: 'Two mock interviews before the first real round: one DSA, one design.' },
      { id: 'sw-tracker', text: 'Every application logged under Projects, Applications, with its stage.' },
    ],
  },
  interview: {
    title: 'Interview and close',
    aim: 'Rounds, debriefs and offers. Keep the daily plan going until you sign.',
    steps: [
      { id: 'sw-debrief', text: 'Within an hour of every round, write the questions down and re-solve what you missed.' },
      { id: 'sw-offer', text: 'Every offer in writing before you resign; compare base, variable pay and joining date side by side.' },
    ],
  },
};

export function switchPhases(state: AppState, today: string): SwitchPhase[] {
  const { twoYearMark: mark, storiesFrom } = state.settings;
  const pack = storiesFrom < mark ? storiesFrom : addDays(mark, -7);
  const begun = state.program.generalStartedOn ?? state.program.startedOn ?? today;
  const buildFrom = begun < pack ? begun : addDays(pack, -1);
  const applyTo = addDays(mark, APPLY_DAYS - 1);
  const target = TARGET_DATE > applyTo ? TARGET_DATE : addDays(applyTo, 14);
  const span: Record<SwitchPhaseId, [string, string]> = {
    build: [buildFrom, addDays(pack, -1)],
    package: [pack, addDays(mark, -1)],
    apply: [mark, applyTo],
    interview: [addDays(applyTo, 1), target],
  };
  return (Object.keys(PHASE_COPY) as SwitchPhaseId[]).map((id) => ({ id, from: span[id][0], to: span[id][1], ...PHASE_COPY[id] }));
}

export interface SwitchPlan {
  mark: string;
  /** Days from today to the mark: 0 on the day, negative after it. */
  daysToMark: number;
  phases: SwitchPhase[];
  /** The phase today falls in (the first one before it starts), or null after the last. */
  current: SwitchPhase | null;
  stepsDone: number;
  stepsTotal: number;
}

export function switchPlan(state: AppState, today: string): SwitchPlan {
  const phases = switchPhases(state, today);
  const first = phases[0];
  const current = phases.find((p) => today >= p.from && today <= p.to) ?? (first && today < first.from ? first : null);
  const steps = phases.flatMap((p) => p.steps);
  return {
    mark: state.settings.twoYearMark,
    daysToMark: daysBetween(today, state.settings.twoYearMark),
    phases,
    current,
    stepsDone: steps.filter((s) => state.switchSteps[s.id]).length,
    stepsTotal: steps.length,
  };
}

export function setSwitchStep(draft: AppState, id: string, done: boolean, date: string): void {
  if (done) draft.switchSteps[id] = date;
  else delete draft.switchSteps[id];
}

/** "46 days to two years in your current role (15 Jan). Now: build the skills, to 2 Jan." */
export function switchLine(state: AppState, today: string): string | null {
  const plan = switchPlan(state, today);
  if (!plan.current) return null;
  const d = plan.daysToMark;
  const when =
    d > 1
      ? `${d} days to two years in your current role (${formatShort(plan.mark)})`
      : d === 1
        ? 'Two years in your current role tomorrow'
        : d === 0
          ? 'Two years in your current role today'
          : `Two years in your current role since ${formatShort(plan.mark)}`;
  return `${when}. Now: ${plan.current.title.toLowerCase()}, to ${formatShort(plan.current.to)}.`;
}

/* ---------- forecasts --------------------------------------------------------------- */

/** Stories the Sunday block holds from his story start date up to, not including, `date`. */
export function storiesBefore(state: AppState, date: string): number {
  let minutes = 0;
  let d = state.settings.storiesFrom;
  for (let i = 0; i < 400 && d < date; i += 1, d = addDays(d, 1)) minutes += roleMinutesOn(state, d, 'stories');
  return Math.floor(minutes / STORY_MINUTES);
}

export interface TrackEta {
  done: boolean;
  date: string | null;
}

export interface SwitchForecast {
  course1: TrackEta;
  alpha: TrackEta;
  /** The DSA sheet's core (P0 and P1) problems. */
  sheetCore: TrackEta;
  designP0: TrackEta;
}

const COURSE1_TIER = 1;
const ALPHA_TIER = 0;

/**
 * When each part of the switch closes at today's pace: Course 1 and Java DSA
 * from the planner's own forecast, the sheet's core problems and the P0
 * system design topics from a usual week of their blocks.
 */
export function switchForecast(state: AppState, today: string): SwitchForecast {
  // From the given day, not the wall clock, so the card and the checks agree on any date.
  const courses = courseProgress(state, dayForDate(today));
  const eta = (tier: number): TrackEta => {
    const c = courses.find((x) => x.tier === tier);
    return c?.status === 'done' ? { done: true, date: today } : { done: false, date: c?.etaDate ?? null };
  };
  const dsaOpen = streamOpen(state, 'dsa');
  const week = Array.from({ length: 7 }, (_, i) => sheetMinutesOn(state, addDays(today, i), dsaOpen));
  const sheetDate = sheetCoreDate(state, today, week);
  const design = designForecast(state, today, courses);
  return {
    course1: eta(COURSE1_TIER),
    alpha: eta(ALPHA_TIER),
    sheetCore: { done: sheetDate === today, date: sheetDate },
    designP0: { done: design.p0Done === design.p0Total, date: design.p0Date },
  };
}

export interface DesignForecast {
  done: number;
  total: number;
  p0Done: number;
  p0Total: number;
  /** Design minutes in a usual week from today. */
  weekly: number;
  /** While Apna runs: the day the weekday design session comes back, and the week from then. */
  fullFrom: string | null;
  weeklyFull: number;
  /** When the last open P0 topic is reached in study order, and when the list ends. */
  p0Date: string | null;
  allDate: string | null;
}

const FORECAST_DAYS = 7 * 52;

/**
 * Design topics against the design blocks of each coming day. While Apna
 * (Course 1) runs, the weekday 19:45 session is the AI track's; from the day
 * after its forecast close it is system design again, and the forecast
 * plays that forward.
 */
export function designForecast(state: AppState, today: string, courses: CourseProgress[] = courseProgress(state, dayForDate(today))): DesignForecast {
  const c1 = courses.find((c) => c.tier === COURSE1_TIER);
  const apnaEnds = c1 && c1.status !== 'done' ? c1.etaDate : null;
  const closed = apnaEnds ? withCourseClosed(state, COURSE1_TIER) : state;
  const minutes = Array.from({ length: FORECAST_DAYS }, (_, i) => {
    const date = addDays(today, i);
    return roleMinutesOn(apnaEnds && date > apnaEnds ? closed : state, date, 'design');
  });
  const weekOf = (from: number) => minutes.slice(from, from + 7).reduce((a, b) => a + b, 0);
  const weekly = weekOf(0);
  const fullFrom = apnaEnds ? addDays(apnaEnds, 1) : null;
  const weeklyFull = fullFrom ? Array.from({ length: 7 }, (_, i) => roleMinutesOn(closed, addDays(fullFrom, i), 'design')).reduce((a, b) => a + b, 0) : weekly;
  const isOpen = (id: string) => !state.foundation[id];
  const open = DESIGN_TOPICS.filter((t) => isOpen(t.id));
  const lastP0 = open.map((t) => t.tier).lastIndexOf('P0');
  const minutesTo = (n: number) => open.slice(0, n).reduce((a, t) => a + t.minutes, 0);
  const dateAfter = (need: number): string | null => {
    if (need <= 0) return today;
    let left = need;
    for (let i = 0; i < FORECAST_DAYS; i += 1) {
      left -= minutes[i] ?? 0;
      if (left <= 0) return addDays(today, i);
    }
    return null;
  };
  const p0 = DESIGN_TOPICS.filter((t) => t.tier === 'P0');
  return {
    done: DESIGN_TOPICS.length - open.length,
    total: DESIGN_TOPICS.length,
    p0Done: p0.filter((t) => !isOpen(t.id)).length,
    p0Total: p0.length,
    weekly,
    fullFrom: weeklyFull !== weekly ? fullFrom : null,
    weeklyFull,
    p0Date: dateAfter(minutesTo(lastP0 + 1)),
    allDate: dateAfter(minutesTo(open.length)),
  };
}
