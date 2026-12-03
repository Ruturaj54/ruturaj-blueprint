import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { AlarmClock, Sunrise } from 'lucide-react';
import { useAppState, useUpdateState } from '@/hooks/useAppState';
import { useAlarm } from '@/hooks/useAlarm';
import { useClock } from '@/hooks/useClock';
import { formatClock } from '@/engine/clock';
import { istClock, istDateISO, todayISO } from '@/engine/dates';
import { logWake, wakeLine, type AlarmAt } from '@/engine/alarm';
import { solved, finish, ringNow } from '@/lib/alarm-controller';
import { speak } from '@/lib/speech';
import { spring } from '@/lib/motion';
import { Bedside } from './Bedside';
import { PuzzlePad } from './PuzzlePad';

/** Solved but no "I've woken up" tap in this long: it rings again, with new sums. */
const CONFIRM_SECONDS = 120;

/**
 * The alarm over whatever screen is open: the bedside clock while armed, the
 * ring and the sums while ringing, then "I've woken up" and the spoken line.
 */
export function AlarmOverlay({ navigate }: { navigate: (id: string) => void }) {
  const status = useAlarm();
  if (status.phase === 'off') return null;
  if (status.phase === 'armed') return <Bedside status={status} />;
  return <Morning status={status} navigate={navigate} />;
}

function Morning({ status, navigate }: { status: ReturnType<typeof useAlarm>; navigate: (id: string) => void }) {
  const state = useAppState();
  const update = useUpdateState();
  const reduce = useReducedMotion();
  const clock = useClock(5_000);
  const need = state.settings.alarmPuzzles;
  const [line, setLine] = useState<string | null>(null);
  const [left, setLeft] = useState(CONFIRM_SECONDS);
  const ringing: AlarmAt = status.ringing ?? { date: istDateISO(), time: clock };

  // Solved but not confirmed: count down, then ring again.
  useEffect(() => {
    if (status.phase !== 'solved' || line) return;
    setLeft(CONFIRM_SECONDS);
    const t = window.setInterval(() => setLeft((s) => s - 1), 1000);
    return () => window.clearInterval(t);
  }, [status.phase, line]);
  useEffect(() => {
    if (status.phase === 'solved' && !line && left <= 0) ringNow(ringing);
  }, [left, line, status.phase, ringing]);

  const woke = () => {
    const at = istClock();
    update((d) => logWake(d, ringing, at, need));
    const text = wakeLine(state, todayISO(), at);
    setLine(text);
    if (state.settings.alarmVoice) speak(text, state.settings.alarmVoiceName);
  };

  const done = () => {
    finish();
    navigate('home');
  };

  return (
    <div className="fixed inset-0 z-[90] overflow-y-auto bg-gradient-to-b from-[#1E2969] to-[#0B1020] px-4 pb-10 pt-[max(2rem,env(safe-area-inset-top))] text-white">
      <div className="mx-auto max-w-[420px] text-center">
        {status.phase === 'ringing' ? (
          <>
            <motion.p
              animate={reduce ? undefined : { scale: [1, 1.06, 1] }}
              transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
              className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.18em] text-[#FBBF24]"
            >
              <AlarmClock size={14} /> Alarm · {formatClock(ringing.time)}
            </motion.p>
            <p className="tnum mt-2 font-display text-[52px] font-extrabold leading-none">{formatClock(clock)}</p>
            <p className="mt-2 text-[15px] text-white/80">
              Good morning. Solve {need === 1 ? 'one sum' : `${need} sums`} and it stops.
            </p>
            <div className="mt-6">
              <PuzzlePad key={`${ringing.date}-${ringing.time}`} need={need} onSolved={solved} />
            </div>
          </>
        ) : !line ? (
          <div className="pt-10">
            <DrawnCheck reduce={Boolean(reduce)} />
            <p className="mt-5 font-display text-[26px] font-extrabold">Ring stopped.</p>
            <p className="mt-1.5 text-[15px] text-white/80">Now sit up, feet on the floor, and tap this.</p>
            <motion.button
              type="button"
              onClick={woke}
              whileTap={reduce ? undefined : { scale: 0.96 }}
              transition={spring}
              className="mt-7 inline-flex min-h-[60px] w-full items-center justify-center gap-2 rounded-[18px] bg-[#7FE3D2] text-[18px] font-bold text-[#0B1F1C]"
            >
              <Sunrise size={20} /> I&rsquo;ve woken up
            </motion.button>
            <p className="tnum mt-3 text-[13px] text-white/60">
              It rings again in {Math.floor(Math.max(0, left) / 60)}:{String(Math.max(0, left) % 60).padStart(2, '0')} if you do not.
            </p>
          </div>
        ) : (
          <motion.div initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={spring} className="pt-10">
            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-[#7FE3D2]">You did it</p>
            <p className="mt-3 text-[19px] font-semibold leading-snug">{line}</p>
            <motion.button
              type="button"
              onClick={done}
              whileTap={reduce ? undefined : { scale: 0.96 }}
              transition={spring}
              className="mt-8 inline-flex min-h-[56px] w-full items-center justify-center rounded-[18px] bg-white text-[16px] font-bold text-[#1E2969]"
            >
              Start my morning
            </motion.button>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function DrawnCheck({ reduce }: { reduce: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className="mx-auto h-20 w-20" aria-hidden="true">
      <motion.circle cx="32" cy="32" r="28" fill="none" stroke="#7FE3D2" strokeWidth="3" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5 }} />
      <motion.path
        d="M20 33 l8 8 l16 -18"
        fill="none"
        stroke="#7FE3D2"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: reduce ? 1 : 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.4, delay: reduce ? 0 : 0.35 }}
      />
    </svg>
  );
}
