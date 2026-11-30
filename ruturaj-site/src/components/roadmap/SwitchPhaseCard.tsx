import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useAppState, useUpdateState } from '@/hooks/useAppState';
import { Card, Chip } from '@/components/ui/primitives';
import { TaskCheckbox } from '@/components/ui/controls';
import { spring } from '@/lib/motion';
import { cn } from '@/lib/cn';
import { formatShort } from '@/engine/dates';
import { setSwitchStep, type SwitchPhase } from '@/engine/switch-plan';

type Status = 'done' | 'now' | 'next' | 'later';

const STATUS: Record<Status, { label: string; tone: 'success' | 'accent' | 'info' | 'default' }> = {
  done: { label: 'Behind you', tone: 'success' },
  now: { label: 'Now', tone: 'accent' },
  next: { label: 'Next', tone: 'info' },
  later: { label: 'Later', tone: 'default' },
};

/** One phase of the switch: its dates, its aim and the steps to tick once each. */
export function SwitchPhaseCard({ phase, status, n, today }: { phase: SwitchPhase; status: Status; n: number; today: string }) {
  const state = useAppState();
  const update = useUpdateState();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(status === 'now' || status === 'next');
  const done = phase.steps.filter((s) => state.switchSteps[s.id]).length;
  const s = STATUS[status];

  return (
    <Card className={cn('p-0', status === 'now' && 'border-accent/40')} animate={false}>
      <motion.button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        whileTap={reduce ? undefined : { scale: 0.99 }}
        transition={spring}
        className="flex w-full items-start gap-3 p-4 text-start"
      >
        <span
          className={cn(
            'tnum grid size-7 shrink-0 place-items-center rounded-full font-mono text-[12px] font-bold',
            status === 'now' ? 'bg-accent text-on-accent' : status === 'done' ? 'bg-success-soft text-success' : 'bg-raised text-muted',
          )}
        >
          {n}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] font-semibold leading-snug text-fg">{phase.title}</span>
            <Chip tone={s.tone}>{s.label}</Chip>
          </span>
          <span className="tnum mt-0.5 block text-[12px] text-muted">
            {formatShort(phase.from)} – {formatShort(phase.to)} · {done} of {phase.steps.length} steps
          </span>
          <span className="mt-1.5 block text-[13px] leading-snug text-fg">{phase.aim}</span>
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : spring} className="mt-1 shrink-0 text-faint">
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
            <div className="border-t border-line p-1">
              {phase.steps.map((step) => (
                <TaskCheckbox
                  key={step.id}
                  checked={Boolean(state.switchSteps[step.id])}
                  onChange={(v) => update((d) => setSwitchStep(d, step.id, v, today))}
                  label={step.text}
                  sublabel={state.switchSteps[step.id] ? `Done ${formatShort(state.switchSteps[step.id] ?? today)}` : undefined}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}

export function phaseStatus(phase: SwitchPhase, current: SwitchPhase | null, phases: SwitchPhase[], today: string): Status {
  if (today > phase.to) return 'done';
  if (current?.id === phase.id) return 'now';
  const i = phases.findIndex((p) => p.id === phase.id);
  const c = current ? phases.findIndex((p) => p.id === current.id) : -1;
  return i === c + 1 ? 'next' : 'later';
}
