import type { Slot } from '@/engine/schedule';
import type { Settings } from '@/lib/settings';
import { withDinner } from './meals';
import { LONG_SLOT_MINUTES, outingFor } from './places';

/**
 * What each entry of the day says, filled in for this date and this person:
 * tonight's plate and the walk target (withDinner), his own names for the
 * daily stack (the routine says "morning supplement"; his names live only in
 * the private synced settings, since the repository is public), and this
 * weekend's places in the free slots and the Sunday walk. The timetable, the
 * Now card, the editors and both mails all read the day through this.
 */

type Dressable = Pick<Slot, 'id' | 'label' | 'note' | 'kind'> & { start?: string; end?: string };

/** Minutes from start to end, across midnight. */
function span(start: string, end: string): number {
  const m = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  return (m(end) - m(start) + 1440) % 1440;
}

const MORNING_IDS = new Set(['wake', 'sat-wake', 'sun-wake']);
const SHAKE_IDS = new Set(['ready', 'sat-breakfast', 'sun-breakfast']);
const NIGHT_IDS = new Set(['block3', 'sat-plan', 'sun-prep', 'k-plan', 'k-late-plan']);
const FREE_IDS = new Set(['sat-free', 'sun-free']);

export type StackNames = Pick<Settings, 'stackMorning' | 'stackAfterRun' | 'stackNight' | 'walkTargetKm'>;

export function dressSlots<T extends Dressable>(slots: T[], date: string, s: StackNames): T[] {
  const outing = outingFor(date);
  return withDinner(slots, date, s.walkTargetKm).map((x) => {
    if (MORNING_IDS.has(x.id)) return { ...x, label: x.label.replace('morning supplement', s.stackMorning || 'morning supplement') };
    if (SHAKE_IDS.has(x.id)) return { ...x, label: x.label.replace('protein shake', s.stackAfterRun || 'protein shake') };
    if (NIGHT_IDS.has(x.id)) return { ...x, label: x.label.replace('Night supplement + warm milk', s.stackNight || 'Night supplement + warm milk') };
    if (FREE_IDS.has(x.id)) {
      const long = x.start && x.end ? span(x.start, x.end) >= LONG_SLOT_MINUTES : false;
      const f = long ? outing.longFriends : outing.friends;
      return {
        ...x,
        label: `${x.label} · ${f.name}`,
        note: `With friends: ${f.name}, about ${f.km} km. ${f.note} On your own instead: ${outing.solo.name}. No laptop.`,
      };
    }
    if (x.id === 'sat-move') {
      const p = outing.saturdaySolo;
      return { ...x, label: `${x.label} · ${p.name}`, note: `${x.note} ${p.name}, about ${p.km} km: ${p.note}` };
    }
    if (x.id === 'sun-move') {
      const p = outing.solo;
      return { ...x, label: `Recovery walk · ${p.name}`, note: `${p.note} About ${p.km} km from home. ${x.note}` };
    }
    return x;
  });
}
