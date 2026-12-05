import { alarmSoundUrl, alarmSamples, chimeSoundUrl, keepAliveUrl, RATE } from './alarm-sound';

/**
 * What the phone itself does for the alarm. A web app cannot ring a locked
 * phone on its own, so arming (a tap) sets up two things that keep going:
 *  - one media player, looping a 25 Hz keep-alive no speaker can play, so
 *    the page keeps its audio; at the alarm the same player switches to the
 *    ring. One player only (5 Dec 2026): iOS may pause one media element when
 *    another starts, and two that keep restarting each other stutter;
 *  - the ring scheduled on the Web Audio clock for each alarm time, which
 *    starts even if the page's timers are asleep.
 * Everything that needs the tap starts before the first await, because iOS
 * forgets the tap once the code waits. All of it plays as media, at the media
 * volume, so the Silent switch and a Focus do not stop it. The lock-screen
 * pause button restarts it: only the sums stop the ring.
 */

type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };
type WakeLockNavigator = Navigator & { wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> } };
interface WakeLockSentinelLike {
  release: () => Promise<void>;
  addEventListener?: (type: 'release', cb: () => void) => void;
}
type AudioCtor = typeof AudioContext;

function playbackSession(): void {
  const session = (navigator as AudioSessionNavigator).audioSession;
  if (session) session.type = 'playback';
}

let player: HTMLAudioElement | null = null;
let source: 'keep' | 'ring' = 'keep';
let ctx: AudioContext | null = null;
let buffer: AudioBuffer | null = null;
let scheduled: Array<{ at: number; node: AudioBufferSourceNode }> = [];
let live: AudioBufferSourceNode | null = null;
let ringing = false;
let armed = false;

const media = (): MediaSession | undefined => (typeof navigator !== 'undefined' ? navigator.mediaSession : undefined);

function audioContext(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = (window.AudioContext ?? (window as Window & { webkitAudioContext?: AudioCtor }).webkitAudioContext) as AudioCtor | undefined;
  if (!Ctor) return null;
  ctx = new Ctor();
  return ctx;
}

/** A silent sample started inside the tap: older iOS only lets an audio clock run after one. */
function unlock(c: AudioContext): void {
  const node = c.createBufferSource();
  node.buffer = c.createBuffer(1, 1, RATE);
  node.connect(c.destination);
  node.start(0);
  void c.resume().catch(() => undefined);
}

function ringBuffer(c: AudioContext): AudioBuffer {
  if (buffer) return buffer;
  const samples = alarmSamples();
  buffer = c.createBuffer(1, samples.length, RATE);
  buffer.getChannelData(0).set(samples);
  return buffer;
}

function sourceAt(c: AudioContext, when: number): AudioBufferSourceNode {
  const node = c.createBufferSource();
  node.buffer = ringBuffer(c);
  node.loop = true;
  node.connect(c.destination);
  node.start(when);
  return node;
}

/** Puts the ring on the audio clock for each time, replacing any earlier schedule. */
export function scheduleRings(times: number[]): void {
  scheduled.forEach((s) => s.node.stop());
  scheduled = [];
  const c = ctx;
  if (!c) return;
  const now = Date.now();
  for (const at of times) {
    const delay = (at - now) / 1000;
    if (delay > 0 && delay < 36 * 3600) scheduled.push({ at, node: sourceAt(c, c.currentTime + delay) });
  }
}

/** Stops the audio-clock copies due within `ms` from now. */
function stopScheduled(ms: number): void {
  const until = Date.now() + ms;
  scheduled.filter((s) => s.at <= until).forEach((s) => s.node.stop());
  scheduled = scheduled.filter((s) => s.at > until);
}

/** Points the one player at the keep-alive or the ring; a change of source starts it from the top. */
function use(next: 'keep' | 'ring'): void {
  if (!player) return;
  if (source !== next || !player.src) {
    source = next;
    player.src = next === 'ring' ? alarmSoundUrl() : keepAliveUrl();
  }
  player.loop = true;
  player.muted = false;
}

