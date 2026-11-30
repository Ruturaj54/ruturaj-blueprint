import { motion, useReducedMotion } from 'framer-motion';
import { Sunrise, Sunset, BedDouble, type LucideIcon } from 'lucide-react';
import type { ExerciseSlot } from '@/engine/schedule';
import { cn } from '@/lib/cn';
import { spring } from '@/lib/motion';

const OPTIONS: ReadonlyArray<{ id: ExerciseSlot; label: string; Icon: LucideIcon }> = [
  { id: 'morning', label: 'Morning', Icon: Sunrise },
  { id: 'evening', label: 'This evening', Icon: Sunset },
  { id: 'rest', label: 'Rest', Icon: BedDouble },
];

/**
 * Today's run: in the morning as usual, moved to this evening (a missed
 * morning on a weekday: 17:15 after the office, block 1 waits), or a planned
 * rest. Weekends stay morning or rest. The night walk stays either way.
 */
export function SlotToggle({ value, weekend, onChange }: { value: ExerciseSlot; weekend: boolean; onChange: (next: ExerciseSlot) => void }) {
  const reduce = useReducedMotion();
  const options = weekend ? OPTIONS.filter((o) => o.id !== 'evening') : OPTIONS;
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
        {value === 'evening'
          ? 'Today only: the run is at 17:15 after the office and block 1 starts at 18:00. Tomorrow it is back in the morning.'
          : 'Today only. Missed the morning on a weekday? Move it to this evening. The night walk stays either way.'}
      </p>
    </div>
  );
}
