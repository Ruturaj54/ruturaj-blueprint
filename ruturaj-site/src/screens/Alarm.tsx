import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlarmClock, BellRing, Mic, Info, Sunrise } from 'lucide-react';
import { Card, Button, SectionTitle } from '@/components/ui/primitives';
import { listContainer } from '@/lib/motion';
import { useAppState } from '@/hooks/useAppState';
import { useAlarm } from '@/hooks/useAlarm';
import { formatClock } from '@/engine/clock';
import { formatHM } from '@/engine/schedule';
import { formatLong, formatShort, todayISO } from '@/engine/dates';
import { nextAlarm, minutesUntil, wakeLine, bellLine } from '@/engine/alarm';
import { arm } from '@/lib/alarm-controller';
import { testRing, speak, playChime, unlockChime } from '@/lib/alarm-device';
import { AlarmSettingsCard } from '@/components/alarm/AlarmSettingsCard';

/**
 * The alarm: arm bedside mode before sleep, set the times and the sums, test
 * the ring and the voice tonight, and see the mornings he got up to it.
 */
export function Alarm() {
  const state = useAppState();
  const alarm = useAlarm();
  const [busy, setBusy] = useState(false);
  const next = nextAlarm(state.settings, state.wake);
  const today = todayISO();
  const history = Object.entries(state.wake).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 7);

  const armNow = async () => {
    setBusy(true);
    await arm();
    setBusy(false);
  };
  const testChime = () => {
    unlockChime();
    window.setTimeout(() => {
      playChime();
      const line = bellLine(state, today);
      if (line && state.settings.alarmVoice) window.setTimeout(() => speak(line), 1800);
    }, 150);
  };

  return (
    <motion.div variants={listContainer} initial="hidden" animate="show" className="space-y-6">
      <Card tone="accent">
        <p className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.12em] text-accent">
          <AlarmClock size={13} /> Wake-up alarm
        </p>
        {next ? (
          <p className="tnum mt-1.5 font-display text-[28px] font-extrabold leading-tight text-fg">
            {formatClock(next.time)} <span className="text-[15px] font-semibold text-muted">· {formatShort(next.date)}, in {formatHM(minutesUntil(next))}</span>
          </p>
        ) : (
          <p className="mt-1.5 text-[15px] text-warn">No alarm time set. Add one below.</p>
        )}
        <p className="mt-2 text-[13px] leading-relaxed text-fg">
          Before you sleep: phone on the charger, media volume up, then arm it and leave this screen open. It rings until you solve the
          sums, even on Silent and in a Focus.
        </p>
        <Button variant="primary" size="lg" className="mt-3 w-full" onClick={() => void armNow()} disabled={!next || busy || alarm.phase !== 'off'}>
          <AlarmClock size={17} />
          {busy ? 'Arming' : 'Arm for tonight'}
        </Button>
      </Card>

      <Card>
        <p className="flex items-center gap-1.5 text-[14px] font-semibold text-fg">
          <Info size={15} className="text-info" /> What a web app can and cannot do
        </p>
        <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-muted">
          <li>It rings only while this app is open and the screen is on. With the phone locked, nothing from a website can ring.</li>
          <li>Because the app is open, Silent and Focus do not stop the ring; it plays at your media volume, so keep that up.</li>
          <li>As a backup, keep one alarm in the iPhone Clock app at {formatClock(state.settings.alarmTimes[state.settings.alarmTimes.length - 1] ?? '07:45')}.</li>
        </ul>
      </Card>

      <AlarmSettingsCard />

      <section>
        <SectionTitle>Test it tonight</SectionTitle>
        <div className="grid gap-2 sm:grid-cols-3">
          <Button onClick={() => void testRing(6)}>
            <BellRing size={15} /> The ring, 6 seconds
          </Button>
          <Button onClick={() => speak(wakeLine(state, today, state.settings.alarmTimes[0] ?? '07:30'))}>
            <Mic size={15} /> The wake-up voice
          </Button>
          <Button onClick={testChime}>
            <Sunrise size={15} /> The 5:30 PM bell
          </Button>
        </div>
        <p className="mt-2 text-[12px] text-faint">Flip the Silent switch on first: the ring should still play.</p>
      </section>

      <section>
        <SectionTitle>Mornings you got up</SectionTitle>
        {history.length === 0 ? (
          <p className="text-[13px] text-muted">None yet. The first one is tomorrow.</p>
        ) : (
          <ul className="space-y-1.5">
            {history.map(([date, w]) => (
              <li key={date} className="tnum flex items-center justify-between rounded-[12px] border border-line bg-surface px-3 py-2 text-[13px]">
                <span className="text-fg">{formatLong(date)}</span>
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
