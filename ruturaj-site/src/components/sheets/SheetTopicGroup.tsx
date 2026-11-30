import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { Card } from '@/components/ui/primitives';
import { spring } from '@/lib/motion';
import { cn } from '@/lib/cn';
import type { AmazonItem } from '@/engine/amazon';
import { ItemRow } from '@/components/amazon/ItemRow';

/** One pattern of the sheet: a header with its count, the problems behind a disclosure. */
export function SheetTopicGroup({
  topic,
  items,
  done,
  date,
  initiallyOpen,
}: {
  topic: string;
  items: readonly AmazonItem[];
  done: number;
  date: string;
  initiallyOpen: boolean;
}) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(initiallyOpen);
  const complete = done === items.length;

  return (
    <Card className="p-0" animate={false}>
      <motion.button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        whileTap={reduce ? undefined : { scale: 0.99 }}
        transition={spring}
        className="flex min-h-[52px] w-full items-center gap-3 px-4 text-start"
      >
        <span className="min-w-0 flex-1">
          <span className={cn('block text-[14px] font-medium leading-snug', complete ? 'text-faint' : 'text-fg')}>{topic}</span>
          <span className="tnum block text-[12px] text-muted">
            {done} of {items.length} done
          </span>
        </span>
        <span className="h-1.5 w-14 shrink-0 overflow-hidden rounded-full bg-line" aria-hidden>
          <span className="block h-full rounded-full bg-dsa" style={{ width: `${Math.round((done / items.length) * 100)}%` }} />
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : spring} className="shrink-0 text-faint">
          <ChevronDown size={16} />
        </motion.span>
      </motion.button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduce ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: reduce ? 0 : 0.22, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="divide-y divide-line border-t border-line px-1">
              {items.map((item) => (
                <ItemRow key={item.key} item={item} tier={item.tier} date={date} compact />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
