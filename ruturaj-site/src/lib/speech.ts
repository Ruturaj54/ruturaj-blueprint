import { pickVoice, englishVoices } from '@/engine/voice';

/**
 * The spoken lines: the voice he picked by name when this phone has it, else
 * the best woman's voice it has (src/engine/voice.ts scores them), at full
 * volume. Split out of alarm-device.ts.
 */

const synth = (): SpeechSynthesis | undefined => (typeof window !== 'undefined' ? window.speechSynthesis : undefined);

/** The phone's English voices, best first; empty until the phone has loaded them. */
export function availableVoices(): SpeechSynthesisVoice[] {
  return englishVoices(synth()?.getVoices() ?? []);
}

/** Speaks a line in the voice he picked, or the best woman's voice this phone has. False when it cannot speak. */
export function speak(text: string, preferred = ''): boolean {
  const s = synth();
  if (!s || typeof SpeechSynthesisUtterance === 'undefined') return false;
  const say = () => {
    s.cancel();
    const line = new SpeechSynthesisUtterance(text);
    const voice = pickVoice(s.getVoices(), preferred);
    if (voice) line.voice = voice;
    line.lang = voice?.lang ?? 'en-IN';
    line.rate = 0.96;
    line.pitch = 1.05;
    line.volume = 1;
    s.speak(line);
  };
  if (s.getVoices().length) say();
  else {
    // Some browsers load their voices a moment after the page.
    s.addEventListener('voiceschanged', say, { once: true });
    window.setTimeout(() => s.getVoices().length || say(), 700);
  }
  return true;
}
