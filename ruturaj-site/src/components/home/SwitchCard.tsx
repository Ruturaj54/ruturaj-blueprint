import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Briefcase } from 'lucide-react';
import { useAppState } from '@/hooks/useAppState';
import { Card } from '@/components/ui/primitives';
import { spring } from '@/lib/motion';
import { cn } from '@/lib/cn';
import { formatShort } from '@/engine/dates';
import { switchPlan } from '@/engine/switch-plan';
import { openApnaModules } from '@/engine/lecture';

/**
 * The switch in one glance on My Day: days to two years in his current role,
 * the phase he is in and what it asks. The full plan, with the course
 * forecasts, is on the Roadmap's Switch tab.
 */
export function SwitchCard({ date, onOpen }: { date: string; onOpen: () => void }) {
  const state = useAppState();
  const reduce = useReducedMotion();
  const plan = switchPlan(state, date);
  const current = plan.current;
  if (!current) return null;
  const at = plan.phases.findIndex((p) => p.id === current.id);
  const d = plan.daysToMark;
  const sprintNote = state.settings.aiSprint && openApnaModules(state).some((m) => m.milestone.mandatory);

  return (
    <Card className="p-0">
      <motion.button
        type="button"
        onClick={onOpen}
        whileTap={reduce ? undefined : { scale: 0.99 }}
        transition={spring}
        className="block w-full p-4 text-start"
      >
        <span className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.12em] text-accent">
          <Briefcase size={13} /> The switch
          <ArrowRight size={14} className="ms-auto text-faint" />
        </span>
        <span className="mt-2 flex items-baseline gap-2">
          <span className="tnum font-display text-[28px] font-bold leading-none text-fg">{d > 0 ? d : d === 0 ? 'Today' : 'Done'}</span>
          <span className="text-[13px] text-muted">
            {d > 0 ? `day${d === 1 ? '' : 's'} to two years in your current role, ${formatShort(plan.mark)}` : 'two years in your current role'}
          </span>
        </span>
        <span className="mt-3 flex gap-1" aria-hidden>
          {plan.phases.map((p, i) => (
            <motion.span
              key={p.id}
              initial={reduce ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ ...spring, delay: reduce ? 0 : i * 0.05 }}
              className={cn('h-1.5 flex-1 origin-left rounded-full', i < at ? 'bg-success' : i === at ? 'bg-accent' : 'bg-line')}
            />
          ))}
        </span>
        <span className="mt-2 block text-[13px] font-medium text-fg">
          {current.title} · to {formatShort(current.to)}
        </span>
        <span className="mt-0.5 block text-[12.5px] leading-snug text-muted">{current.aim}</span>
        {sprintNote && (
          <span className="mt-2 block text-[12.5px] leading-snug text-warn">
            The AI sprint is holding Java DSA back. Open the plan to compare the two settings.
          </span>
        )}
      </motion.button>
    </Card>
  );
}
