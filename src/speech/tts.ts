import { STRINGS } from '../core/strings';
import type { Lang } from '../core/types';

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function getVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return [];
  return window.speechSynthesis.getVoices();
}

export function findVoiceForLang(lang: Lang): SpeechSynthesisVoice | null {
  const voices = getVoices();
  if (voices.length === 0) return null;

  const exactBcp = STRINGS[lang].bcp47.toLowerCase();
  const exact = voices.find((v) => v.lang.toLowerCase() === exactBcp);
  if (exact) return exact;

  const prefix = voices.find((v) =>
    v.lang.toLowerCase().startsWith(lang.toLowerCase()),
  );
  return prefix ?? null;
}

/**
 * Returns true if speechSynthesis is supported and either voices haven't finished loading
 * yet or a matching voice exists for `lang`. Returns false once voices are loaded and
 * no voice matches `lang` (or speechSynthesis is absent).
 */
export function isVoiceAvailableForLang(lang: Lang): boolean {
  if (!isSpeechSynthesisSupported()) return false;
  const voices = getVoices();
  if (voices.length === 0) {
    // Voices list may still be populating asynchronously; assume available until loaded
    return true;
  }
  return findVoiceForLang(lang) !== null;
}

export function subscribeVoicesChanged(cb: () => void): () => void {
  if (!isSpeechSynthesisSupported()) return () => {};
  const synth = window.speechSynthesis;
  synth.addEventListener?.('voiceschanged', cb);
  return () => {
    synth.removeEventListener?.('voiceschanged', cb);
  };
}

export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return;
  window.speechSynthesis.cancel();
}

export function speakText(
  text: string,
  lang: Lang,
  callbacks?: { onStart?: () => void; onEnd?: () => void },
): boolean {
  if (!text.trim() || !isSpeechSynthesisSupported()) {
    callbacks?.onEnd?.();
    return false;
  }

  const voices = getVoices();
  const matchedVoice = findVoiceForLang(lang);
  if (voices.length > 0 && !matchedVoice) {
    callbacks?.onEnd?.();
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = STRINGS[lang].bcp47;
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }
    utterance.rate = 0.95;
    utterance.onstart = () => callbacks?.onStart?.();
    utterance.onend = () => callbacks?.onEnd?.();
    utterance.onerror = () => callbacks?.onEnd?.();
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    callbacks?.onEnd?.();
    return false;
  }
}
