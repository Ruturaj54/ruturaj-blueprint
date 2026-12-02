import { alarmSoundUrl, chimeSoundUrl } from './alarm-sound';

/**
 * What the phone itself has to do for the alarm: play the ring through the
 * media channel, keep the screen awake, speak a line. A web app cannot ring
 * while the phone is locked, so bedside mode keeps the page open on the
 * charger: the ring then plays even with the Silent switch on or a Focus
 * active, at the media volume.
 *
 * Browsers only let a page start sound inside a tap, so arming starts the
 * ring at once, muted, looping all night; at the alarm time it is simply
 * unmuted. No tap is needed in the morning.
 */

type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };
type WakeLockNavigator = Navigator & { wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> } };
interface WakeLockSentinelLike {
  release: () => Promise<void>;
  addEventListener?: (type: 'release', cb: () => void) => void;
}

/** Safari 17+: Web Audio and media ignore the Silent switch in a playback session. */
function playbackSession(): void {
  const session = (navigator as AudioSessionNavigator).audioSession;
  if (session) session.type = 'playback';
}

let ring: HTMLAudioElement | null = null;

/** Must run inside a tap. Starts the ring muted and looping; false when the browser refused. */
export async function armRing(): Promise<boolean> {
  playbackSession();
  ring ??= new Audio();
  ring.src = alarmSoundUrl();
  ring.loop = true;
  ring.muted = true;
  ring.preload = 'auto';
  try {
    await ring.play();
    return true;
  } catch {
    return false;
  }
}

/** Unmutes the ring from the top; plays again if something paused it in the night. */
export function soundRing(): void {
  if (!ring) return;
  ring.muted = false;
  ring.currentTime = 0;
  if (ring.paused) void ring.play().catch(() => undefined);
}

/** Back to silent, still armed (between the sums and the wake-up tap). */
export function muteRing(): void {
  if (ring) ring.muted = true;
}

export function stopRing(): void {
  if (!ring) return;
  ring.pause();
  ring.muted = true;
}

export const ringPlaying = (): boolean => Boolean(ring && !ring.paused && !ring.muted);

/** A few seconds of the real ring, from a tap, to check the volume tonight. */
export async function testRing(seconds = 6): Promise<void> {
  playbackSession();
  const probe = new Audio(alarmSoundUrl());
  probe.currentTime = 9;
  await probe.play().catch(() => undefined);
  window.setTimeout(() => probe.pause(), seconds * 1000);
}

/* ---------- the study bell ------------------------------------------------------- */

let chime: HTMLAudioElement | null = null;

/** The first tap after opening the app lets the bell play later without one. */
export function unlockChime(): void {
  if (chime) return;
  playbackSession();
  chime = new Audio(chimeSoundUrl());
  chime.muted = true;
  void chime
    .play()
    .then(() => {
      chime?.pause();
      if (chime) chime.muted = false;
    })
    .catch(() => {
      chime = null;
    });
}

export function playChime(): boolean {
  if (!chime) return false;
  chime.currentTime = 0;
  chime.muted = false;
  void chime.play().catch(() => undefined);
  return true;
}

/* ---------- the voice ---------------------------------------------------------------- */

/** Speaks a line in an Indian English voice where the phone has one. False when the phone cannot speak. */
export function speak(text: string): boolean {
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return false;
  synth.cancel();
  const line = new SpeechSynthesisUtterance(text);
  const voices = synth.getVoices();
  const pick = voices.find((v) => v.lang === 'en-IN') ?? voices.find((v) => v.lang.startsWith('en-GB')) ?? voices.find((v) => v.lang.startsWith('en'));
  if (pick) line.voice = pick;
  line.lang = pick?.lang ?? 'en-IN';
  line.rate = 0.98;
  synth.speak(line);
  return true;
}

/* ---------- the screen ---------------------------------------------------------------- */

let lock: WakeLockSentinelLike | null = null;
let wantAwake = false;

async function acquire(): Promise<boolean> {
  const wl = (navigator as WakeLockNavigator).wakeLock;
  if (!wl) return false;
  try {
    lock = await wl.request('screen');
    lock.addEventListener?.('release', () => {
      lock = null;
    });
    return true;
  } catch {
    return false;
  }
}

/** Coming back to the app takes the lock again; the phone drops it whenever the page is hidden. */
function onVisible(): void {
  if (wantAwake && document.visibilityState === 'visible' && !lock) void acquire();
}

/** Keeps the screen on while armed. False when this phone does not allow it. */
export async function keepAwake(): Promise<boolean> {
  wantAwake = true;
  document.addEventListener('visibilitychange', onVisible);
  return acquire();
}

export function letSleep(): void {
  wantAwake = false;
  document.removeEventListener('visibilitychange', onVisible);
  void lock?.release().catch(() => undefined);
  lock = null;
}
