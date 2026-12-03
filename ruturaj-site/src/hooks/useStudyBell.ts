import { useEffect, useRef } from 'react';
import { useAppState } from './useAppState';
import { useClock } from './useClock';
import { todayISO } from '@/engine/dates';
import { slotsFor } from '@/engine/day-plan';
import { programInfo } from '@/engine/program';
import { bellLine } from '@/engine/alarm';
import { playChime, unlockChime } from '@/lib/alarm-device';
import { speak } from '@/lib/speech';

/**
 * The 5:30 PM bell: when block 1 starts and the app is open and visible, four
 * rising notes and the first task, spoken. A page may only make sound after a
 * tap, so the first tap after opening the app unlocks it; the push
 * notification covers the times the app is closed.
 */
export function useStudyBell(): void {
  const state = useAppState();
  const clock = useClock(15_000);
  const rang = useRef<string | null>(null);

  useEffect(() => {
    document.addEventListener('pointerdown', unlockChime, { once: true });
    return () => document.removeEventListener('pointerdown', unlockChime);
  }, []);

  useEffect(() => {
    if (!state.settings.studyBell || document.visibilityState !== 'visible') return;
    const today = todayISO();
    const info = programInfo(state, today);
    if (!info.started || info.upcoming || rang.current === today) return;
    const block1 = slotsFor(state, today).find((s) => s.kind === 'study' && s.capacity > 0 && s.study !== 'office' && !s.skipped);
    if (!block1 || block1.start !== clock) return;
    rang.current = today;
    if (!playChime()) return;
    const line = bellLine(state, today);
    if (line && state.settings.alarmVoice) window.setTimeout(() => speak(line, state.settings.alarmVoiceName), 1800);
  }, [clock, state]);
}
