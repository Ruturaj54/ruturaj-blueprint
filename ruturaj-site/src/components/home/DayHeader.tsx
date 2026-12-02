import { ArrowRight, Quote, Flame, Target, Code2, Timer } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { Card } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { useAppState } from '@/hooks/useAppState';
import { useClock } from '@/hooks/useClock';
import { formatLong, formatShort, TARGET_DATE } from '@/engine/dates';
import { formatHM } from '@/engine/schedule';
import { dayScore, executionStreak } from '@/engine/scoring';
import { course1Goal, courseProgress } from '@/engine/courses';
import { quoteForDay } from '@/data/quotes';
import { spring, popSpring } from '@/lib/motion';
import { revealTimetable } from '@/components/today/timetableReveal';
import type { ProgramInfo } from '@/engine/program';
import type { TodayWork } from '@/engine/today-items';

function greeting(clock: string): string {
  const hour = Number(clock.slice(0, 2));
  if (hour >= 4 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function objective(work: TodayWork): string {
  if (work.amazon) {
    const n = work.amazon.planned.length;
    if (work.amazon.mode === 'interview-day') return 'Interview day. No set planned: review your stories, sleep, arrive early.';
    if (work.amazon.mode === 'done') return 'Curriculum complete. Revisions only, until you mark surprise prep done.';
    const lecture = work.lecture[0];
    const tail = lecture ? `, then the lecture: ${lecture.milestone.title}` : '';
    return n === 0 ? `${work.focus} — nothing left to place today.` : `${work.focus} — ${n} items, about ${formatHM(work.amazon.totalMinutes)}${tail}`;
  }
  const plan = work.general;
  const ai = plan?.missions.find((m) => m.kind === 'foundation' && m.stream === 'ai');
  const lead = ai ?? plan?.missions[0];
  const head = !lead ? 'Roadmap' : lead.kind === 'foundation' ? lead.milestone.title : lead.scored.task.title;
  const revise = plan?.recall ? 'Revise, then ' : '';
  return `${revise}${head} — ${formatHM(work.minutes)} planned`;
}

function phaseLine(info: ProgramInfo): string {
  const target = `${formatShort(TARGET_DATE)} ${TARGET_DATE.slice(0, 4)}`;
  if (!info.started) return 'Preview · not started';
  if (info.upcoming) return `Day 1 is ${formatLong(info.startedOn)} · this is its preview`;
  if (info.phase === 'general') return `Day ${info.day} of ${info.general.totalDays} · ${info.daysToTarget} days to ${target}`;
  const { day, windowDays, daysLeft, overrun } = info.amazon;
  if (overrun) return `Surprise prep · Day ${day} · window over`;
  return `Surprise prep · Day ${day} of ${windowDays} · ${daysLeft <= 1 ? 'last day' : `${daysLeft} days left`}`;
}

/** A small stat on the hero: an icon, a value, a label. */
function HeroStat({ icon, value, label }: { icon: React.ReactNode; value: React.ReactNode; label: string }) {
  return (
    <div className="min-w-0 rounded-[14px] bg-white/10 px-3 py-2.5 ring-1 ring-white/15">
      <p className="tnum flex items-center gap-1.5 font-display text-[18px] font-extrabold leading-none text-white">
        {icon}
        {value}
      </p>
      <p className="mt-1.5 truncate text-[10.5px] uppercase tracking-[0.1em] text-white/70">{label}</p>
    </div>
  );
}

/**
 * The top of My Day: the day number as the largest type on the screen, how
 * much of today's plan is done, the streak, the Course 1 goal and the DSA
 * track, then the one primary action. Every number is read from state.
 */
export function DayHeader({
  info,
  work,
  today,
  navigate,
}: {
  info: ProgramInfo;
  work: TodayWork;
  today: string;
  navigate: (id: string) => void;
}) {
  const state = useAppState();
  const clock = useClock();
  const reduce = useReducedMotion();
  const amazon = !info.started || info.phase === 'amazon';
  const quote = quoteForDay(info.day);
  const name = state.settings.name.trim() || 'Ruturaj';
  const score = dayScore(state, today) ?? 0;
  const streak = executionStreak(state);
  const goal = course1Goal(state);
  const alpha = courseProgress(state).find((c) => c.tier === 0);
  const goalValue = goal.done ? 'Done' : `${goal.ticked}/${goal.total}`;
  const goalLabel = goal.done
    ? 'Course 1 complete'
    : goal.behind > 0
      ? `${goal.behind} module${goal.behind === 1 ? '' : 's'} behind the 30-day pace for Apna AI/ML · goal ${formatShort(goal.goalDate)}`
      : `On the 30-day pace for Apna AI/ML · goal ${formatShort(goal.goalDate)}`;

  return (
    <Card className="overflow-hidden border-0 p-0">
      <div className="hero-gradient relative p-5 text-white sm:p-6">
        <p className="text-[13px] text-white/80">
          {greeting(clock)}, {name}. <span className="text-white/60">{formatLong(today)}</span>
        </p>

        <div className="mt-3 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.2em] text-white/70">Day</p>
            <motion.p
              initial={reduce ? false : { opacity: 0, scale: 0.6, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ ...popSpring, delay: 0.05 }}
              className="tnum origin-bottom-left font-display text-[64px] font-extrabold leading-[0.9] tracking-tight"
            >
              <AnimatedNumber value={info.started ? info.day : 1} duration={0.9} />
            </motion.p>
            <p className="tnum mt-2 text-[12.5px] text-white/80">{phaseLine(info)}</p>
          </div>
          <ProgressRing value={score} size={96} stroke={8} tone="#FBBF24" track="rgb(255 255 255 / 0.18)">
            <div className="text-center">
              <p className="tnum font-display text-[22px] font-extrabold leading-none">{score}%</p>
              <p className="mt-1 text-[9.5px] uppercase tracking-[0.12em] text-white/70">today</p>
            </div>
          </ProgressRing>
        </div>

        <p className="mt-4 text-[15px] font-medium leading-snug">{objective(work)}</p>

        {!amazon && (
          <>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <HeroStat icon={<Flame size={15} className="text-[#FBBF24]" />} value={streak} label="Streak" />
              <HeroStat icon={<Target size={15} className="text-[#A5B8FF]" />} value={goalValue} label="AI/ML" />
              <HeroStat icon={<Code2 size={15} className="text-[#7FE3D2]" />} value={alpha ? `${alpha.done}/${alpha.total}` : '—'} label="Java DSA" />
            </div>
            <p className="tnum mt-2 text-[12px] text-white/75">{goalLabel}</p>
          </>
        )}

        {info.started && (
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
            <motion.button
              type="button"
              whileTap={reduce ? undefined : { scale: 0.97 }}
              transition={spring}
              onClick={() => navigate('focus')}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-white px-5 text-[15px] font-semibold text-[#1E2969] shadow-card sm:w-auto"
            >
              <Timer size={18} />
              Start focus
              <motion.span
                className="inline-flex"
                animate={reduce ? undefined : { x: [0, 4, 0] }}
                transition={{ duration: 1.1, repeat: Infinity, repeatDelay: 2.6, ease: 'easeInOut' }}
              >
                <ArrowRight size={17} />
              </motion.span>
            </motion.button>
            <motion.button
              type="button"
              whileTap={reduce ? undefined : { scale: 0.97 }}
              transition={spring}
              onClick={() => (amazon ? navigate('prep') : revealTimetable())}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[14px] px-4 text-[14px] font-medium text-white/85 ring-1 ring-white/25 hover:bg-white/10"
            >
              {amazon ? 'Open Surprise Prep' : 'See today’s timetable'}
            </motion.button>
          </div>
        )}
      </div>

      <p className="flex items-start gap-2 bg-surface px-5 py-3 text-[12.5px] leading-relaxed text-muted">
        <Quote size={13} className="mt-[3px] shrink-0 text-faint" />
        <span>
          {quote.line}
          {quote.by && (
            <span className="text-faint">
              {' '}— {quote.by}
              {quote.source ? `, ${quote.source}` : ''}
            </span>
          )}
        </span>
      </p>
    </Card>
  );
}
