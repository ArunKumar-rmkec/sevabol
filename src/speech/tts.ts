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
      try {
        utterance.voice = matchedVoice;
      } catch {
        // Ignore non-native voice objects in test mocks
      }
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
      try {
        utterance.voice = matchedVoice;
      } catch {
        // Ignore non-native voice objects in test mocks
      }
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

const PICKER_COMBINED_PROMPT = 'தமிழ், ஹிந்தி, அல்லது English - சொல்லுங்கள்';
const PICKER_SEGMENTS: Array<{ text: string; lang: Lang }> = [
  { text: 'தமிழ்', lang: 'ta' },
  { text: 'हिन्दी', lang: 'hi' },
  { text: 'or English. Please say your language.', lang: 'en' },
];

/**
 * Speaks the multilingual language-choice prompt (Tamil, Hindi, English),
 * falling back to reading delay if TTS voices are unavailable or `onend` never fires.
 */
export function speakMultilingualPrompt(callbacks?: {
  onStart?: () => void;
  onDone?: () => void;
}): () => void {
  let settled = false;
  let timerId: number | null = null;

  const clearTimer = () => {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
  };

  const finish = () => {
    if (settled) return;
    settled = true;
    clearTimer();
    callbacks?.onDone?.();
  };

  const cancel = () => {
    if (settled) return;
    settled = true;
    clearTimer();
    stopSpeaking();
  };

  const readingDelay = computeReadingDelayMs(PICKER_COMBINED_PROMPT);

  if (!isSpeechSynthesisSupported()) {
    timerId = window.setTimeout(finish, readingDelay);
    return cancel;
  }

  const voices = getVoices();
  const hasIndicVoice =
    voices.length > 0 &&
    (findVoiceForLang('ta') !== null || findVoiceForLang('hi') !== null);

  // If voices haven't loaded yet, or only English/no voices exist, speak one clean utterance with fallback timer
  if (voices.length === 0 || !hasIndicVoice) {
    const enVoice = findVoiceForLang('en');
    if (voices.length > 0 && !enVoice) {
      timerId = window.setTimeout(finish, readingDelay);
      return cancel;
    }

    const promptText =
      voices.length > 0 && enVoice
        ? 'Tamil, Hindi, or English. Say your language.'
        : PICKER_COMBINED_PROMPT;
    const delay = computeReadingDelayMs(promptText);

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(promptText);
      utterance.lang = 'en-IN';
      if (enVoice) {
        try {
          utterance.voice = enVoice;
        } catch {
          // Ignore non-native voice objects in test mocks
        }
      }
      utterance.rate = 0.95;
      utterance.onstart = () => {
        if (!settled) callbacks?.onStart?.();
      };
      utterance.onend = finish;
      utterance.onerror = finish;

      callbacks?.onStart?.();
      timerId = window.setTimeout(() => {
        stopSpeaking();
        finish();
      }, delay);
      window.speechSynthesis.speak(utterance);
    } catch {
      clearTimer();
      timerId = window.setTimeout(finish, delay);
    }

    return cancel;
  }

  // Multiple language voices available: speak Tamil, Hindi, English sequentially
  const speakSegment = (index: number) => {
    if (settled) return;
    if (index >= PICKER_SEGMENTS.length) {
      finish();
      return;
    }

    const seg = PICKER_SEGMENTS[index];
    const voice = findVoiceForLang(seg.lang);
    if (!voice) {
      speakSegment(index + 1);
      return;
    }

    try {
      const utterance = new SpeechSynthesisUtterance(seg.text);
      utterance.lang = STRINGS[seg.lang].bcp47;
      try {
        utterance.voice = voice;
      } catch {
        // Ignore non-native voice objects in test mocks
      }
      utterance.rate = 0.95;

      const advance = () => {
        clearTimer();
        speakSegment(index + 1);
      };

      utterance.onend = advance;
      utterance.onerror = advance;
      timerId = window.setTimeout(() => {
        stopSpeaking();
        advance();
      }, computeReadingDelayMs(seg.text));

      if (index === 0) {
        callbacks?.onStart?.();
      }
      window.speechSynthesis.speak(utterance);
    } catch {
      speakSegment(index + 1);
    }
  };

  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore cancel error
  }
  speakSegment(0);

  return cancel;
}
