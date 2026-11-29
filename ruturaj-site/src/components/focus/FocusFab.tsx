import { motion, useReducedMotion } from 'framer-motion';
import { Timer } from 'lucide-react';
import { useAppState } from '@/hooks/useAppState';
import { focusElapsed } from '@/engine/focus';
import { spring } from '@/lib/motion';
import { cn } from '@/lib/cn';
import { clockText, useNow } from './useFocusClock';

/** Seconds left in the running session, or null when nothing is running. */
function useRunningLeft(): number | null {
  const state = useAppState();
  const s = state.focus;
  const running = Boolean(s?.startedAt);
  const now = useNow(running, 1000);
  return s && running ? Math.max(0, s.totalSeconds - focusElapsed(state, now)) : null;
}

/**
 * The centre of the bottom bar: one tap into Focus. While a session runs it
 * shows the time left and a slow pulse, so a session started earlier is never
 * forgotten behind another tab.
 */
export function FocusFab({ onClick }: { onClick: () => void }) {
  const reduce = useReducedMotion();
  const left = useRunningLeft();
  return (
    <div className="relative flex min-h-[58px] justify-center">
      <motion.button
        type="button"
        onClick={onClick}
        whileTap={reduce ? undefined : { scale: 0.9 }}
        transition={spring}
        aria-label={left !== null ? `Focus running, ${clockText(left)} left` : 'Start focus'}
        className="hero-gradient absolute -top-5 grid size-[60px] place-items-center rounded-full text-white shadow-[0_8px_24px_rgb(35_58_158/0.45)] ring-4 ring-surface"
      >
        {left !== null && !reduce && (
          <motion.span
            aria-hidden
            className="absolute inset-0 rounded-full border-2 border-white/60"
            animate={{ scale: [1, 1.4], opacity: [0.6, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
          />
        )}
        {left !== null ? <span className="tnum font-mono text-[12px] font-bold">{clockText(left)}</span> : <Timer size={25} />}
      </motion.button>
      <span className={cn('absolute bottom-[7px] text-[10.5px] font-semibold', left !== null ? 'text-success' : 'text-accent')}>
        {left !== null ? 'Running' : 'Focus'}
      </span>
    </div>
  );
}

/** The desktop sidebar's version: a full-width button under the day chip. */
export function FocusSideButton({ onClick, active }: { onClick: () => void; active: boolean }) {
  const reduce = useReducedMotion();
  const left = useRunningLeft();
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={reduce ? undefined : { scale: 0.97 }}
      transition={spring}
      aria-current={active ? 'page' : undefined}
      className="hero-gradient mx-3 mb-4 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] text-[14px] font-semibold text-white shadow-card"
    >
      <Timer size={17} />
      {left !== null ? `Focus · ${clockText(left)} left` : 'Start focus'}
    </motion.button>
  );
}
