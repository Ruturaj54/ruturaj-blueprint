import { useState } from 'react';
import { Video, CalendarX2, Trash2 } from 'lucide-react';
import { Button, inputCls } from '@/components/ui/primitives';
import { Segmented } from '@/components/ui/controls';
import { useAppState, useUpdateState } from '@/hooks/useAppState';
import { formatClock, formatClockRange } from '@/engine/schedule';
import { slotsFor, usualSlotsFor } from '@/engine/day-plan';
import { setEveningShift, shiftFrom, setBusy, SHIFT_CHOICES } from '@/engine/day-edit';

/*
 * The day editor's two quick changes for evenings that are not his own: a
 * freelance call that pushes the evening later, and a time blocked out
 * (a company dinner, a meeting) that the plan works around. Split out of
 * DayEditSheet.tsx.
 */

type ShiftId = 'off' | `${(typeof SHIFT_CHOICES)[number]}`;

/**
 * A freelance call in the evening: every block from block 1 on starts later
 * that day, and the plan keeps all its work. Lights out moves by the same.
 */
export function EveningShift({ date }: { date: string }) {
  const state = useAppState();
  const update = useUpdateState();
  const usual = usualSlotsFor(state, date);
  const from = usual[shiftFrom(usual)];
  if (!from) return null;
  const shift = state.dayEdits[date]?.shift ?? 0;
  const value: ShiftId = SHIFT_CHOICES.some((m) => m === shift) ? (String(shift) as ShiftId) : 'off';
  const options: Array<{ id: ShiftId; label: string }> = [
    { id: 'off', label: 'As usual' },
    ...SHIFT_CHOICES.map((m) => ({ id: String(m) as ShiftId, label: m === 60 ? '+1 h' : `+${m} min` })),
  ];
  const sleep = slotsFor(state, date).find((s) => s.kind === 'sleep');
  return (
    <div className="mb-4 rounded-[14px] border border-line bg-raised px-3 py-3">
      <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-fg">
        <Video size={14} className="text-accent" />
        Freelance call this evening?
      </p>
      <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
        Everything from {formatClock(from.start)} on starts later, just for this day. Every task stays in the plan.
      </p>
      <Segmented
        className="mt-2.5"
        value={value}
        options={options}
        layoutId={`shift-${date}`}
        onChange={(next) => update((d) => setEveningShift(d, date, next === 'off' ? null : Number(next)))}
      />
      {shift > 0 && sleep && (
        <p className="mt-2 text-[12px] text-muted">
          Starts at {formatClock(slotsFor(state, date)[shiftFrom(usual)]?.start ?? from.start)} tonight; lights out moves
          to {formatClock(sleep.start)}.
        </p>
      )}
    </div>
  );
}

/** A time blocked out for this day. Blocks it overlaps are cut; what no longer fits continues tomorrow. */
export function BusyEditor({ date }: { date: string }) {
  const state = useAppState();
  const update = useUpdateState();
  const busy = state.dayEdits[date]?.busy;
  const [label, setLabel] = useState('');
  const [start, setStart] = useState('19:00');
  const [end, setEnd] = useState('21:00');
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    if (!start || !end || start === end) return setError('Pick a start and an end.');
    setError(null);
    update((d) => setBusy(d, date, { start, end, label: label || 'Busy' }));
  };

  if (busy) {
    return (
      <div className="mb-4 flex items-center gap-3 rounded-[14px] border border-accent/30 bg-accent-soft/60 px-3 py-3">
        <CalendarX2 size={16} className="shrink-0 text-accent" />
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-semibold text-fg">{busy.label}</p>
          <p className="tnum text-[12px] text-muted">{formatClockRange(busy.start, busy.end)} · blocked out; the plan works around it</p>
        </div>
        <Button variant="ghost" onClick={() => update((d) => setBusy(d, date, null))} aria-label={`Remove ${busy.label}`}>
          <Trash2 size={14} /> Remove
        </Button>
      </div>
    );
  }
  return (
    <div className="mb-4 rounded-[14px] border border-line bg-raised px-3 py-3">
      <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-fg">
        <CalendarX2 size={14} className="text-accent" />
        Something else on? Block out the time
      </p>
      <p className="mt-0.5 text-[12px] leading-relaxed text-muted">A company dinner or a meeting. Blocks in that time step aside; what no longer fits moves to tomorrow.</p>
      <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="What is it? e.g. Company dinner" aria-label="What is it" className={`${inputCls} mt-2.5`} />
      <div className="mt-2 flex items-center gap-2">
        <input type="time" value={start} onChange={(e) => setStart(e.target.value)} aria-label="From" className={inputCls} />
        <span className="text-[12px] text-muted">to</span>
        <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} aria-label="Until" className={inputCls} />
      </div>
      <Button className="mt-2 w-full" onClick={save}>
        Block out {start && end && start !== end ? formatClockRange(start, end) : 'the time'}
      </Button>
      {error && <p className="mt-1.5 text-[12px] text-danger">{error}</p>}
    </div>
  );
}
