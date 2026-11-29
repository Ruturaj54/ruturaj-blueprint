import { motion, useReducedMotion } from 'framer-motion';
import { spring } from '@/lib/motion';
import { cn } from '@/lib/cn';
import type { FocusItem } from '@/engine/focus';

/** Today's tasks as dots: filled when done, ringed when current. Tap one to switch to it. */
export function FocusQueue({ items, currentId, onPick }: { items: FocusItem[]; currentId: string | null; onPick: (id: string) => void }) {
  const reduce = useReducedMotion();
  const done = items.filter((i) => i.done).length;
  if (items.length === 0) return null;
  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="flex flex-wrap items-center justify-center gap-2" role="list" aria-label="Today's tasks">
        {items.map((item) => {
          const current = item.id === currentId;
          return (
            <motion.button
              key={item.id}
              type="button"
              role="listitem"
              onClick={() => !item.done && onPick(item.id)}
              disabled={item.done}
              aria-label={`${item.title}${item.done ? ', done' : current ? ', current' : ''}`}
              whileTap={reduce || item.done ? undefined : { scale: 0.85 }}
              animate={{ scale: current ? 1.15 : 1 }}
              transition={spring}
              className="grid size-[32px] place-items-center"
            >
              <span
                className={cn(
                  'block rounded-full transition-colors',
                  item.done ? 'size-[12px] bg-white' : current ? 'size-[14px] border-[3px] border-white bg-transparent' : 'size-[10px] bg-white/30',
                )}
              />
            </motion.button>
          );
        })}
      </div>
      <p className="tnum text-[12px] text-white/70">
        {done} of {items.length} done
      </p>
    </div>
  );
}
