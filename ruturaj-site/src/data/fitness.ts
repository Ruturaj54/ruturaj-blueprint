import type { WorkoutKind } from '@/lib/schema';

/**
 * A simple, progressive routine that fits his day (30 Nov 2026): a home
 * workout after waking, the weekday run at 19:30 after block 1 with ten minutes
 * of warm-up first, the belly and side core set every day, strength three
 * times a week, a longer run on Saturday morning and a recovery walk on Sunday. The 5 km evening walk is
 * separate and logged in today's numbers. The honest note on belly fat is
 * FAT_LOSS_NOTE, shown in the UI.
 */

export interface SessionPart {
  id: string;
  label: string;
  minutes: number;
  detail: string;
}

export interface Session {
  id: string;
  name: string;
  kind: WorkoutKind;
  minutes: number;
  parts: SessionPart[];
  note: string;
}

/** At home, before stepping out: he asked for a warm-up first, then the run. */
const WARM_UP: SessionPart = {
  id: 'warm',
  label: 'Home warm-up',
  minutes: 10,
  detail: 'March on the spot 1 min · arm circles 10 each way · leg swings 10 each leg · hip circles 10 · bodyweight squats 12 · reverse lunges 6 each leg · high knees 30 s · butt kicks 30 s.',
};

const STRENGTH: SessionPart = {
  id: 'strength',
  label: 'Strength set',
  minutes: 10,
  detail: 'Squats 2×15 · push-ups 2×10 (knees or incline if needed) · glute bridge 2×15 · reverse lunges 2×8 each leg.',
};

/**
 * Every day, after the run: the muscles under the belly and the obliques at
 * the sides. The fat on top comes off through the deficit, not through this
 * set (FAT_LOSS_NOTE).
 */
export const BELLY_CORE: SessionPart = {
  id: 'core',
  label: 'Belly + side core',
  minutes: 10,
  detail: 'Plank 3×40 s · side plank 2×25 s each side · bicycle crunch 2×15 each side · lying leg raises 2×12 · Russian twist 2×20 · mountain climbers 2×30 s. Rest 20 s between moves; add 5 s to every hold each week.',
};

export const SESSIONS: readonly Session[] = [
  {
    id: 'run-core',
    name: 'Run + strength + core',
    kind: 'run',
    minutes: 53,
    parts: [
      WARM_UP,
      { id: 'run', label: 'Easy run', minutes: 20, detail: 'Conversational pace. New to running? Run 3 min, walk 1 min, five times.' },
      { id: 'cool', label: 'Walk back', minutes: 3, detail: 'The last three minutes at a walk.' },
      STRENGTH,
      BELLY_CORE,
    ],
    note: 'Add two minutes of running each week while it feels easy. Never more than a 10% jump in a week.',
  },
  {
    id: 'run-easy',
    name: 'Easy run + core',
    kind: 'run',
    minutes: 50,
    parts: [
      WARM_UP,
      { id: 'run', label: 'Easy run or run-walk', minutes: 25, detail: 'Lighter than yesterday. Legs heavy? Walk briskly instead; it still counts.' },
      { id: 'stretch', label: 'Stretch', minutes: 5, detail: 'Calves, hamstrings, quads, hip flexors, 30 s each.' },
      BELLY_CORE,
    ],
    note: 'The easy day is what lets the hard days happen. Do not turn it into a race.',
  },
  {
    id: 'long-run',
    name: 'Long easy run + core',
    kind: 'run',
    minutes: 67,
    parts: [
      WARM_UP,
      { id: 'run', label: 'Long run', minutes: 40, detail: 'Slower than a weekday run. Could you talk in full sentences? That is the pace.' },
      { id: 'cool', label: 'Cool-down', minutes: 7, detail: 'Walk 3 min, then the four stretches, 40 s each.' },
      BELLY_CORE,
    ],
    note: 'Fuel first: a banana or two dates before you leave. Water after, not during, for runs under an hour.',
  },
  {
    id: 'recovery',
    name: 'Recovery walk + core',
    kind: 'walk',
    minutes: 45,
    parts: [
      { id: 'walk', label: 'Brisk walk', minutes: 25, detail: 'Outside, daylight, no agenda.' },
      { id: 'stretch', label: 'Full stretch', minutes: 10, detail: 'Every stretch from the week, held a little longer.' },
      BELLY_CORE,
    ],
    note: 'Legs rest today; the core set does not. Let Monday’s run feel fresh.',
  },
];

/** 0 = Sunday. */
export const WEEKLY_SESSION: Record<number, string> = {
  0: 'recovery',
  1: 'run-core',
  2: 'run-easy',
  3: 'run-core',
  4: 'run-easy',
  5: 'run-core',
  6: 'long-run',
};

export const FAT_LOSS_NOTE =
  'Core work strengthens the muscles under the belly; it does not burn the fat on top of it. Fat comes off everywhere at once when you stay in a modest calorie deficit for weeks: the runs, the home workouts, the 5 km walk, enough sleep, protein at dinner and a kitchen that closes after it do more than any abdominal exercise.';

export function sessionById(id: string): Session | undefined {
  return SESSIONS.find((s) => s.id === id);
}
