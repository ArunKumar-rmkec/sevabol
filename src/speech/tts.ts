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
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore cancel errors in mocked/restricted environments
  }
}

/**
 * Reading delay (~1.5s + 60ms per char, capped at 6s) used when no TTS voice exists
 * or when speechSynthesis never fires `onend`.
 */
export function computeReadingDelayMs(text: string): number {
  return Math.min(6000, 1500 + text.trim().length * 60);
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

/**
 * Speaks `text` in `lang` and invokes `onDone` when speaking ends, OR after a reading
 * delay (~1.5s + 60ms/char, capped at 6s) if no voice exists or `onend` never fires.
 * Returns a cancel function that aborts speech and suppresses `onDone`.
 */
export function speakForReply(
  text: string,
  lang: Lang,
  callbacks?: { onStart?: () => void; onDone?: () => void },
): () => void {
  const trimmed = text.trim();
  if (!trimmed) {
    callbacks?.onDone?.();
    return () => {};
  }

  let settled = false;
  let fallbackTimer: number | null = null;
  const readingDelay = computeReadingDelayMs(trimmed);

  const clearFallback = () => {
    if (fallbackTimer !== null) {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
  };

  const finish = () => {
    if (settled) return;
    settled = true;
    clearFallback();
    callbacks?.onDone?.();
  };

  const cancel = () => {
    if (settled) return;
    settled = true;
    clearFallback();
    stopSpeaking();
  };

  const voices = getVoices();
  const matchedVoice = findVoiceForLang(lang);
  const canUseTts =
    isSpeechSynthesisSupported() && (voices.length === 0 || matchedVoice !== null);

  if (!canUseTts) {
    fallbackTimer = window.setTimeout(finish, readingDelay);
    return cancel;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.lang = STRINGS[lang].bcp47;
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }
    utterance.rate = 0.95;
    utterance.onstart = () => {
      if (!settled) callbacks?.onStart?.();
    };
    utterance.onend = finish;
    utterance.onerror = finish;

    // Signal speaking immediately so UI/tap-to-interrupt works even if `onstart` is delayed/silent
    callbacks?.onStart?.();

    fallbackTimer = window.setTimeout(() => {
      stopSpeaking();
      finish();
    }, readingDelay);

    window.speechSynthesis.speak(utterance);
  } catch {
    clearFallback();
    fallbackTimer = window.setTimeout(finish, readingDelay);
  }

  return cancel;
}
