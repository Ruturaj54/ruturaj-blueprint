import * as storage from './storage';
import { armRing, soundRing, stopRing, muteRing, keepAwake, letSleep } from './alarm-device';
import { dueAlarm } from '@/engine/alarm';

/**
 * Bedside mode for this device: armed or not, ringing or not. It lives
 * outside React so the ring keeps its state across screens; the overlay
 * reads it through useAlarm. Nothing here is synced: arming is about this
 * phone on this night. The morning's result is synced as a wake log.
 */

export type AlarmPhase = 'off' | 'armed' | 'ringing' | 'solved';

export interface AlarmStatus {
  phase: AlarmPhase;
  /** The alarm time that is ringing, "HH:MM". */
  ringing: string | null;
  /** False when the browser would not start the muted ring (it then cannot ring in the morning). */
  soundOk: boolean;
  /** False when the phone would not keep the screen on: Auto-Lock then has to be off tonight. */
  screenOk: boolean;
}

let status: AlarmStatus = { phase: 'off', ringing: null, soundOk: true, screenOk: true };
const listeners = new Set<() => void>();
let timer: number | null = null;

function set(next: Partial<AlarmStatus>): void {
  status = { ...status, ...next };
  listeners.forEach((fn) => fn());
}

export const alarmStatus = (): AlarmStatus => status;

export function subscribeAlarm(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Once a second while armed: rings when an alarm is due and this morning is not yet solved. */
function tick(): void {
  if (status.phase !== 'armed') return;
  const state = storage.getState();
  const due = dueAlarm(state.settings, state.wake);
  if (!due) return;
  soundRing();
  set({ phase: 'ringing', ringing: due });
}

/** From the "Arm for tonight" tap: the muted ring starts, the screen stays on, the clock watches. */
export async function arm(): Promise<AlarmStatus> {
  const soundOk = await armRing();
  const screenOk = await keepAwake();
  set({ phase: 'armed', ringing: null, soundOk, screenOk });
  if (timer === null) timer = window.setInterval(tick, 1000);
  tick();
  return status;
}

export function disarm(): void {
  if (timer !== null) window.clearInterval(timer);
  timer = null;
  stopRing();
  letSleep();
  set({ phase: 'off', ringing: null });
}

/** The sums are done: the ring stops, the wake-up screen waits for his tap. */
export function solved(): void {
  muteRing();
  set({ phase: 'solved' });
}

/** After "I've woken up": everything off until he arms it again tonight. */
export function finish(): void {
  disarm();
}

/** For the checks and the test button: ring now, as if an alarm were due. */
export function ringNow(time: string): void {
  soundRing();
  set({ phase: 'ringing', ringing: time });
}
