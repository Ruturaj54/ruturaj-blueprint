import * as storage from './storage';
import { armDevice, startRinging, keepRinging, silence, disarmDevice, keepAwake, letSleep } from './alarm-device';
import { dueAlarm, upcomingAlarms, alarmMs, alarmIn, type AlarmAt } from '@/engine/alarm';

/**
 * Bedside mode for this device: off, armed, ringing or solved. It lives
 * outside React so the ring keeps its state across screens; the overlay
 * reads it through useAlarm. Arming is about this phone right now, so it is
 * not synced; the result is, as a wake log. One-off alarms ("in 20 min")
 * live here too, for as long as this page is open.
 */

export type AlarmPhase = 'off' | 'armed' | 'ringing' | 'solved';

export interface AlarmStatus {
  phase: AlarmPhase;
  /** The alarm that is ringing. */
  ringing: AlarmAt | null;
  /** One-off alarms set from this screen, still to ring. */
  extra: AlarmAt[];
  /** False when the browser would not start the sound (it then cannot ring). */
  soundOk: boolean;
  /** False when the phone would not keep the screen on: Auto-Lock then has to be off. */
  screenOk: boolean;
}

let status: AlarmStatus = { phase: 'off', ringing: null, extra: [], soundOk: true, screenOk: true };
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

/** Once a second: ring when an alarm is due; while ringing, keep it ringing. */
function tick(): void {
  if (status.phase === 'ringing') return keepRinging();
  if (status.phase !== 'armed') return;
  const state = storage.getState();
  const due = dueAlarm(state.settings, state.wake, new Date(), status.extra);
  if (!due) return;
  startRinging();
  set({ phase: 'ringing', ringing: due });
}

/** From the Arm tap, optionally with a one-off alarm `inMinutes` from now. */
export async function arm(inMinutes?: number): Promise<AlarmStatus> {
  const extra = inMinutes ? [...status.extra, alarmIn(inMinutes)] : status.extra;
  const state = storage.getState();
  const times = upcomingAlarms(state.settings, state.wake, new Date(), extra).map(alarmMs);
  const soundOk = await armDevice(times);
  const screenOk = await keepAwake();
  set({ phase: 'armed', ringing: null, extra, soundOk, screenOk });
  if (timer === null) timer = window.setInterval(tick, 1000);
  tick();
  return status;
}

export function disarm(): void {
  if (timer !== null) window.clearInterval(timer);
  timer = null;
  disarmDevice();
  letSleep();
  set({ phase: 'off', ringing: null, extra: [] });
}

/** The sums are done: the ring stops, the wake-up screen waits for his tap. */
export function solved(): void {
  silence();
  set({ phase: 'solved' });
}

/** After "I've woken up": everything off until he arms it again. */
export function finish(): void {
  disarm();
}

/** No tap after solving: ring again, as if the alarm were due now. */
export function ringNow(alarm: AlarmAt): void {
  startRinging();
  set({ phase: 'ringing', ringing: alarm });
}
