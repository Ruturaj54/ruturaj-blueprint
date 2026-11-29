import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Timer } from 'lucide-react';
import { popSpring, spring } from '@/lib/motion';

/**
 * The end of the list: a check that draws itself, what the day added up to,
 * and two ways on: back to My Day, or a free session for whatever he wants.
 */
export function FocusDone({ tasks, minutes, onBack, onFree }: { tasks: number; minutes: number; onBack: () => void; onFree: () => void }) {
  const reduce = useReducedMotion();
  return (
    <div className="flex flex-col items-center px-2 pt-6 text-center">
      <motion.div
        initial={reduce ? false : { scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={popSpring}
        className="relative grid size-[132px] place-items-center rounded-full bg-white/12 ring-1 ring-white/20"
      >
        {!reduce && (
          <motion.span
            aria-hidden
            className="absolute inset-0 rounded-full border-2 border-white/50"
            initial={{ scale: 1, opacity: 0.7 }}
            animate={{ scale: 1.6, opacity: 0 }}
            transition={{ duration: 1.1, ease: 'easeOut', delay: 0.25 }}
          />
        )}
        <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
          <motion.path
            d="M16 33 L28 45 L49 21"
            fill="none"
            stroke="white"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.55, ease: 'easeOut', delay: 0.2 }}
          />
        </svg>
      </motion.div>
      <h2 className="mt-6 font-display text-[26px] font-extrabold leading-tight text-white">Today&rsquo;s plan is done.</h2>
      <p className="tnum mt-2 max-w-[320px] text-[14px] leading-relaxed text-white/75">
        {tasks} task{tasks === 1 ? '' : 's'} closed{minutes > 0 ? `, ${minutes} focused minutes logged` : ''}. Revise tonight, plan
        tomorrow, sleep on time.
      </p>
      <div className="mt-7 grid w-full max-w-[340px] gap-2">
        <motion.button
          type="button"
          onClick={onBack}
          whileTap={reduce ? undefined : { scale: 0.96 }}
          transition={spring}
          className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[14px] bg-white text-[15px] font-semibold text-[#1E2969]"
        >
          <ArrowLeft size={17} />
          Back to My Day
        </motion.button>
        <motion.button
          type="button"
          onClick={onFree}
          whileTap={reduce ? undefined : { scale: 0.96 }}
          transition={spring}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[14px] text-[14px] font-medium text-white ring-1 ring-white/25"
        >
          <Timer size={16} />
          Keep going: free focus
        </motion.button>
      </div>
    </div>
  );
}
