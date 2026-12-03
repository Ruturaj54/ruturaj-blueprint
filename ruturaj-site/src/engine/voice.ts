/**
 * Which voice reads his lines. Phones name their voices differently, so the
 * best one is scored rather than looked up: an English voice from a list of
 * natural-sounding women's voices first (Isha and Veena are Indian English;
 * Samantha is the iPhone's default), a downloaded Enhanced or Premium
 * version above the plain one, and never the novelty voices. He can pick a
 * voice by name in the alarm settings; that wins when this phone has it.
 */

export interface VoiceInfo {
  name: string;
  lang: string;
}

const FEMALE = [
  'isha', 'veena', 'ava', 'zoe', 'samantha', 'allison', 'susan', 'karen', 'moira', 'tessa', 'serena', 'kate', 'fiona', 'victoria',
  'microsoft neerja', 'microsoft heera', 'microsoft aria', 'microsoft jenny', 'microsoft zira', 'google uk english female', 'google us english',
];
const MALE = [
  'rishi', 'daniel', 'alex', 'aaron', 'arthur', 'gordon', 'lee', 'oliver', 'tom', 'fred', 'ralph', 'albert', 'eddy', 'reed', 'rocko',
  'grandpa', 'junior', 'nathan', 'evan', 'microsoft david', 'microsoft mark', 'microsoft ravi', 'microsoft prabhat', 'google uk english male',
];
const NOVELTY = /bahh|bells|boing|bubbles|cellos|jester|organ|superstar|trinoids|whisper|wobble|zarvox|bad news|good news|grandma|flo\b|sandy|shelley/i;

/** Higher is better; below zero is a voice to avoid. */
export function voiceScore(v: VoiceInfo): number {
  const name = v.name.toLowerCase();
  if (!v.lang.toLowerCase().startsWith('en')) return -1000;
  if (NOVELTY.test(name)) return -800;
  const female = FEMALE.findIndex((f) => name.startsWith(f) || name.includes(f));
  const male = MALE.some((m) => name.startsWith(m) || name.includes(m));
  let score = female >= 0 ? 200 - female * 4 : 0;
  if (male) score -= 500;
  if (/premium|enhanced|natural|neural/i.test(name)) score += 60;
  if (v.lang === 'en-IN') score += 15;
  else if (v.lang === 'en-GB' || v.lang === 'en-US') score += 5;
  return score;
}

/** The voice to use: his pick when this phone has it, else the best-scoring English voice. */
export function pickVoice<T extends VoiceInfo>(voices: readonly T[], preferred = ''): T | undefined {
  const chosen = preferred ? voices.find((v) => v.name === preferred) : undefined;
  if (chosen) return chosen;
  return [...voices].filter((v) => voiceScore(v) > -1000).sort((a, b) => voiceScore(b) - voiceScore(a))[0];
}

/** English voices for the picker, best first. */
export function englishVoices<T extends VoiceInfo>(voices: readonly T[]): T[] {
  return [...voices].filter((v) => voiceScore(v) > -800).sort((a, b) => voiceScore(b) - voiceScore(a));
}
