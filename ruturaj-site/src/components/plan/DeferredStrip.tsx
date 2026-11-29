import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CalendarArrowUp, Undo2 } from 'lucide-react';
import { Card } from '@/components/ui/primitives';
import { useUpdateState } from '@/hooks/useAppState';
import { spring } from '@/lib/motion';
import { formatHM } from '@/engine/schedule';
import { moveItem } from '@/engine/day-edit';
import type { DeferredItem } from '@/engine/today-items';

/** Tasks sent to tomorrow from today, one tap from coming back. Hidden when there are none. */
export function DeferredStrip({ date, items }: { date: string; items: DeferredItem[] }) {
  const update = useUpdateState();
  const reduce = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {items.length > 0 && (
        <motion.div
          key="deferred"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={spring}
        >
          <Card tone="warn" animate={false} className="p-3">
            <p className="flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-warn">
              <CalendarArrowUp size={13} />
              Sent to tomorrow · {items.length}
            </p>
            <ul className="mt-1.5">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-2 px-1">
                  <span className="min-w-0 flex-1 truncate text-[13px] text-fg">{item.title}</span>
                  <span className="tnum shrink-0 font-mono text-[11px] text-muted">{formatHM(item.minutes)}</span>
                  <button
                    type="button"
                    onClick={() => update((d) => moveItem(d, date, item.id, null))}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1 px-1.5 text-[12px] font-medium text-accent"
                  >
                    <Undo2 size={13} />
                    Bring back
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
