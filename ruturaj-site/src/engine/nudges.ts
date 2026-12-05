import type { AppState } from '@/lib/schema';
import { todayISO, istMinutes, DAY_START_HOUR } from './dates';
import { programInfo } from './program';
import { todayWork } from './today-items';
import { scheduleFor } from './day-plan';
import { sessionFor } from './fitness';
import { plannedHits } from './scoring';
import { missedIds } from './missed';
import { realityCheck } from './accountability';
import { dayClock, formatClock } from './clock';
import { stackHabits } from '@/data/health';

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
const FIRST_BLOCK_IDS = new Set(['block1', 'sat-a', 'sun-a', 'k-a', 'k-one', 'k-late']);
const WAKE_IDS = new Set(['wake', 'sat-wake', 'sun-wake']);
const SHAKE_IDS = new Set(['ready', 'sat-breakfast', 'sun-breakfast']);
const CLOSE_IDS = new Set(['block3', 'sat-plan', 'sun-prep', 'k-plan', 'k-late-plan']);

export function nudgesDue(state: AppState, now: Date = new Date()): Nudge[] {
  const date = todayISO(now);
  const info = programInfo(state, date);
  if (!info.started || info.upcoming) return [];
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
  const stack = stackHabits(state.settings);
  const tickedHabits = new Set(state.habits[date] ?? []);
  const night = stack[2]?.label ?? 'Night supplement';

  for (const slot of slots) {
    if (slot.skipped) continue;
    if (slot.kind === 'study' && slot.capacity > 0 && slot.study !== 'office' && slot.study !== 'review' && due(slot.start)) {
      const open = slot.items.filter((i) => !completed.has(i.id) && !crossed.has(i.id));
      if (open.length === 0) continue;
      const first = open[0]?.title ?? '';
      const more = open.length > 1 ? ` (+${open.length - 1} more)` : '';
      // The first block of the day gets the line that gets him going; the rest stay plain.
      const body = FIRST_BLOCK_IDS.has(slot.id)
        ? `First: ${first}${more}. You're home and the hour is yours: phone in the other room, start now.`
        : `First: ${first}${more}. Phone in the other room${sofar}.`;
      out.push({ id: `start:${slot.id}`, title: `${formatClock(slot.start)} · ${slot.label}`, body, url: '/#/focus' });
    }
    if (FIRST_BLOCK_IDS.has(slot.id) && due(addMinutes(slot.start, WINDOW)) && hits === 0 && state.focus?.date !== date) {
      const rc = realityCheck(state, date, clock);
      out.push({ id: 'nudge:idle', title: `${formatClock(slot.start)} has come and gone. Nothing is open.`, body: rc.line, url: '/#/focus' });
    }
    if (slot.kind === 'move' && due(slot.start) && !sessionFor(state, date).done) {
      out.push({ id: 'run', title: `Run time · ${formatClock(slot.start)}`, body: `${sessionFor(state, date).session.name}. Shoes on, then log the km.`, url: '/#/fitness' });
    }
    // The daily stack (5 Dec 2026): on waking, after the run, and at night with warm milk.
    if (WAKE_IDS.has(slot.id) && due(slot.start) && !tickedHabits.has('stack-am')) {
      out.push({ id: 'stack:am', title: `${stack[0]?.label ?? 'Morning supplement'} · water first`, body: 'Then shoes on. Tick it on Fitness so the streak counts.', url: '/#/fitness' });
    }
    if (SHAKE_IDS.has(slot.id) && due(slot.start) && !tickedHabits.has('stack-run')) {
      out.push({ id: 'stack:run', title: `${stack[1]?.label ?? 'Protein shake'} now`, body: 'Within half an hour of the run, then a protein-first breakfast.', url: '/#/fitness' });
    }
    if (CLOSE_IDS.has(slot.id) && due(slot.start)) {
      const rc = realityCheck(state, date, clock);
      const milk = tickedHabits.has('stack-pm') ? '' : `${night}, then `;
      out.push({ id: 'close', title: planned ? `${hits} of ${planned} done today` : 'The day is closing', body: `${rc.line} ${milk}log today, write tomorrow’s line and arm the alarm.`, url: '/#/home' });
    }
  }
  return out;
}

function addMinutes(hhmm: string, n: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const t = ((h ?? 0) * 60 + (m ?? 0) + n) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}
