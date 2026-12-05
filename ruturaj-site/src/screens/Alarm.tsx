import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlarmClock, BellRing, Mic, Info, Sunrise, Timer } from 'lucide-react';
import { Card, Button, SectionTitle } from '@/components/ui/primitives';
import { listContainer } from '@/lib/motion';
import { useAppState } from '@/hooks/useAppState';
import { useAlarm } from '@/hooks/useAlarm';
import { formatClock } from '@/engine/clock';
import { formatHM } from '@/engine/schedule';
import { formatLong, formatShort, todayISO } from '@/engine/dates';
import { alarmTimesOn, nextAlarm, minutesUntil, wakeLine, bellLine } from '@/engine/alarm';
import { arm } from '@/lib/alarm-controller';
import { testRing, playChime, unlockChime } from '@/lib/alarm-device';
import { speak } from '@/lib/speech';
import { AlarmSettingsCard } from '@/components/alarm/AlarmSettingsCard';

const QUICK = [20, 30, 60] as const;

/**
 * The alarm: arm it whenever he likes (tonight, or a nap in 20 minutes), set
 * the times, the sums and the voice, test the ring, and see when he got up.
 */
export function Alarm() {
  const state = useAppState();
  const alarm = useAlarm();
  const [busy, setBusy] = useState(false);
  const next = nextAlarm(state.settings, state.wake);
  const today = todayISO();
  // The backup Clock alarm: the last weekday time, and the weekend one when weekends ring later.
  const lastOn = (date: string) => alarmTimesOn(state.settings, date).filter((t) => t < '12:00').pop();
  const weekdayLast = lastOn('2026-12-07') ?? state.settings.wakeTime;
  const weekendLast = lastOn('2026-12-06') ?? weekdayLast;
  const backup = weekendLast === weekdayLast ? formatClock(weekdayLast) : `${formatClock(weekdayLast)} on weekdays, ${formatClock(weekendLast)} at the weekend`;
  const history = Object.entries(state.wake)
    .flatMap(([date, list]) => list.map((w) => ({ date, ...w })))
    .sort((a, b) => (`${a.date}${a.at}` < `${b.date}${b.at}` ? 1 : -1))
    .slice(0, 7);

  const armNow = async (inMinutes?: number) => {
    setBusy(true);
    await arm(inMinutes);
    setBusy(false);
  };
  const testChime = () => {
    unlockChime();
    window.setTimeout(() => {
      playChime();
      const line = bellLine(state, today);
      if (line && state.settings.alarmVoice) window.setTimeout(() => speak(line, state.settings.alarmVoiceName), 1800);
    }, 150);
  };

  return (
    <motion.div variants={listContainer} initial="hidden" animate="show" className="space-y-6">
      <Card tone="accent">
        <p className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.12em] text-accent">
          <AlarmClock size={13} /> Alarm
        </p>
        {next ? (
          <p className="tnum mt-1.5 font-display text-[28px] font-extrabold leading-tight text-fg">
            {formatClock(next.time)} <span className="text-[15px] font-semibold text-muted">· {formatShort(next.date)}, in {formatHM(minutesUntil(next))}</span>
          </p>
        ) : (
          <p className="mt-1.5 text-[15px] text-fg">No daily alarm set. Add one below, or use a quick alarm.</p>
        )}
        <p className="mt-2 text-[13px] leading-relaxed text-fg">
          Volume buttons all the way up, phone on the charger, then arm it and leave this screen open. It rings until you solve the sums,
          even on Silent and in a Focus.
        </p>
        <Button variant="primary" size="lg" className="mt-3 w-full" onClick={() => void armNow()} disabled={!next || busy || alarm.phase !== 'off'}>
          <AlarmClock size={17} />
          {busy ? 'Arming' : 'Arm the alarm'}
        </Button>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {QUICK.map((m) => (
            <Button key={m} className="whitespace-nowrap px-2" onClick={() => void armNow(m)} disabled={busy || alarm.phase !== 'off'}>
              <Timer size={14} className="shrink-0" /> {m === 60 ? '1 h' : `${m} min`}
            </Button>
          ))}
        </div>
        <p className="mt-1.5 text-[12px] text-muted">Quick alarm: rings once, that many minutes from now, with the same sums.</p>
      </Card>

      <Card>
        <p className="flex items-center gap-1.5 text-[14px] font-semibold text-fg">
          <Info size={15} className="text-info" /> What it can and cannot do
        </p>
        <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-muted">
          <li>The ring plays at your media volume: the higher the volume buttons, the louder it is. Silent and Focus do not stop it.</li>
          <li>
            It rings for sure only while this screen stays open and lit: arming asks the phone to keep it on, and if the phone says no,
            set Auto-Lock to Never at night. iOS does not let a website wake a locked phone, so a locked or closed app may stay quiet.
          </li>
          <li>
            So set one iPhone Clock alarm at your last time ({backup}) as the guarantee. This one is the one that makes you solve
            the sums and tells you your day.
          </li>
          <li>The reminders that do reach a locked phone are the notifications: turn them on from My Day and they arrive like any app’s.</li>
        </ul>
      </Card>

      <AlarmSettingsCard />

      <section>
        <SectionTitle>Test it now</SectionTitle>
        <div className="grid gap-2 sm:grid-cols-3">
          <Button onClick={() => void testRing(6)}>
            <BellRing size={15} /> The ring, 6 seconds
          </Button>
          <Button onClick={() => speak(wakeLine(state, today, state.settings.alarmTimes[0] ?? '07:30'), state.settings.alarmVoiceName)}>
            <Mic size={15} /> The wake-up voice
          </Button>
          <Button onClick={testChime}>
            <Sunrise size={15} /> The 5:30 PM bell
          </Button>
        </div>
        <p className="mt-2 text-[12px] text-faint">Flip the Silent switch on first: the ring should still play, loud.</p>
      </section>

      <section>
        <SectionTitle>When you got up</SectionTitle>
        {history.length === 0 ? (
          <p className="text-[13px] text-muted">Nothing yet. Solve the sums once and it shows here.</p>
        ) : (
          <ul className="space-y-1.5">
            {history.map((w) => (
              <li key={`${w.date}-${w.at}`} className="tnum flex items-center justify-between rounded-[12px] border border-line bg-surface px-3 py-2 text-[13px]">
                <span className="text-fg">{formatLong(w.date)}</span>
                <span className="text-muted">
                  up at {formatClock(w.at)} · alarm {formatClock(w.alarm)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </motion.div>
  );
}
