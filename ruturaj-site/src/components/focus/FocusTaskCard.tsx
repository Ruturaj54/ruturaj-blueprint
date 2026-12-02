import { motion, useReducedMotion } from 'framer-motion';
import { Check, ExternalLink, SkipForward, Lightbulb, BookOpenCheck, Sparkles, X } from 'lucide-react';
import type { AmazonOutcome } from '@/lib/schema';
import { spring } from '@/lib/motion';
import { cn } from '@/lib/cn';
import { formatHM, formatClockRange } from '@/engine/schedule';
import type { FocusItem } from '@/engine/focus';

const KIND_LABEL: Partial<Record<FocusItem['kind'], string>> = {
  ai: 'AI track',
  alpha: 'Java DSA',
  recall: 'Revise first',
  amazon: 'Surprise prep',
  revision: 'Cold re-solve',
  lecture: 'Lecture',
  dsa: 'DSA',
};

const OUTCOMES: ReadonlyArray<{ id: AmazonOutcome; label: string; icon: typeof Check; cls: string }> = [
  { id: 'independent', label: 'Solved myself', icon: Sparkles, cls: 'bg-white text-[#1E2969]' },
  { id: 'hint', label: 'Needed a hint', icon: Lightbulb, cls: 'bg-white/14 text-white ring-1 ring-white/25' },
  { id: 'reviewed', label: 'Read the solution', icon: BookOpenCheck, cls: 'bg-white/14 text-white ring-1 ring-white/25' },
];

/**
 * The task in front of him: what it is, why it is today's, the problem link,
 * and how to finish it. A LeetCode problem asks how it went (that sets the
 * spaced re-solve); anything else is simply done. Not done marks it with the
 * cross (it counts against today and comes back first tomorrow); skip moves on
 * without marking anything.
 */
export function FocusTaskCard({
  item,
  onFinish,
  onSkip,
  canSkip,
  onMiss,
}: {
  item: FocusItem;
  onFinish: (outcome?: AmazonOutcome) => void;
  onSkip: () => void;
  canSkip: boolean;
  onMiss: () => void;
}) {
  const reduce = useReducedMotion();
  const tap = reduce ? undefined : { scale: 0.96 };

  return (
    <div className="rounded-[22px] bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur-sm sm:p-5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-white/15 px-2.5 py-[3px] text-[11px] font-semibold uppercase tracking-[0.1em] text-white">
          {KIND_LABEL[item.kind] ?? item.context}
        </span>
        <span className="tnum rounded-full bg-white/10 px-2.5 py-[3px] text-[11px] text-white/80">{formatHM(item.minutes)}</span>
        {item.block && (
          <span className="tnum truncate rounded-full bg-white/10 px-2.5 py-[3px] text-[11px] text-white/70">
            {formatClockRange(item.block.start, item.block.end)}
          </span>
        )}
      </div>
      <h2 className="mt-3 font-display text-[21px] font-extrabold leading-snug text-white">{item.title}</h2>
      <p className="mt-1.5 text-[13px] leading-relaxed text-white/75">{item.reason}</p>
      {item.url && (
        <a
          href={item.url}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/12 px-3.5 text-[13px] font-medium text-white ring-1 ring-white/20"
        >
          {item.lc ? 'Open on LeetCode' : 'Open the lesson'}
          <ExternalLink size={13} />
        </a>
      )}

      <div className="mt-4">
        {item.lc ? (
          <div className="grid gap-2">
            {OUTCOMES.map((o) => (
              <motion.button
                key={o.id}
                type="button"
                onClick={() => onFinish(o.id)}
                whileTap={tap}
                transition={spring}
                className={cn('inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[14px] text-[14.5px] font-semibold', o.cls)}
              >
                <o.icon size={16} />
                {o.label}
              </motion.button>
            ))}
          </div>
        ) : (
          <motion.button
            type="button"
            onClick={() => onFinish()}
            whileTap={tap}
            transition={spring}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-white text-[15px] font-semibold text-[#1E2969]"
          >
            <Check size={17} strokeWidth={2.75} />
            Mark done
          </motion.button>
        )}
        <div className="mt-2 grid grid-cols-2 gap-2">
          <motion.button
            type="button"
            onClick={onMiss}
            whileTap={tap}
            transition={spring}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[14px] text-[13.5px] font-medium text-red-200 ring-1 ring-red-300/30 hover:bg-red-400/10"
          >
            <X size={15} strokeWidth={2.75} />
            Not done
          </motion.button>
          {canSkip ? (
            <motion.button
              type="button"
              onClick={onSkip}
              whileTap={tap}
              transition={spring}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[14px] text-[13.5px] font-medium text-white/75 hover:bg-white/10"
            >
              <SkipForward size={15} />
              Skip for now
            </motion.button>
          ) : (
            <span />
          )}
        </div>
      </div>
    </div>
  );
}
