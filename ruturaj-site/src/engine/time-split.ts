import type { ProofType } from './types';

/**
 * How a lesson's time divides: watching (the video at normal speed, code
 * open), practice (typing it yourself, the exercise or the build) and notes.
 * The shares follow the kind of proof the lesson asks for. This is our own
 * planning estimate from the lesson's budget, not the video's length.
 */
const SHARES: Record<ProofType, [watch: number, notes: number]> = {
  watch: [0.6, 0.15],
  notes: [0.55, 0.2],
  implement: [0.4, 0.15],
  exercise: [0.35, 0.15],
  checkpoint: [0.25, 0.15],
  project: [0.15, 0.1],
};

const round5 = (n: number): number => Math.max(5, Math.round(n / 5) * 5);

export interface TimeSplit {
  watch: number;
  practice: number;
  notes: number;
}

export function timeSplit(minutes: number, proof: ProofType): TimeSplit {
  const [w, n] = SHARES[proof] ?? [0.4, 0.15];
  const watch = round5(minutes * w);
  const notes = round5(minutes * n);
  return { watch, notes, practice: Math.max(0, minutes - watch - notes) };
}
