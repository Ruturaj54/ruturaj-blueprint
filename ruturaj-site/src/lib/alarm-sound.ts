/**
 * The alarm's sounds, made in code so no audio file ships with the app.
 *
 * The ring (3 Dec 2026: the first one was too soft to wake him) is loud from
 * the first second and stays loud: a bright square-wave lead playing an
 * upbeat C-major riff at 128 bpm, short high pulses on the off-beats where
 * the ear is most sensitive, a bass on every beat, kick and clap, then
 * driven and limited so its average level sits near the top. Energetic,
 * never a siren. The study bell is four rising notes. The keep-alive is a
 * 25 Hz hum far below what a phone speaker can play: it keeps the page's
 * audio running through the night without being heard.
 */

export const RATE = 24000;
const BEAT = 60 / 128;
const EIGHTH = BEAT / 2;
const NYQUIST = RATE / 2;

const NOTE: Record<string, number> = {
  F2: 87.31, G2: 98.0, A2: 110.0, C3: 130.81,
  C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0, C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98, C7: 2093.0,
};

/** Four bars of melody (eighth notes, '-' holds) and the bass note of each bar: C, G, Am, F. */
const MELODY = [
  ['C6', 'E6', 'D6', 'C6', 'G5', 'A5', 'C6', 'D6'],
  ['E6', '-', 'D6', 'C6', 'D6', 'E6', 'G6', '-'],
  ['C6', 'E6', 'D6', 'C6', 'G5', 'A5', 'C6', 'E6'],
  ['D6', 'C6', 'A5', 'G5', 'A5', 'C6', 'D6', '-'],
];
const BASS = ['C3', 'G2', 'A2', 'F2'];

/** A square-ish tone: odd harmonics below Nyquist, a quick attack, a slow decay, a soft release. */
function tone(out: Float32Array, at: number, f: number, dur: number, v: number, decay: number, harmonics = 9): void {
  const start = Math.floor(at * RATE);
  const len = Math.floor(dur * RATE);
  const release = Math.floor(0.02 * RATE);
  const ks: number[] = [];
  for (let k = 1; k <= harmonics; k += 2) if (k * f < NYQUIST) ks.push(k);
  for (let i = 0; i < len && start + i < out.length; i += 1) {
    const t = i / RATE;
    let s = 0;
    for (const k of ks) s += Math.sin(2 * Math.PI * k * f * t) / k;
    const env = Math.min(1, t / 0.005) * Math.exp(-t * decay) * Math.min(1, (len - i) / release);
    out[start + i] = (out[start + i] ?? 0) + s * env * v;
  }
}

function kick(out: Float32Array, at: number, v: number): void {
  const start = Math.floor(at * RATE);
  let phase = 0;
  for (let i = 0; i < RATE * 0.16 && start + i < out.length; i += 1) {
    const t = i / RATE;
    phase += (2 * Math.PI * (45 + 75 * Math.exp(-t * 30))) / RATE;
    out[start + i] = (out[start + i] ?? 0) + Math.sin(phase) * Math.exp(-t * 16) * v;
  }
}

function clap(out: Float32Array, at: number, v: number): void {
  const start = Math.floor(at * RATE);
  let prev = 0;
  for (let i = 0; i < RATE * 0.11 && start + i < out.length; i += 1) {
    const noise = Math.random() * 2 - 1;
    out[start + i] = (out[start + i] ?? 0) + (noise - prev) * Math.exp((-i / RATE) * 32) * v;
    prev = noise;
  }
}

function peakOf(out: Float32Array): number {
  let max = 0;
  for (const s of out) max = Math.max(max, Math.abs(s));
  return max || 1;
}

/** Drive into a soft limiter, then bring the peak to `ceiling`: louder on average, no hard clipping. */
function master(out: Float32Array, drive: number, ceiling: number): Float32Array {
  const pre = 1 / peakOf(out);
  const norm = Math.tanh(drive);
  for (let i = 0; i < out.length; i += 1) out[i] = Math.tanh((out[i] ?? 0) * pre * drive) / norm;
  const post = ceiling / peakOf(out);
  for (let i = 0; i < out.length; i += 1) out[i] = (out[i] ?? 0) * post;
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

/** Eight bars, 15 seconds, looped: loud from the first beat. */
export function alarmSamples(): Float32Array {
  const bars = 8;
  const out = new Float32Array(Math.ceil(bars * 4 * BEAT * RATE));
  for (let bar = 0; bar < bars; bar += 1) {
    const at = bar * 4 * BEAT;
    const phrase = MELODY[bar % 4] as string[];
    phrase.forEach((name, i) => {
      if (name === '-') return;
      const hold = phrase[i + 1] === '-' ? 2 : 1;
      const f = NOTE[name] as number;
      tone(out, at + i * EIGHTH, f, EIGHTH * hold * 0.95, 0.55, 1.4);
      if (bar >= 4) tone(out, at + i * EIGHTH, f / 2, EIGHTH * hold * 0.95, 0.3, 1.4, 5);
    });
    for (let b = 0; b < 4; b += 1) {
      tone(out, at + b * BEAT, NOTE[BASS[bar % 4] as string] as number, BEAT * 0.8, 0.5, 2.5, 5);
      tone(out, at + b * BEAT + EIGHTH, b % 2 ? (NOTE.C7 as number) : (NOTE.G6 as number), 0.07, 0.35, 30, 1);
      if (b % 2 === 0) kick(out, at + b * BEAT, 0.8);
      else clap(out, at + b * BEAT, 0.35);
    }
  }
  master(out, 2.6, 0.98);
  // A 50 ms fade-in so the first sample does not click.
  for (let i = 0; i < RATE * 0.05; i += 1) out[i] = (out[i] ?? 0) * (i / (RATE * 0.05));
  return out;
}

/** Four rising notes and a long last one: block 1 is starting. */
export function chimeSamples(): Float32Array {
  const out = new Float32Array(Math.ceil(2.4 * RATE));
  const notes: Array<[number, string]> = [[0, 'C5'], [0.15, 'E5'], [0.3, 'G5'], [0.45, 'C6']];
  notes.forEach(([t, n], i) => tone(out, t, NOTE[n] as number, i === 3 ? 1.9 : 0.5, 0.6, 2.2, 3));
  return master(out, 1.6, 0.9);
}

/** One second of a 25 Hz hum at a whisper: inaudible on a phone speaker, but never silence. */
export function keepAliveSamples(): Float32Array {
  const out = new Float32Array(RATE);
  for (let i = 0; i < out.length; i += 1) out[i] = Math.sin((2 * Math.PI * 25 * i) / RATE) * 0.004;
  return out;
}

const urls = new Map<string, string>();
const urlFor = (key: string, make: () => Float32Array): string => {
  let url = urls.get(key);
  if (!url) {
    url = URL.createObjectURL(wav(make()));
    urls.set(key, url);
  }
  return url;
};

/** The sounds as playable URLs, each made once per page. */
export const alarmSoundUrl = (): string => urlFor('alarm', alarmSamples);
export const chimeSoundUrl = (): string => urlFor('chime', chimeSamples);
export const keepAliveUrl = (): string => urlFor('keep', keepAliveSamples);
