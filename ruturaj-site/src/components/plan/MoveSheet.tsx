import { useCallback, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CalendarArrowUp, Check, Wand2 } from 'lucide-react';
import { Sheet } from '@/components/ui/Sheet';
import { useAppState, useUpdateState } from '@/hooks/useAppState';
import { spring, listContainer, listItem } from '@/lib/motion';
import { cn } from '@/lib/cn';
import { formatHM, formatClockRange } from '@/engine/schedule';
import { scheduleFor } from '@/engine/day-plan';
import { todayWork } from '@/engine/today-items';
import { canTarget, moveItem, TOMORROW } from '@/engine/day-edit';
import { withDinner } from '@/data/meals';
import { KIND_ICON } from './kindIcons';
import { useMoveRequests, type MoveRequest } from './planEvents';

/**
 * "Do this one later": every block of the day a task can go in, with how much
 * room is left in it, plus tomorrow, plus handing it back to the planner. The
 * task goes in whole, even past the block's end; he chose the block.
 */
export function MoveSheet() {
  const [req, setReq] = useState<MoveRequest | null>(null);
  useMoveRequests(useCallback((r: MoveRequest) => setReq(r), []));
  const close = useCallback(() => setReq(null), []);
  return (
    <Sheet
      open={req !== null}
      onClose={close}
      title="Move this task"
      subtitle={req ? `${req.item.title} · ${formatHM(req.item.minutes)}` : null}
    >
      {req && <Targets req={req} onDone={close} />}
    </Sheet>
  );
}

function Targets({ req, onDone }: { req: MoveRequest; onDone: () => void }) {
  const state = useAppState();
  const update = useUpdateState();
  const reduce = useReducedMotion();
  const { date, item } = req;
  const work = todayWork(state, date);
  const schedule = scheduleFor(state, date, work.items);
  const slots = withDinner(schedule.slots, date, state.settings.walkTargetKm);
  const current = slots.find((s) => s.items.some((i) => i.id === item.id))?.id ?? null;
  const pinnedTo = state.dayEdits[date]?.moves?.[item.id] ?? null;
  const targets = slots.filter(canTarget);

  const choose = (target: string | null) => {
    update((d) => moveItem(d, date, item.id, target));
    onDone();
  };

  const row = (key: string, active: boolean, onClick: () => void, content: React.ReactNode) => (
    <motion.li key={key} variants={listItem}>
      <motion.button
        type="button"
        onClick={onClick}
        whileTap={reduce ? undefined : { scale: 0.98 }}
        transition={spring}
        className={cn(
          'flex min-h-[56px] w-full items-center gap-3 rounded-[14px] border px-3 py-2.5 text-left transition-colors',
          active ? 'border-accent/45 bg-accent-soft' : 'border-line bg-surface hover:bg-raised',
        )}
      >
        {content}
        {active && <Check size={16} className="shrink-0 text-accent" />}
      </motion.button>
    </motion.li>
  );

  return (
    <motion.ul variants={listContainer} initial={reduce ? false : 'hidden'} animate="show" className="space-y-1.5">
      {targets.map((slot) => {
        const Icon = KIND_ICON[slot.kind].icon;
        const free = slot.capacity - slot.used + (slot.id === current ? item.minutes : 0);
        const room = slot.capacity > 0 ? (free > 0 ? `${formatHM(free)} free` : 'full · it will run over') : 'no study planned here';
        return row(
          slot.id,
          slot.id === current,
          () => choose(slot.id),
          <>
            <Icon size={16} className={cn('shrink-0', KIND_ICON[slot.kind].text)} />
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 block text-[14px] font-medium leading-snug text-fg">{slot.label}</span>
              <span className="tnum block text-[12px] text-muted">
                {formatClockRange(slot.start, slot.end)} · {room}
              </span>
            </span>
          </>,
        );
      })}
      {row(
        'tomorrow',
        pinnedTo === TOMORROW,
        () => choose(TOMORROW),
        <>
          <CalendarArrowUp size={16} className="shrink-0 text-warn" />
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-medium text-fg">Tomorrow</span>
            <span className="block text-[12px] text-muted">Off today and off today&rsquo;s score; it leads tomorrow.</span>
          </span>
        </>,
      )}
      {pinnedTo &&
        row(
          'auto',
          false,
          () => choose(null),
          <>
            <Wand2 size={16} className="shrink-0 text-muted" />
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium text-fg">Let the planner place it</span>
              <span className="block text-[12px] text-muted">Back to where the timetable would put it.</span>
            </span>
          </>,
        )}
    </motion.ul>
  );
}
