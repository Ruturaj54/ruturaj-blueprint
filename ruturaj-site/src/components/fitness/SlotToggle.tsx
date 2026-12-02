import { motion, useReducedMotion } from 'framer-motion';
import { Sunrise, Sunset, BedDouble, type LucideIcon } from 'lucide-react';
import type { ExerciseSlot } from '@/engine/schedule';
import { cn } from '@/lib/cn';
import { spring } from '@/lib/motion';

const WEEKDAY: ReadonlyArray<{ id: ExerciseSlot; label: string; Icon: LucideIcon }> = [
  { id: 'morning', label: 'Morning', Icon: Sunrise },
  { id: 'evening', label: 'Evening', Icon: Sunset },
  { id: 'rest', label: 'Rest', Icon: BedDouble },
];

const WEEKEND: ReadonlyArray<{ id: ExerciseSlot; label: string; Icon: LucideIcon }> = [
  { id: 'morning', label: 'Run today', Icon: Sunrise },
  { id: 'rest', label: 'Rest today', Icon: BedDouble },
];

const HINT: Record<ExerciseSlot, string> = {
  morning: 'Missed the morning? Evening moves today’s run to after block 1, in place of the 7:45 PM session. Rest gives the hour to stretching.',
  evening: 'Today only: the run is after block 1, in place of the break and the 7:45 PM session, which picks up tomorrow.',
  rest: 'Today only: that hour becomes stretching and a slow walk. The night walk still stands.',
};

/**
 * Today's run: in the morning by default, moved to the evening on a weekday
 * whose morning was missed, or a planned rest. The night walk stays either way.
 */
export function SlotToggle({ value, weekend, onChange }: { value: ExerciseSlot; weekend: boolean; onChange: (next: ExerciseSlot) => void }) {
  const reduce = useReducedMotion();
  const options = weekend ? WEEKEND : WEEKDAY;
  return (
    <div>
      <div role="radiogroup" aria-label="Today's run" className={cn('grid gap-1.5', options.length === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
        {options.map(({ id, label, Icon }) => {
          const active = id === value;
          return (
            <motion.button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(id)}
              whileTap={reduce ? undefined : { scale: 0.97 }}
              transition={spring}
              className={cn(
                'flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] border px-1.5 text-[12.5px] font-medium transition-colors',
                active ? 'border-accent/40 bg-accent-soft text-accent' : 'border-line bg-surface text-muted hover:bg-raised',
              )}
            >
              <Icon size={15} className="shrink-0" />
              {label}
            </motion.button>
          );
        })}
      </div>
      <p className="mt-2 text-[12px] text-faint">
        {weekend && value !== 'rest' ? 'Today only. Rest gives the run’s hour to stretching; the night walk stays.' : HINT[value]}
      </p>
    </div>
  );
}
