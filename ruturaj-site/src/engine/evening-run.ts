import type { Slot } from './schedule';
import { blockMinutes, forwardMinutes, toHHMM, toMinutes } from './clock';

/** Warm-up, an easy run and the core set, door to door. */
export const EVENING_RUN_MINUTES = 45;

const NOTE =
  'The morning run moved here for today. Change, ten minutes of warm-up, an easy run, the core set; a quick shower, then the block. Tomorrow it is back in the morning.';

/**
 * A weekday run moved to the evening for one day: the minutes after the office
 * become the run (45 minutes), and block 1 starts when it ends, so the run
 * comes out of study time rather than out of sleep.
 */
export function withEveningRun(slots: Slot[]): Slot[] {
  const i = slots.findIndex((s) => s.id === 'settle');
  const settle = slots[i];
  const next = slots[i + 1];
  if (!settle || !next) return slots;
  const wanted = toHHMM(toMinutes(settle.start) + EVENING_RUN_MINUTES);
  // Only push the next block if it still keeps at least twenty minutes.
  const fits = forwardMinutes(settle.start, next.end) - EVENING_RUN_MINUTES >= 20;
  const end = forwardMinutes(settle.start, next.start) >= EVENING_RUN_MINUTES || !fits ? next.start : wanted;
  const run: Slot = { ...settle, id: 'pm-move', kind: 'move', label: 'Evening run · warm-up, run, core', note: NOTE, end, capacity: 0 };
  const moved: Slot = { ...next, start: end };
  if (moved.study && moved.study !== 'office' && moved.study !== 'review') moved.capacity = blockMinutes(moved.start, moved.end);
  return [...slots.slice(0, i), run, moved, ...slots.slice(i + 2)];
}
