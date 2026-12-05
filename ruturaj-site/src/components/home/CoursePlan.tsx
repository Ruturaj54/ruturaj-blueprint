import { motion, useReducedMotion } from 'framer-motion';
import { Lock, Unlock, ArrowRight, BrainCircuit, Code2, Target } from 'lucide-react';
import { Card, SectionTitle, ProgressBar, Chip } from '@/components/ui/primitives';
import { useAppState } from '@/hooks/useAppState';
import { spring } from '@/lib/motion';
import { cn } from '@/lib/cn';
import { courseProgress, course1Goal, gateDeadlineDay, type CourseStatus, type CourseProgress } from '@/engine/courses';
import { gateStatus } from '@/engine/foundation';
import { dateForDay, formatShort } from '@/engine/dates';
import { formatHM } from '@/engine/schedule';

const STATUS: Record<CourseStatus, { label: string; tone: 'success' | 'accent' | 'info' | 'default' | 'dsa' }> = {
  done: { label: 'Done', tone: 'success' },
  active: { label: 'Now', tone: 'accent' },
  next: { label: 'Next', tone: 'info' },
  queued: { label: 'After that', tone: 'default' },
};

function CourseRow({ c, active }: { c: CourseProgress; active: boolean }) {
  const s = STATUS[c.status];
  const dsa = c.stream === 'dsa';
  return (
    <div className={cn(c.status === 'queued' && 'opacity-70')}>
      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 text-[14px] font-semibold leading-snug">{c.label}</p>
        <Chip tone={dsa && c.status === 'active' ? 'dsa' : s.tone}>{s.label}</Chip>
      </div>
      <ProgressBar value={c.pct} tone={c.status === 'done' ? 'success' : dsa ? 'dsa' : c.status === 'active' ? 'accent' : 'info'} className="mt-2" />
      <p className="tnum mt-1.5 text-[12px] text-muted">
        {c.done} of {c.total} · {formatHM(c.minutesLeft)} left
        {active && c.status !== 'done' && c.etaDay !== null && (
          <span className="text-faint">
            {' '}
            · forecast {formatShort(c.etaDate ?? dateForDay(c.etaDay))}
            {c.etaDate ? `, Day ${c.etaDay}` : ', after the 28 Feb target'}
          </span>
        )}
      </p>
    </div>
  );
}

/**
 * Both tracks in order — the AI track (Apna Prime, then 5ME, then practice)
 * and the DSA track (Apna Alpha) — with each course's forecast at the
 * planner's own pace, and Course 1 measured against his 30-day goal.
 */
export function CoursePlan({ onOpen }: { onOpen: () => void }) {
  const state = useAppState();
  const reduce = useReducedMotion();
  const courses = courseProgress(state);
  const goal = course1Goal(state);
  const gate = gateStatus(state);
  const active = state.program.phase === 'general' && Boolean(state.program.generalStartedOn);
  // A tier with nothing mandatory left in it (the practice tier since 5 Dec 2026) waits off the plan.
  const aiTrack = courses.filter((c) => c.stream === 'ai' && c.total > 0);
  const dsaTrack = courses.filter((c) => c.stream === 'dsa');
  const finish = Math.max(0, ...courses.map((c) => c.etaDay ?? 0)) || null;
  const margin = finish === null ? null : gateDeadlineDay() - finish;
  const late = goal.etaDay !== null ? goal.etaDay - goal.goalDay : 0;

  return (
    <section>
      <SectionTitle action={<span className="tnum font-display text-[15px] font-bold text-accent">{gate.pct}%</span>}>
        The plan, in order
      </SectionTitle>
      {active && !goal.done && (
        <Card tone="accent" className="mb-3">
          <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.1em] text-accent">
            <Target size={13} />
            Goal · Apna AI/ML in 30 days
          </p>
          <p className="tnum mt-1 text-[13.5px] leading-snug text-fg">
            {goal.ticked} of {goal.total} modules · {goal.daysLeft} days to {formatShort(goal.goalDate)}.{' '}
            {goal.behind > 0
              ? `${goal.behind} behind the straight-line pace; clear them first.`
              : goal.behind < 0
                ? `${-goal.behind} ahead of pace. Keep it.`
                : 'Exactly on pace.'}
          </p>
          {goal.etaDay !== null && (
            <p className="tnum mt-1 text-[12.5px] text-muted">
              Forecast at the planned pace: Day {goal.etaDay}
              {late > 0 ? `, ${late} day${late === 1 ? '' : 's'} after the goal.` : ', inside the goal.'}
            </p>
          )}
          <p className="mt-3 border-t border-accent/20 pt-3 text-[12.5px] leading-snug text-muted">
            Apna has 5:30 to 7:30 PM and 7:45 to 8:30 PM every weekday, about 2 h 45, and three to four hours on
            weekend days. The day Apna is done, the 7:45 PM slot goes to system design. Java DSA runs every weeknight
            at 9:00 PM, then the DSA sheet. Lights out at midnight.
          </p>
        </Card>
      )}
      <Card className="p-0">
        <motion.button type="button" onClick={onOpen} whileTap={reduce ? undefined : { scale: 0.99 }} transition={spring} className="block w-full p-4 text-left">
          <p className="mb-2 inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.12em] text-accent">
            <BrainCircuit size={13} /> AI track · first every day
          </p>
          <div className="space-y-4">
            {aiTrack.map((c) => (
              <CourseRow key={c.tier} c={c} active={active} />
            ))}
          </div>

          <p className="mb-2 mt-5 inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.12em] text-dsa">
            <Code2 size={13} /> DSA track · alongside
          </p>
          <div className="space-y-4">
            {dsaTrack.map((c) => (
              <CourseRow key={c.tier} c={c} active={active} />
            ))}
          </div>

          <div className="mt-4 flex items-start gap-2 border-t border-line pt-3">
            {gate.unlocked ? <Unlock size={15} className="mt-0.5 shrink-0 text-success" /> : <Lock size={15} className="mt-0.5 shrink-0 text-accent" />}
            <p className="min-w-0 flex-1 text-[13px] text-muted">
              {!active
                ? state.program.phase === 'amazon'
                  ? 'Apna College moves one module a night during surprise prep; both tracks run daily once prep is paused or complete.'
                  : 'Both tracks run from Day 1: Apna AI/ML from 5:30 PM, Java DSA after dinner.'
                : gate.unlocked
                  ? gate.overridden
                    ? 'Advanced Mode unlocked by override, not by completion.'
                    : 'Foundation Gate cleared on merit. Advanced Mode is open.'
                  : margin === null
                    ? 'Every mandatory module is done — clear the gate on the roadmap.'
                    : margin >= 0
                      ? `Both tracks close by Day ${finish}, ${margin} day${margin === 1 ? '' : 's'} inside the ${formatShort(dateForDay(gateDeadlineDay()))} gate deadline.`
                      : `Both tracks close Day ${finish}, ${-margin} day${margin === -1 ? '' : 's'} after the ${formatShort(dateForDay(gateDeadlineDay()))} gate deadline. The optional night block is where that time comes from.`}
            </p>
            <ArrowRight size={14} className="mt-1 shrink-0 text-faint" />
          </div>
        </motion.button>
      </Card>
    </section>
  );
}
