import { Briefcase, ExternalLink, FlaskConical } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useAppState } from '@/hooks/useAppState';
import { Card, SectionTitle } from '@/components/ui/primitives';
import { WatchList } from '@/components/ui/WatchList';
import { spring } from '@/lib/motion';
import { todayISO, formatLong, formatShort, TARGET_DATE } from '@/engine/dates';
import { switchPlan, type SwitchPlan as Plan } from '@/engine/switch-plan';
import { WATCH } from '@/data/watch';
import { SwitchForecast } from './SwitchForecast';
import { SwitchPhaseCard, phaseStatus } from './SwitchPhaseCard';

function Countdown({ plan }: { plan: Plan }) {
  const d = plan.daysToMark;
  const big = d > 0 ? String(d) : d === 0 ? 'Today' : 'Two years';
  const small = d > 0 ? (d === 1 ? 'day' : 'days') : '';
  const line =
    d > 0
      ? `to two years in your current role · ${formatLong(plan.mark)}`
      : d === 0
        ? 'two years in your current role'
        : `in your current role since ${formatShort(plan.mark)}`;
  return (
    <Card tone="accent">
      <p className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.12em] text-accent">
        <Briefcase size={13} /> The switch
      </p>
      <p className="mt-2 flex items-baseline gap-2">
        <span className="tnum font-display text-[44px] font-bold leading-none text-fg">{big}</span>
        {small && <span className="text-[15px] font-medium text-muted">{small}</span>}
      </p>
      <p className="mt-1.5 text-[13.5px] leading-snug text-fg">{line}</p>
      <p className="tnum mt-1 text-[12.5px] text-muted">
        Switch target {formatShort(TARGET_DATE)}
        {plan.current ? ` · now: ${plan.current.title.toLowerCase()}, to ${formatShort(plan.current.to)}` : ''}
      </p>
    </Card>
  );
}

const LAB_STEPS = [
  'This switch first: a strong product or AI-focused role in 2027, won with DSA, system design and Course 1.',
  'After Course 1: Karpathy’s Zero to Hero, typing every line yourself.',
  'One public AI project a month that calls an LLM API, with a README, a short write-up and an honest note on where it fails.',
  'Fix real issues in open-source AI tools you already use; a merged pull request says more than a course certificate.',
  'Read the labs’ engineering and research posts, and apply when your work matches a posting.',
];

function LabTrack() {
  const reduce = useReducedMotion();
  return (
    <Card>
      <p className="flex items-center gap-1.5 text-[14px] font-medium text-fg">
        <FlaskConical size={15} className="text-accent" /> Aiming at an AI lab
      </p>
      <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
        A frontier lab is the step after this switch, not this one. Our own inference from public job posts: what gets an
        engineer there is strong engineering plus AI work shipped in public, not certificates. No timeline is promised here.
      </p>
      <ol className="mt-2.5 list-decimal space-y-1.5 ps-5 text-[13px] leading-snug text-fg">
        {LAB_STEPS.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <motion.a
        href="https://www.anthropic.com/careers"
        target="_blank"
        rel="noopener noreferrer"
        whileTap={reduce ? undefined : { scale: 0.97 }}
        transition={spring}
        className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-line px-3 text-[12.5px] font-medium text-fg hover:bg-raised"
      >
        Anthropic careers <ExternalLink size={13} className="text-faint" />
      </motion.a>
    </Card>
  );
}

/**
 * The switch around two years in his current role: the countdown, the
 * courses against the mark (with the one-tap balance), the four phases with
 * their steps, what to watch, and the longer aim of an AI lab.
 */
export function SwitchPlan() {
  const state = useAppState();
  const today = todayISO();
  const plan = switchPlan(state, today);

  return (
    <div className="space-y-6">
      <Countdown plan={plan} />
      <SwitchForecast today={today} />
      <section>
        <SectionTitle action={<span className="tnum text-[11px] text-faint">{plan.stepsDone} of {plan.stepsTotal} steps</span>}>
          Four phases
        </SectionTitle>
        <div className="space-y-2.5">
          {plan.phases.map((p, i) => (
            <SwitchPhaseCard key={p.id} phase={p} n={i + 1} status={phaseStatus(p, plan.current, plan.phases, today)} today={today} />
          ))}
        </div>
      </section>
      <section>
        <SectionTitle>What to watch</SectionTitle>
        <Card className="p-2">
          <p className="px-3 pb-2 pt-2 text-[12.5px] leading-snug text-muted">
            One main pick per subject, a backup when it did not land. The courses you are on stay first; the AI picks start
            after Course 1.
          </p>
          <WatchList picks={WATCH} />
        </Card>
      </section>
      <LabTrack />
    </div>
  );
}