/** Whatever paused it (the lock-screen button, a call ending), the player comes back while armed. */
function resume(): void {
  if (!armed || !player) return;
  if (player.paused) void player.play().catch(() => (ringing ? webRingNow() : undefined));
  const ms = media();
  if (ms) ms.playbackState = 'playing';
}

function lockScreen(title: string): void {
  const ms = media();
  if (!ms) return;
  if (typeof MediaMetadata !== 'undefined') ms.metadata = new MediaMetadata({ title, artist: 'Ruturaj Blueprint', album: 'Solve the sums to stop it' });
  for (const action of ['pause', 'stop'] as const) {
    try {
      ms.setActionHandler(action, armed ? resume : null);
    } catch {
      /* not offered on this phone */
    }
  }
  for (const action of ['seekbackward', 'seekforward', 'previoustrack', 'nexttrack', 'seekto'] as const) {
    try {
      ms.setActionHandler(action, null);
    } catch {
      /* not offered on this phone */
    }
  }
  ms.playbackState = armed ? 'playing' : 'none';
}

/** Must run inside a tap. True when the phone started the player or the audio clock. */
export async function armDevice(times: number[]): Promise<boolean> {
  playbackSession();
  armed = true;
  ringing = false;
  player ??= new Audio();
  player.preload = 'auto';
  use('keep');
  player.onpause = () => window.setTimeout(resume, 150);
  // Both starts happen here, still inside the tap; only then does anything wait.
  const started = player.play().then(
    () => true,
    () => false,
  );
  const c = audioContext();
  if (c) unlock(c);
  const playerOk = await started;
  if (c) {
    await c.resume().catch(() => undefined);
    scheduleRings(times);
  }
  lockScreen('Alarm armed');
  return playerOk || c?.state === 'running';
}

/** Plays the ring through Web Audio now, if the player could not start it. */
function webRingNow(): void {
  const c = ctx;
  if (!c || live) return;
  void c.resume().catch(() => undefined);
  live = sourceAt(c, c.currentTime);
}

/** The alarm is due: the player switches to the ring, loud, from the top. */
export function startRinging(): void {
  ringing = true;
  if (player && armed) {
    use('ring');
    void player.play().then(
      // Only one ring at a time: the audio-clock copy stops once the player's is playing.
      () => stopScheduled(1000),
      () => webRingNow(),
    );
  } else webRingNow();
  lockScreen('Alarm · solve the sums to stop it');
}

/** Called every second while ringing: nothing but the sums may silence it. */
export function keepRinging(): void {
  if (ringing) resume();
}

/** The sums are solved: quiet, still armed (on the keep-alive) until he taps "I've woken up". */
export function silence(): void {
  ringing = false;
  if (armed && player) {
    use('keep');
    void player.play().catch(() => undefined);
  }
  live?.stop();
  live = null;
  stopScheduled(60 * 60_000);
}

export function disarmDevice(): void {
  armed = false;
  ringing = false;
  silence();
  scheduleRings([]);
  if (player) {
    player.onpause = null;
    player.pause();
  }
  void ctx?.suspend().catch(() => undefined);
  lockScreen('');
  const ms = media();
  if (ms) ms.metadata = null;
}

/** A few seconds of the real ring, from a tap, at the volume the alarm will use. */
export async function testRing(seconds = 6): Promise<void> {
  playbackSession();
  const probe = new Audio(alarmSoundUrl());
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
  void chime.play().then(
    () => {
      chime?.pause();
      if (chime) chime.muted = false;
    },
    () => {
      chime = null;
    },
  );
}

export function playChime(): boolean {
  if (!chime) return false;
  chime.currentTime = 0;
  chime.muted = false;
  void chime.play().catch(() => undefined);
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

function onVisible(): void {
  if (wantAwake && document.visibilityState === 'visible' && !lock) void acquire();
  if (document.visibilityState === 'visible') resume();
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
