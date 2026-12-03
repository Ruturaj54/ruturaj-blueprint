import { useCallback, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { RotateCcw, CalendarArrowUp, Undo2, EyeOff, Eye } from 'lucide-react';
import { Sheet } from '@/components/ui/Sheet';
import { Button, Chip } from '@/components/ui/primitives';
import { useAppState, useUpdateState } from '@/hooks/useAppState';
import { spring } from '@/lib/motion';
import { cn } from '@/lib/cn';
import { formatLong, todayISO } from '@/engine/dates';
import { blockMinutes, formatHM, formatClock } from '@/engine/schedule';
import { slotsFor, usualSlotsFor } from '@/engine/day-plan';
import { todayWork } from '@/engine/today-items';
import { boundaryOk, boundaryRange, canSkip, dayEditFor, moveItem, resetDay, setBlockStart, setSkipped } from '@/engine/day-edit';
import { withDinner } from '@/data/meals';
import { KIND_ICON } from './kindIcons';
import { useDayEditorRequests } from './planEvents';
import { EveningShift, BusyEditor } from './DayExtras';

/**
 * The day editor. Every block of the chosen day with its start time: change
 * one and the block before it ends there. Study, startup and walk blocks can
 * be skipped for the day. Tasks sent to tomorrow are listed with a way back.
 * Nothing here touches the usual timetable in Settings.
 */
export function DayEditSheet() {
  const [date, setDate] = useState<string | null>(null);
  useDayEditorRequests(useCallback((d: string) => setDate(d), []));
  const close = useCallback(() => setDate(null), []);
  return (
    <Sheet
      open={date !== null}
      onClose={close}
      title={date === todayISO() ? 'Edit today' : 'Edit the day'}
      subtitle={
        date ? (
          <>
            {formatLong(date)}. Only this day changes; your usual timetable stays in Settings. Move a block&rsquo;s start
            and the block before it ends there.
          </>
        ) : null
      }
      footer={date ? <Footer date={date} onDone={close} /> : null}
    >
      {date && <EditorBody date={date} />}
    </Sheet>
  );
}

function Footer({ date, onDone }: { date: string; onDone: () => void }) {
  const state = useAppState();
  const update = useUpdateState();
  const edited = Boolean(dayEditFor(state, date));
  return (
    <div className="flex gap-2">
      {edited && (
        <Button variant="ghost" onClick={() => update((d) => resetDay(d, date))}>
          <RotateCcw size={15} />
          Reset day
        </Button>
      )}
      <Button variant="primary" className="flex-1" onClick={onDone}>
        Done
      </Button>
    </div>
  );
}

function EditorBody({ date }: { date: string }) {
  const state = useAppState();
  const update = useUpdateState();
  const reduce = useReducedMotion();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const slots = withDinner(slotsFor(state, date), date, state.settings.walkTargetKm);
  const usual = new Map(usualSlotsFor(state, date).map((s) => [s.id, s.start]));
  const deferred = todayWork(state, date).deferred;

  const changeStart = (i: number, value: string) => {
    const slot = slots[i];
    if (!slot || !value) return;
    const range = boundaryRange(slots, i);
    if (!boundaryOk(slots, i, value)) {
      setErrors((e) => ({ ...e, [slot.id]: range ? `Pick a time between ${formatClock(range.min)} and ${formatClock(range.max)}.` : 'That time does not fit here.' }));
      return;
    }
    setErrors(({ [slot.id]: _gone, ...rest }) => rest);
    update((d) => setBlockStart(d, date, slot.id, value === usual.get(slot.id) ? null : value));
  };

  return (
    <div>
      <EveningShift date={date} />
      <BusyEditor date={date} />
      <ol className="space-y-1.5">
        {slots.map((slot, i) => {
          const kind = KIND_ICON[slot.kind];
          const Icon = kind.icon;
          const usualStart = usual.get(slot.id);
          const moved = usualStart !== undefined && usualStart !== slot.start;
          return (
            <motion.li
              key={slot.id}
              layout={reduce ? false : 'position'}
              transition={spring}
              className={cn(
                'rounded-[14px] border px-3 py-2.5 transition-colors',
                slot.skipped ? 'border-dashed border-line2 bg-raised' : moved ? 'border-accent/35 bg-accent-soft/60' : 'border-line bg-surface',
              )}
            >
              <div className="flex items-start gap-3">
                <input
                  type="time"
                  value={slot.start}
                  onChange={(e) => changeStart(i, e.target.value)}
                  aria-label={`${slot.label} starts at`}
                  className="tnum h-[44px] w-[128px] shrink-0 rounded-[10px] border border-line2 bg-surface px-2.5 font-mono text-[14px] text-fg outline-none focus:border-accent"
                />
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className={cn('flex items-start gap-1.5 text-[13.5px] font-medium leading-snug', slot.skipped ? 'text-faint line-through' : 'text-fg')}>
                    <Icon size={14} className={cn('mt-[3px] shrink-0', kind.text)} />
                    <span className="line-clamp-2">{slot.label}</span>
                  </p>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <p className="tnum text-[11.5px] text-muted">
                      until {formatClock(slot.end)} · {formatHM(blockMinutes(slot.start, slot.end))}
                      {moved && <span className="text-accent"> · usually {formatClock(usualStart)}</span>}
                    </p>
                    {canSkip(slot) && (
                      <motion.button
                        type="button"
                        onClick={() => update((d) => setSkipped(d, date, slot.id, !slot.skipped))}
                        whileTap={reduce ? undefined : { scale: 0.92 }}
                        transition={spring}
                        aria-pressed={Boolean(slot.skipped)}
                        aria-label={`${slot.skipped ? 'Bring back' : 'Skip'} ${slot.label} for this day`}
                        className={cn(
                          '-my-2 -mr-1.5 inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-full px-2 text-[12px] font-semibold transition-colors',
                          slot.skipped ? 'text-accent' : 'text-muted hover:text-fg',
                        )}
                      >
                        {slot.skipped ? <Eye size={13} /> : <EyeOff size={13} />}
                        {slot.skipped ? 'Bring back' : 'Skip'}
                      </motion.button>
                    )}
                  </div>
                </div>
              </div>
              {errors[slot.id] && <p className="mt-1.5 text-[12px] text-danger">{errors[slot.id]}</p>}
            </motion.li>
          );
        })}
      </ol>

      {deferred.length > 0 && (
        <div className="mt-5">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            <CalendarArrowUp size={13} />
            Sent to tomorrow
          </p>
          <ul className="mt-2 space-y-1.5">
            {deferred.map((item) => (
              <li key={item.id} className="flex items-center gap-2 rounded-[12px] border border-line px-3 py-2">
                <span className="min-w-0 flex-1 text-[13px] text-fg">{item.title}</span>
                <Chip>{formatHM(item.minutes)}</Chip>
                <button
                  type="button"
                  onClick={() => update((d) => moveItem(d, date, item.id, null))}
                  className="inline-flex min-h-[40px] items-center gap-1 px-1.5 text-[12px] font-medium text-accent"
                >
                  <Undo2 size={13} />
                  Bring back
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-4 text-[12px] leading-relaxed text-faint">
        To move a task to another block, open the timetable and tap Move on the task.
      </p>
    </div>
  );
}
