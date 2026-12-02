/**
 * The alarm's sounds, made in code so no audio file ships with the app: a
 * bright marimba riff in C major at 112 bpm over a C–G–Am–F bass that starts
 * soft, builds for eight seconds and then plays at full strength with a
 * clap on two and four. Upbeat, never a siren. The study bell is four rising
 * notes. Both are 16-bit mono WAV blobs, played through an audio element so
 * they use the media volume rather than the ringer.
 */

const RATE = 22050;
const BEAT = 60 / 112;
const EIGHTH = BEAT / 2;

interface Note {
  /** Start in seconds, frequency in Hz, length in seconds, loudness 0–1. */
  t: number;
  f: number;
  d: number;
  v: number;
  bass?: boolean;
}

const NOTE: Record<string, number> = {
  F2: 87.31, G2: 98.0, A2: 110.0, C3: 130.81,
  C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0, C6: 1046.5, D6: 1174.66, E6: 1318.51,
};

/** Four bars of melody (eighth notes, '-' holds) and the bass note of each bar. */
const MELODY = [
  ['C5', 'E5', 'G5', 'A5', 'G5', 'E5', 'G5', 'C6'],
  ['A5', 'G5', 'E5', 'D5', 'E5', 'G5', 'C6', '-'],
  ['C5', 'E5', 'G5', 'A5', 'G5', 'E5', 'G5', 'C6'],
  ['D6', 'C6', 'A5', 'G5', 'A5', 'C6', 'E6', '-'],
];
const BASS = ['C3', 'G2', 'A2', 'F2'];

function voice(out: Float32Array, n: Note): void {
  const start = Math.floor(n.t * RATE);
  const len = Math.floor(n.d * RATE);
  const w = 2 * Math.PI * n.f;
  for (let i = 0; i < len && start + i < out.length; i += 1) {
    const t = i / RATE;
    const attack = Math.min(1, t / 0.004);
    const sample = n.bass
      ? (Math.sin(w * t) + 0.3 * Math.sin(2 * w * t)) * Math.exp(-t * 2.2)
      : (Math.sin(w * t) + 0.32 * Math.sin(2 * w * t) * Math.exp(-t * 6) + 0.1 * Math.sin(3.98 * w * t) * Math.exp(-t * 14)) *
        Math.exp(-t * 4.2);
    out[start + i] = (out[start + i] ?? 0) + sample * attack * n.v;
  }
}

/** A soft clap: a short burst of noise, brightened by differencing. */
function clap(out: Float32Array, at: number, v: number): void {
  const start = Math.floor(at * RATE);
  let prev = 0;
  for (let i = 0; i < RATE * 0.12 && start + i < out.length; i += 1) {
    const noise = Math.random() * 2 - 1;
    const bright = noise - prev;
    prev = noise;
    out[start + i] = (out[start + i] ?? 0) + bright * Math.exp((-i / RATE) * 38) * v * 0.35;
  }
}

function normalise(out: Float32Array, peak: number): Float32Array {
  let max = 0;
  for (const s of out) max = Math.max(max, Math.abs(s));
  const k = max > 0 ? peak / max : 1;
  for (let i = 0; i < out.length; i += 1) out[i] = (out[i] ?? 0) * k;
  return out;
}

function wav(samples: Float32Array): Blob {
  const data = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (at: number, s: string) => [...s].forEach((c, i) => data.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  data.setUint32(4, 36 + samples.length * 2, true);
  text(8, 'WAVEfmt ');
  data.setUint32(16, 16, true);
  data.setUint16(20, 1, true);
  data.setUint16(22, 1, true);
  data.setUint32(24, RATE, true);
  data.setUint32(28, RATE * 2, true);
  data.setUint16(32, 2, true);
  data.setUint16(34, 16, true);
  text(36, 'data');
  data.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => data.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true));
  return new Blob([data.buffer], { type: 'audio/wav' });
}

/** Sixteen bars, about 34 seconds: two soft, two building, twelve at full strength. */
export function alarmSamples(): Float32Array {
  const bars = 16;
  const out = new Float32Array(Math.ceil(bars * 4 * BEAT * RATE) + RATE);
  for (let bar = 0; bar < bars; bar += 1) {
    const at = bar * 4 * BEAT;
    const level = bar < 2 ? 0.35 : bar < 4 ? 0.65 : 1;
    const phrase = MELODY[bar % 4] as string[];
    phrase.forEach((name, i) => {
      if (name === '-') return;
      const hold = phrase[i + 1] === '-' ? 2 : 1;
      const f = NOTE[name] as number;
      voice(out, { t: at + i * EIGHTH, f, d: EIGHTH * hold + 0.35, v: level });
      if (bar >= 4) voice(out, { t: at + i * EIGHTH, f: f * 2, d: EIGHTH + 0.2, v: level * 0.22 });
    });
    if (bar >= 2) voice(out, { t: at, f: NOTE[BASS[bar % 4] as string] as number, d: 4 * BEAT, v: level * 0.8, bass: true });
    if (bar >= 4) [1, 3].forEach((b) => clap(out, at + b * BEAT, level));
  }
  return normalise(out, 0.95);
}

/** Four rising notes and a long last one: block 1 is starting. */
export function chimeSamples(): Float32Array {
  const out = new Float32Array(Math.ceil(2.6 * RATE));
  [
    { t: 0, f: NOTE.C5, v: 0.7 },
    { t: 0.17, f: NOTE.E5, v: 0.75 },
    { t: 0.34, f: NOTE.G5, v: 0.8 },
    { t: 0.51, f: NOTE.C6, v: 1 },
  ].forEach((n, i) => voice(out, { t: n.t, f: n.f as number, d: i === 3 ? 2 : 0.6, v: n.v }));
  return normalise(out, 0.8);
}

let alarmUrl: string | null = null;
let chimeUrl: string | null = null;

/** The alarm as a playable URL, made once per page. */
export function alarmSoundUrl(): string {
  alarmUrl ??= URL.createObjectURL(wav(alarmSamples()));
  return alarmUrl;
}

export function chimeSoundUrl(): string {
  chimeUrl ??= URL.createObjectURL(wav(chimeSamples()));
  return chimeUrl;
}
