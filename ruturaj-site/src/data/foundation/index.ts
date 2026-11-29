import type { FoundationSubject, FoundationTier } from '@/engine/types';
import { APNA_SUBJECTS } from './apna';
import { FIVEME_SUBJECTS } from './fiveme';
import { CORE_SUBJECTS } from './core';
import { ALPHA_SUBJECTS } from './alpha';

/**
 * The Foundation Gate, built only from the syllabi he supplied. Two tracks run
 * every day: the AI track in his stated order (Apna College Prime AI/ML, then
 * Five Minute Engineering, then PPA/LB/DSA/LSP practice) and the DSA track
 * (Apna Alpha, Java). AI comes first in the day; DSA runs alongside it.
 */
export const FOUNDATION_SUBJECTS: readonly FoundationSubject[] = [
  ...ALPHA_SUBJECTS,
  ...APNA_SUBJECTS,
  ...FIVEME_SUBJECTS,
  ...CORE_SUBJECTS,
];

export const TIER_LABEL: Record<FoundationTier, string> = {
  0: 'DSA track · Apna Alpha (Java)',
  1: 'Course 1 · Apna College Prime AI/ML',
  2: 'Course 2 · Five Minute Engineering',
  3: 'Practice · PPA · LB · DSA · LSP',
};

/** Short names for chips and the mail. */
export const TIER_SHORT: Record<FoundationTier, string> = {
  0: 'DSA · Alpha',
  1: 'Course 1 · Apna',
  2: 'Course 2 · 5ME',
  3: 'Practice',
};

/**
 * Tiers 1 and 2 are courses with a real order — module 12 assumes module 11 —
 * so the planner walks them in sequence. Tier 3 is independent practice, so it
 * mixes subjects instead of finishing C before touching LSP.
 */
export const SEQUENTIAL_TIERS: ReadonlySet<FoundationTier> = new Set([0, 1, 2]);

/** The two daily tracks. */
export const DSA_TIERS: readonly FoundationTier[] = [0];
export const AI_TIERS: readonly FoundationTier[] = [1, 2, 3];
export type Stream = 'ai' | 'dsa';
export const streamOf = (tier: FoundationTier): Stream => (tier === 0 ? 'dsa' : 'ai');

export function subjectsInTier(tier: FoundationTier): FoundationSubject[] {
  return FOUNDATION_SUBJECTS.filter((s) => s.tier === tier);
}

export const MANDATORY_MILESTONE_COUNT = FOUNDATION_SUBJECTS.reduce(
  (sum, s) => sum + s.milestones.filter((m) => m.mandatory).length,
  0,
);

export const TOTAL_MILESTONE_COUNT = FOUNDATION_SUBJECTS.reduce(
  (sum, s) => sum + s.milestones.length,
  0,
);

/** Total budgeted hours for the whole foundation, mandatory work only. */
export const MANDATORY_HOURS = Math.round(
  FOUNDATION_SUBJECTS.reduce(
    (n, s) => n + s.milestones.filter((m) => m.mandatory).reduce((x, m) => x + m.estMinutes, 0),
    0,
  ) / 60,
);

export function subjectById(id: string): FoundationSubject | undefined {
  return FOUNDATION_SUBJECTS.find((s) => s.id === id);
}

export { ALPHA_SUBJECTS, APNA_SUBJECTS, FIVEME_SUBJECTS, CORE_SUBJECTS };
export { COACH, coachFor } from './coach';
