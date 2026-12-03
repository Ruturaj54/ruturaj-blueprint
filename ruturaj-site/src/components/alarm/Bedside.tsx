import { motion, useReducedMotion } from 'framer-motion';
import { MoonStar, BatteryCharging, Volume2, TriangleAlert } from 'lucide-react';
import { useAppState } from '@/hooks/useAppState';
import { useClock } from '@/hooks/useClock';
import { formatClock } from '@/engine/clock';
import { formatHM } from '@/engine/schedule';
import { formatShort } from '@/engine/dates';
import { nextAlarm, minutesUntil } from '@/engine/alarm';
import { disarm, type AlarmStatus } from '@/lib/alarm-controller';
import { spring } from '@/lib/motion';

/**
 * The armed screen on the bedside table: a dim clock on black that moves a
 * little every minute so no pixel burns, when the alarm rings, and what to
 * fix if the phone refused sound or a lit screen.
 */
export function Bedside({ status }: { status: AlarmStatus }) {
  const state = useAppState();
  const reduce = useReducedMotion();
  const clock = useClock(15_000);
  const next = nextAlarm(state.settings, state.wake, new Date(), status.extra);
  const minute = Number(clock.slice(3, 5)) || 0;
  const drift = reduce ? { x: 0, y: 0 } : { x: ((minute * 7) % 21) - 10, y: ((minute * 11) % 31) - 15 };

  return (
    <div className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-black px-4 text-center">
      <motion.div animate={drift} transition={{ duration: 2, ease: 'easeInOut' }} className="select-none">
        <p className="flex items-center justify-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.18em] text-white/35">
          <MoonStar size={13} /> Alarm armed
        </p>
        <p className="tnum mt-3 font-display text-[64px] font-extrabold leading-none text-white/40">{formatClock(clock)}</p>
        {next && (
          <p className="tnum mt-3 text-[15px] text-white/45">
            Rings {formatShort(next.date)} at {formatClock(next.time)} · in {formatHM(minutesUntil(next))}
          </p>
        )}
      </motion.div>

      <div className="mt-8 max-w-[340px] space-y-2 text-left text-[12.5px] leading-relaxed text-white/40">
        <p className="flex items-start gap-2">
          <BatteryCharging size={14} className="mt-0.5 shrink-0" /> Leave it on the charger, this screen open.
        </p>
        <p className="flex items-start gap-2">
          <Volume2 size={14} className="mt-0.5 shrink-0" /> Volume buttons all the way up now: it rings at that volume, even on Silent and in a Focus.
        </p>
        {!status.soundOk && (
          <p className="flex items-start gap-2 text-[#FBBF24]">
            <TriangleAlert size={14} className="mt-0.5 shrink-0" /> The phone did not start the sound. Disarm and arm again with
            one tap.
          </p>
        )}
        {!status.screenOk && (
          <p className="flex items-start gap-2 text-[#FBBF24]">
            <TriangleAlert size={14} className="mt-0.5 shrink-0" /> This phone may lock the screen. Tonight set Settings, Display
            &amp; Brightness, Auto-Lock to Never.
          </p>
        )}
      </div>

      <motion.button
        type="button"
        onClick={disarm}
        whileTap={reduce ? undefined : { scale: 0.95 }}
        transition={spring}
        className="mt-10 min-h-[44px] rounded-full px-5 text-[13px] font-semibold text-white/45 ring-1 ring-white/20"
      >
        Disarm
      </motion.button>
    </div>
  );
}
