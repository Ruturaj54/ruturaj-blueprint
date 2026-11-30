import { motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { spring } from '@/lib/motion';
import { cn } from '@/lib/cn';

/**
 * The cross beside a task: "I did not do this." Pressed, it turns red and the
 * task comes back first tomorrow; pressed again, it clears.
 */
export function MissButton({ missed, onChange, label }: { missed: boolean; onChange: (next: boolean) => void; label: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.button
      type="button"
      aria-pressed={missed}
      aria-label={missed ? `Marked not done: ${label}. Tap to clear` : `Mark not done: ${label}`}
      onClick={() => onChange(!missed)}
      whileTap={reduce ? undefined : { scale: 0.88 }}
      transition={spring}
      className="grid size-11 shrink-0 place-items-center"
    >
      <motion.span
        animate={reduce ? undefined : { scale: missed ? [1, 0.86, 1] : 1 }}
        transition={spring}
        className={cn(
          'grid size-[22px] place-items-center rounded-[7px] border-2 transition-colors',
          missed ? 'border-danger bg-danger text-on-accent' : 'border-line2 bg-surface text-faint',
        )}
      >
        <X size={13} strokeWidth={3} />
      </motion.span>
    </motion.button>
  );
}

/** The line under a crossed task. */
export function MissedNote() {
  return <span className="mt-1 inline-block text-[12px] font-medium text-danger">Not done · comes back first tomorrow</span>;
}
