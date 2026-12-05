import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Plus, X, Mic } from 'lucide-react';
import { Card, Button, inputCls } from '@/components/ui/primitives';
import { Field, Segmented, Toggle } from '@/components/ui/controls';
import { useAppState, useUpdateState } from '@/hooks/useAppState';
import { formatClock } from '@/engine/clock';
import { weekendShift } from '@/engine/alarm';
import { MAX_ALARMS } from '@/lib/schema';
import { availableVoices, speak } from '@/lib/speech';
import { pickVoice } from '@/engine/voice';
import { spring } from '@/lib/motion';

type Count = '1' | '2' | '3' | '4' | '5';
const COUNTS: Array<{ id: Count; label: string }> = (['1', '2', '3', '4', '5'] as const).map((id) => ({ id, label: id }));

/**
 * His alarm times (any time of day, up to eight; 7:30 to 7:45 AM by default),
 * how many sums stop a ring, the voice, the spoken line and the 5:30 PM bell.
 */
export function AlarmSettingsCard() {
  const { settings } = useAppState();
  const update = useUpdateState();
  const reduce = useReducedMotion();
  const [adding, setAdding] = useState('07:50');
  const [error, setError] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => availableVoices());
  const times = settings.alarmTimes;
  const auto = pickVoice(voices);
  const shift = weekendShift(settings);
  const later = shift ? (shift % 60 ? `${Math.floor(shift / 60) ? `${Math.floor(shift / 60)} h ` : ''}${shift % 60} min` : `${shift / 60} h`) : '';

  // Some phones list their voices a moment after the page loads.
  useEffect(() => {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
    if (!synth) return;
    const load = () => setVoices(availableVoices());
    load();
    synth.addEventListener('voiceschanged', load);
    return () => synth.removeEventListener('voiceschanged', load);
  }, []);

  const add = () => {
    if (!/^\d{2}:\d{2}$/.test(adding)) return setError('Pick a time first.');
    if (times.includes(adding)) return setError(`${formatClock(adding)} is already set.`);
    if (times.length >= MAX_ALARMS) return setError(`Up to ${MAX_ALARMS} alarms; remove one first.`);
    setError(null);
    update((d) => {
      d.settings.alarmTimes = [...d.settings.alarmTimes, adding].sort();
    });
  };
  const remove = (t: string) =>
    update((d) => {
      d.settings.alarmTimes = d.settings.alarmTimes.filter((x) => x !== t);
    });

  return (
    <Card>
      <p className="text-[14px] font-semibold text-fg">Alarm times</p>
      <p className="mt-0.5 text-[12.5px] text-muted">Any time of day, every day. Each rings until you solve the sums; once you have, the others in the next hour stay quiet.</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {times.map((t) => (
          <motion.li key={t} layout={reduce ? false : 'position'} transition={spring} className="tnum inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent-soft py-1 pl-3 pr-1 text-[14px] font-semibold text-accent">
            {formatClock(t)}
            <button type="button" onClick={() => remove(t)} aria-label={`Remove the ${formatClock(t)} alarm`} className="inline-flex h-8 w-8 items-center justify-center rounded-full text-accent/80 hover:bg-accent/10">
              <X size={14} />
            </button>
          </motion.li>
        ))}
        {times.length === 0 && <li className="text-[13px] text-warn">No alarm set: nothing will ring.</li>}
      </ul>
      <div className="mt-3 flex gap-2">
        <input type="time" value={adding} onChange={(e) => setAdding(e.target.value)} aria-label="New alarm time" className={`${inputCls} max-w-[160px]`} />
        <Button onClick={add}>
          <Plus size={15} /> Add
        </Button>
      </div>
      {error && <p className="mt-1.5 text-[12px] text-danger">{error}</p>}
      {shift > 0 && times.some((t) => t < '12:00') && (
        <p className="mt-2 text-[12px] text-muted">
          Saturday and Sunday: the morning alarms ring {later} later, with your {formatClock(settings.weekendWakeTime)} weekend wake-up.
        </p>
      )}

      <div className="mt-4 border-t border-line pt-4">
        <Field label="Sums to stop the ring" hint="Two-digit plus and minus, or a times table. A wrong answer gets a new sum.">
          <Segmented
            value={String(settings.alarmPuzzles) as Count}
            options={COUNTS}
            layoutId="alarm-puzzles"
            onChange={(next) =>
              update((d) => {
                d.settings.alarmPuzzles = Number(next);
              })
            }
          />
        </Field>
      </div>
      <div className="mt-4 border-t border-line pt-4">
        <Field
          label="Voice"
          hint="Automatic picks the best woman's voice on this phone. For a more natural one, download an Enhanced or Premium voice in iPhone Settings, Accessibility, Spoken Content, Voices, English, then pick it here."
        >
          <div className="flex gap-2">
            <select
              className={inputCls}
              value={settings.alarmVoiceName}
              aria-label="Voice for spoken lines"
              onChange={(e) =>
                update((d) => {
                  d.settings.alarmVoiceName = e.target.value;
                })
              }
            >
              <option value="">Automatic{auto ? ` · ${auto.name}` : ''}</option>
              {voices.map((v) => (
                <option key={`${v.name}-${v.lang}`} value={v.name}>
                  {v.name} · {v.lang}
                </option>
              ))}
            </select>
            <Button onClick={() => speak("Good morning, Ruturaj. You're up. Water, shoes, out the door.", settings.alarmVoiceName)}>
              <Mic size={15} /> Hear
            </Button>
          </div>
        </Field>
      </div>
      <div className="mt-3 space-y-1 border-t border-line pt-3">
        <Toggle
          checked={settings.alarmVoice}
          onChange={(v) => update((d) => void (d.settings.alarmVoice = v))}
          label="Speak when I'm up"
          hint="After you tap I've woken up: your day in one breath, and one line to get you moving."
        />
        <Toggle
          checked={settings.studyBell}
          onChange={(v) => update((d) => void (d.settings.studyBell = v))}
          label="Bell when block 1 starts"
          hint="If the app is open at the start of block 1: four rising notes and the first task, spoken. Your phone's notification still comes either way."
        />
      </div>
    </Card>
  );
}
