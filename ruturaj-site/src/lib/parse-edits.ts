import type { DayEdit, FocusSession, WakeLog } from './records';

/* Guards for the day editor and the focus session, split out of parse.ts.
   A corrupt or hostile blob degrades to "no edits", never a throw. */

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const HHMM = /^\d{2}:\d{2}$/;
const ID = /^[A-Za-z0-9:_-]{1,80}$/;

function strMap(raw: unknown, valueOk: (v: string) => boolean): Record<string, string> | undefined {
  if (!isObj(raw)) return undefined;
  const out = Object.fromEntries(
    Object.entries(raw).filter((e): e is [string, string] => ID.test(e[0]) && typeof e[1] === 'string' && valueOk(e[1])),
  );
  return Object.keys(out).length ? out : undefined;
}

export function parseDayEdits(raw: unknown): Record<string, DayEdit> {
  const out: Record<string, DayEdit> = {};
  if (!isObj(raw)) return out;
  for (const [date, v] of Object.entries(raw)) {
    if (!ISO.test(date) || !isObj(v)) continue;
    const starts = strMap(v.starts, (t) => HHMM.test(t));
    const moves = strMap(v.moves, (t) => ID.test(t));
    const skipped = Array.isArray(v.skipped) ? v.skipped.filter((x): x is string => typeof x === 'string' && ID.test(x)) : [];
    const shift = typeof v.shift === 'number' && Number.isInteger(v.shift) && v.shift > 0 && v.shift <= 180 && v.shift % 15 === 0 ? v.shift : 0;
    const b = isObj(v.busy) ? v.busy : null;
    const busy =
      b && typeof b.start === 'string' && HHMM.test(b.start) && typeof b.end === 'string' && HHMM.test(b.end) && b.start !== b.end
        ? { start: b.start, end: b.end, label: typeof b.label === 'string' && b.label.trim() ? b.label.trim().slice(0, 60) : 'Busy' }
        : null;
    const edit: DayEdit = {
      ...(starts ? { starts } : {}),
      ...(moves ? { moves } : {}),
      ...(skipped.length ? { skipped } : {}),
      ...(shift ? { shift } : {}),
      ...(busy ? { busy } : {}),
    };
    if (Object.keys(edit).length) out[date] = edit;
  }
  return out;
}

function wakeEntry(v: unknown): WakeLog | null {
  if (!isObj(v) || typeof v.at !== 'string' || !HHMM.test(v.at)) return null;
  const alarm = typeof v.alarm === 'string' && HHMM.test(v.alarm) ? v.alarm : v.at;
  const puzzles = typeof v.puzzles === 'number' && Number.isFinite(v.puzzles) ? Math.min(5, Math.max(0, Math.round(v.puzzles))) : 0;
  return { at: v.at, alarm, puzzles };
}

/** Alarms he got up to, by date. An older blob kept one entry per date; it reads as a list of one. */
export function parseWake(raw: unknown): Record<string, WakeLog[]> {
  const out: Record<string, WakeLog[]> = {};
  if (!isObj(raw)) return out;
  for (const [date, v] of Object.entries(raw)) {
    if (!ISO.test(date)) continue;
    const list = (Array.isArray(v) ? v : [v]).map(wakeEntry).filter((w): w is WakeLog => w !== null).slice(0, 12);
    if (list.length) out[date] = list;
  }
  return out;
}

export function parseFocus(raw: unknown): FocusSession | undefined {
  if (!isObj(raw) || typeof raw.date !== 'string' || !ISO.test(raw.date)) return undefined;
  const total = typeof raw.totalSeconds === 'number' && Number.isFinite(raw.totalSeconds) ? Math.round(raw.totalSeconds) : 0;
  const banked = typeof raw.bankedSeconds === 'number' && Number.isFinite(raw.bankedSeconds) ? Math.max(0, Math.round(raw.bankedSeconds)) : 0;
  if (total <= 0 || total > 6 * 3600) return undefined;
  const startedAt = typeof raw.startedAt === 'string' && !Number.isNaN(Date.parse(raw.startedAt)) ? raw.startedAt : undefined;
  return {
    date: raw.date,
    ...(typeof raw.itemId === 'string' && ID.test(raw.itemId) ? { itemId: raw.itemId } : {}),
    label: typeof raw.label === 'string' ? raw.label.slice(0, 200) : 'Focus',
    totalSeconds: total,
    bankedSeconds: banked,
    ...(startedAt ? { startedAt } : {}),
  };
}
