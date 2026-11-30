import { motion, useReducedMotion } from 'framer-motion';
import { Flame, TrendingUp, AlertTriangle, Siren, Sparkles, type LucideIcon } from 'lucide-react';
import { useAppState } from '@/hooks/useAppState';
import { Card } from '@/components/ui/primitives';
import { softSpring } from '@/lib/motion';
import { istMinutes } from '@/engine/dates';
import { realityCheck, type Tone } from '@/engine/accountability';

const STYLE: Record<Tone, { label: string; Icon: LucideIcon; card: 'success' | 'accent' | 'warn' | 'danger'; text: string }> = {
  strong: { label: 'You are doing it', Icon: Flame, card: 'success', text: 'text-success' },
  steady: { label: 'Not enough yet', Icon: TrendingUp, card: 'accent', text: 'text-accent' },
  slipping: { label: 'Reality check', Icon: AlertTriangle, card: 'warn', text: 'text-warn' },
  off: { label: 'Reality check', Icon: Siren, card: 'danger', text: 'text-danger' },
  fresh: { label: 'Day one energy', Icon: Sparkles, card: 'accent', text: 'text-accent' },
};

/**
 * The honest line at the top of My Day: praise when the last days were done,
 * a hard truth when they were not, and today's count. It reads the same day
 * log the score does, so it cannot be argued with.
 */
export function RealityCard({ date }: { date: string }) {
  const state = useAppState();
  const reduce = useReducedMotion();
  const m = istMinutes();
  const rc = realityCheck(state, date, m < 240 ? m + 1440 : m);
  const s = STYLE[rc.tone];

  return (
    <Card tone={s.card}>
      <p className={`flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.12em] ${s.text}`}>
        <s.Icon size={14} /> {s.label}
      </p>
      <motion.p
        key={rc.line}
        initial={reduce ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={softSpring}
        className="mt-2 font-display text-[17px] font-bold leading-snug text-fg"
      >
        {rc.line}
      </motion.p>
      <p className="tnum mt-2 text-[12.5px] leading-snug text-muted">
        {rc.headline}
        {rc.today.planned > 0 && ` · today ${rc.today.hits} of ${rc.today.planned}`}
        {rc.today.missed > 0 && `, ${rc.today.missed} marked not done`}
      </p>
    </Card>
  );
}
