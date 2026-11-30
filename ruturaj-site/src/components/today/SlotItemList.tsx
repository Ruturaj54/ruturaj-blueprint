import { motion, useReducedMotion } from 'framer-motion';
import { CornerDownRight, Pin, ArrowLeftRight } from 'lucide-react';
import { Chip } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';
import { spring } from '@/lib/motion';
import { formatHM, type SlotItem } from '@/engine/schedule';
import { openMoveSheet } from '@/components/plan/planEvents';

const DOT: Record<SlotItem['kind'], string> = {
  amazon: 'bg-accent',
  revision: 'bg-warn',
  lecture: 'bg-info',
  course: 'bg-accent',
  build: 'bg-accent',
  dsa: 'bg-dsa',
  ai: 'bg-accent',
  alpha: 'bg-dsa',
  recall: 'bg-warn',
  design: 'bg-amazon',
  story: 'bg-warn',
  sheet: 'bg-dsa',
};

/**
 * The work placed inside one block, with its done state from the day log. On
 * the live day (a `date`) every open task has a Move button: another block,
 * tomorrow, or back to the planner.
 */
export function SlotItemList({
  slotId,
  items,
  completed,
  date,
}: {
  slotId: string;
  items: SlotItem[];
  completed: ReadonlySet<string>;
  date?: string;
}) {
  const reduce = useReducedMotion();
  if (items.length === 0) {
    return <p className="mt-2 text-[12px] text-faint">Nothing scheduled here yet.</p>;
  }
  return (
    <ul className="mt-2.5 space-y-2">
      {items.map((item) => {
        const done = completed.has(item.id);
        return (
          <li key={`${slotId}-${item.id}`} className="flex items-start gap-2">
            <span className={cn('mt-[7px] size-[6px] shrink-0 rounded-full', done ? 'bg-success' : DOT[item.kind])} />
            <div className="min-w-0 flex-1">
              <p className={cn('text-[13px] leading-snug', done ? 'text-faint line-through' : 'text-fg')}>{item.title}</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <Chip>
                  {item.partial && item.totalMinutes
                    ? `${formatHM(item.minutes)} of ${formatHM(item.totalMinutes)}`
                    : formatHM(item.minutes)}
                </Chip>
                <Chip tone={item.kind === 'dsa' || item.kind === 'lecture' ? 'info' : item.kind === 'sheet' ? 'dsa' : item.kind === 'revision' ? 'warn' : 'default'}>{item.context}</Chip>
                {item.pinned && (
                  <Chip tone="accent">
                    <Pin size={11} />
                    Moved here
                  </Chip>
                )}
                {item.carried && (
                  <Chip tone="accent">
                    <CornerDownRight size={11} />
                    Carried over
                  </Chip>
                )}
                {done && <Chip tone="success">Done</Chip>}
              </div>
            </div>
            {date && !done && (
              <motion.button
                type="button"
                onClick={() => openMoveSheet({ date, item: { id: item.id, title: item.title, minutes: item.totalMinutes ?? item.minutes } })}
                whileTap={reduce ? undefined : { scale: 0.9 }}
                transition={spring}
                aria-label={`Move ${item.title}`}
                className="-my-1 inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium text-accent hover:bg-accent-soft"
              >
                <ArrowLeftRight size={13} />
                Move
              </motion.button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
