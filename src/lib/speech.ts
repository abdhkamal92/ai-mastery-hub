import { Capacitor } from '@capacitor/core';

/**
 * Narration with the device's own voice. Android app: the system text-to-speech engine (works offline
 * when a voice is installed). Browser: the Web Speech API. Both resolve when the sentence is finished.
 */
let gen = 0;

export function speechAvailable(): boolean {
  return Capacitor.isNativePlatform() || (typeof window !== 'undefined' && 'speechSynthesis' in window);
}

export async function speak(text: string, rate = 1): Promise<'done' | 'stopped' | 'failed'> {
  const my = ++gen;
  try {
    if (Capacitor.isNativePlatform()) {
      const { TextToSpeech } = await import('@capacitor-community/text-to-speech');
      await TextToSpeech.speak({ text, lang: 'en-US', rate: Math.min(2, Math.max(0.5, rate)), pitch: 1, volume: 1, category: 'playback' });
      return my === gen ? 'done' : 'stopped';
    }
    if (!('speechSynthesis' in window)) return 'failed';
    const synth = window.speechSynthesis;
    synth.cancel();
    return await new Promise((resolve) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = rate;
      const en = synth.getVoices().find((v) => v.lang.startsWith('en') && v.localService);
      if (en) u.voice = en;
      u.onend = () => resolve(my === gen ? 'done' : 'stopped');
      u.onerror = () => resolve(my === gen ? 'failed' : 'stopped');
      synth.speak(u);
    });
  } catch {
    return my === gen ? 'failed' : 'stopped';
  }
}

export async function stopSpeech(): Promise<void> {
  gen++;
  try {
    if (Capacitor.isNativePlatform()) {
      const { TextToSpeech } = await import('@capacitor-community/text-to-speech');
      await TextToSpeech.stop();
    } else if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  } catch {
    /* nothing to stop */
  }
}
