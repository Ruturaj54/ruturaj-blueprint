import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ChevronDown, PencilLine } from 'lucide-react';
import { Chip, ProgressBar } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';
import { spring, rowItem } from '@/lib/motion';
import { formatHM, formatClock, type Slot } from '@/engine/schedule';
import { KIND_ICON as KIND } from '@/components/plan/kindIcons';
import { SlotItemList } from './SlotItemList';

export type RowTime = 'past' | 'now' | 'future';

/**
 * One entry of the day. Study blocks show their items, done state and a fill
 * bar; the header opens the block's note. The entry happening now is open
 * and highlighted, entries already behind him dim, a block he edited for the
 * day carries a pencil, and a skipped one is struck through. With a `date`
 * (the live day) each task can be moved.
 */
export function TimelineRow({
  slot,
  time,
  completed,
  last,
  date,
}: {
  slot: Slot;
  time: RowTime;
  completed: ReadonlySet<string>;
  last: boolean;
  date?: string;
}) {
  const reduce = useReducedMotion();
  const now = time === 'now';
  const [open, setOpen] = useState(now);
  // When this entry becomes the live one, open its note without a tap.
  useEffect(() => {
    if (now) setOpen(true);
  }, [now]);
  const study = slot.kind === 'study';
  const holdsWork = slot.capacity > 0 || slot.items.length > 0;
  const over = slot.capacity > 0 && slot.used > slot.capacity;
  const kind = KIND[slot.kind];
  const Icon = kind.icon;
  const pct = slot.capacity > 0 ? (slot.used / slot.capacity) * 100 : 0;

  const hasMeta = now || slot.skipped || slot.edited || holdsWork;
  const meta = hasMeta ? (
    <>
      {now && <Chip tone="accent">Now</Chip>}
      {slot.skipped && <Chip>Skipped today</Chip>}
      {slot.edited && !slot.skipped && (
        <span className="inline-flex shrink-0 text-accent" title="Changed for this day">
          <PencilLine size={13} />
        </span>
      )}
      {holdsWork && (
        <span className={cn('tnum shrink-0 font-mono text-[11px]', over ? 'text-warn' : 'text-faint')}>
          {slot.capacity > 0 ? `${formatHM(slot.used)}/${formatHM(slot.capacity)}` : formatHM(slot.used)}
        </span>
      )}
    </>
  ) : null;

  return (
    // The outer layer enters with the stagger; the inner one keeps a past row dimmed.
    <motion.div variants={rowItem}>
      <div className={cn('relative flex gap-3', time === 'past' && 'opacity-55')}>
        <div className="w-[54px] shrink-0 whitespace-nowrap pt-3 text-right">
          <p className={cn('tnum font-mono text-[12px] leading-none', now ? 'text-accent' : study ? 'text-fg' : 'text-muted')}>
            <Clock12 hhmm={slot.start} />
          </p>
          <p className="tnum mt-1 font-mono text-[10px] leading-none text-faint">
            <Clock12 hhmm={slot.end} />
          </p>
        </div>

        <div className="relative flex w-[14px] shrink-0 justify-center">
          <span className={cn('absolute top-0 w-[2px] rounded-full', kind.rail, last ? 'h-[22px]' : 'bottom-0')} />
          <motion.span
            className={cn('relative mt-[14px] size-[10px] rounded-full border-2 border-bg', now ? 'bg-accent' : kind.rail)}
            animate={now && !reduce ? { scale: [1, 1.35, 1] } : { scale: 1 }}
            transition={now && !reduce ? { duration: 1.8, repeat: Infinity } : spring}
          />
        </div>

        <div className="min-w-0 flex-1 pb-2.5">
          <div
            className={cn(
              'rounded-[12px] border transition-colors',
              now ? 'border-accent/40 bg-accent-soft' : slot.skipped ? 'border-dashed border-line2' : study ? 'border-line bg-surface' : 'border-transparent',
            )}
          >
            <motion.button
              type="button"
              onClick={() => setOpen((v) => !v)}
              whileTap={reduce ? undefined : { scale: 0.985 }}
              transition={spring}
              aria-expanded={open}
              className="flex min-h-[44px] w-full items-center gap-2 rounded-[12px] px-3 py-2.5 text-left hover:bg-raised/60"
            >
              <Icon size={15} className={cn('shrink-0 self-start mt-[3px]', kind.text)} />
              <span className="min-w-0 flex-1">
                <span className={cn('block text-[14px] leading-snug', slot.skipped ? 'text-faint line-through' : 'text-fg', (study || now) && 'font-medium')}>
                  {slot.label}
                </span>
                {/* On a phone the chips sit under the title, so the title keeps the width. */}
                {meta && <span className="mt-1 flex flex-wrap items-center gap-1.5 sm:hidden">{meta}</span>}
              </span>
              {meta && <span className="hidden shrink-0 items-center gap-2 sm:flex">{meta}</span>}
              <motion.span animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : spring} className="shrink-0 text-faint">
                <ChevronDown size={14} />
              </motion.span>
            </motion.button>

            {holdsWork && (
              <div className="px-3 pb-2.5">
                {slot.capacity > 0 && <ProgressBar value={pct} tone={over ? 'warn' : 'accent'} />}
                <SlotItemList slotId={slot.id} items={slot.items} completed={completed} date={date} />
              </div>
            )}

            <AnimatePresence initial={false}>
              {open && (
                <motion.p
                  initial={reduce ? false : { height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={reduce ? { duration: 0 } : spring}
                  className="overflow-hidden px-3 text-[12px] leading-relaxed text-muted"
                >
                  <span className="block pb-2.5">{slot.note}</span>
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/** "5:30" with a small "PM": the 12-hour time in a column built for five characters. */
function Clock12({ hhmm }: { hhmm: string }) {
  const [time, half] = formatClock(hhmm).split(' ');
  return (
    <>
      {time}
      <span className="ml-[2px] text-[0.72em] tracking-tight">{half}</span>
    </>
  );
}
