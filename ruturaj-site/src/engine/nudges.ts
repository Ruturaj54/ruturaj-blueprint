import type { AppState } from '@/lib/schema';
import { todayISO, istMinutes, DAY_START_HOUR } from './dates';
import { programInfo } from './program';
import { todayWork } from './today-items';
import { scheduleFor } from './day-plan';
import { sessionFor } from './fitness';
import { plannedHits } from './scoring';
import { missedIds } from './missed';
import { realityCheck } from './accountability';
import { dayClock } from './clock';

/**
 * The phone notifications, from the same edited day as My Day: each study
 * block as it starts (what to open first, and the count so far), one nudge a
 * quarter of an hour after the first block if nothing is open, the run, and
 * the day close with the honest line. The scheduled function asks every
 * fifteen minutes; an event is due inside the quarter hour it falls in, and
 * the send log makes sure each one goes out once.
 */

export interface Nudge {
  id: string;
  title: string;
  body: string;
  url: string;
}

const WINDOW = 15;
const FIRST_BLOCK_IDS = new Set(['block1', 'sat-a', 'sun-a', 'k-a', 'k-one']);
const CLOSE_IDS = new Set(['block3', 'sat-plan', 'sun-prep', 'k-plan']);

export function nudgesDue(state: AppState, now: Date = new Date()): Nudge[] {
  const date = todayISO(now);
  if (!programInfo(state, date).started) return [];
  const m = istMinutes(now);
  // The mission clock: 00:30 belongs to the evening before, as 24:30.
  const clock = m < DAY_START_HOUR * 60 ? m + 1440 : m;
  const due = (hhmm: string) => {
    const t = dayClock(hhmm);
    return clock >= t && clock < t + WINDOW;
  };
  const work = todayWork(state, date);
  const slots = scheduleFor(state, date, work.items).slots;
  const completed = new Set(state.days[date]?.completed ?? []);
  const crossed = missedIds(state, date);
  const planned = state.days[date]?.planned.length || work.plannedIds.length;
  const hits = plannedHits(state, date);
  const sofar = planned ? ` · ${hits} of ${planned} done so far` : '';
  const out: Nudge[] = [];

  for (const slot of slots) {
    if (slot.skipped) continue;
    if (slot.kind === 'study' && slot.capacity > 0 && slot.study !== 'office' && slot.study !== 'review' && due(slot.start)) {
      const open = slot.items.filter((i) => !completed.has(i.id) && !crossed.has(i.id));
      if (open.length === 0) continue;
      const first = open[0]?.title ?? '';
      const more = open.length > 1 ? ` (+${open.length - 1} more)` : '';
      out.push({ id: `start:${slot.id}`, title: `${slot.start} · ${slot.label}`, body: `First: ${first}${more}. Phone in the other room${sofar}.`, url: '/#/focus' });
    }
    if (FIRST_BLOCK_IDS.has(slot.id) && due(addMinutes(slot.start, WINDOW)) && hits === 0 && state.focus?.date !== date) {
      const rc = realityCheck(state, date, clock);
      out.push({ id: 'nudge:idle', title: `${slot.start} has come and gone. Nothing is open.`, body: rc.line, url: '/#/focus' });
    }
    if (slot.kind === 'move' && due(slot.start) && !sessionFor(state, date).done) {
      out.push({ id: 'run', title: `Run time · ${slot.start}`, body: `${sessionFor(state, date).session.name}. Shoes on, then log the km.`, url: '/#/fitness' });
    }
    if (CLOSE_IDS.has(slot.id) && due(slot.start)) {
      const rc = realityCheck(state, date, clock);
      out.push({ id: 'close', title: planned ? `${hits} of ${planned} done today` : 'The day is closing', body: `${rc.line} Log today and write tomorrow’s line.`, url: '/#/home' });
    }
  }
  return out;
}

function addMinutes(hhmm: string, n: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const t = ((h ?? 0) * 60 + (m ?? 0) + n) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}
