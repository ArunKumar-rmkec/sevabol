import { STRINGS } from '../core/strings';
import type { Lang } from '../core/types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

let activeStop: (() => void) | null = null;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export interface ListenOptions {
  lang: Lang;
  bcp47?: string;
  onInterim?: (transcript: string) => void;
  onResult: (transcript: string) => void;
  onError?: (errorCode: string) => void;
  onEnd?: () => void;
}

export function startListening(options: ListenOptions): () => void {
  // Never run two recognitions simultaneously
  if (activeStop) {
    activeStop();
    activeStop = null;
  }

  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    options.onError?.('not-supported');
    options.onEnd?.();
    return () => {};
  }

  const recognition = new Ctor();
  recognition.lang = options.bcp47 ?? STRINGS[options.lang].bcp47;
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let finished = false;
  let gotError = false;
  let stoppedManually = false;

  const stopFn = () => {
    if (stoppedManually) return;
    stoppedManually = true;
    if (activeStop === stopFn) {
      activeStop = null;
    }
    try {
      recognition.stop();
    } catch {
      // Ignore stop errors if already ended
    }
  };

  activeStop = stopFn;

  recognition.onresult = (event) => {
    if (stoppedManually) return;
    let interim = '';
    let finalText = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const transcript = result[0]?.transcript ?? '';
      if (result.isFinal) {
        finalText += transcript;
      } else {
        interim += transcript;
      }
    }
    if (interim.trim()) {
      options.onInterim?.(interim.trim());
    }
    if (finalText.trim()) {
      finished = true;
      if (activeStop === stopFn) {
        activeStop = null;
      }
      options.onResult(finalText.trim());
    }
  };

  recognition.onerror = (event) => {
    if (stoppedManually || finished) return;
    gotError = true;
    if (activeStop === stopFn) {
      activeStop = null;
    }
    options.onError?.(event.error);
  };

  recognition.onend = () => {
    if (activeStop === stopFn) {
      activeStop = null;
    }
    if (!finished && !gotError && !stoppedManually) {
      options.onError?.('no-speech');
    }
    options.onEnd?.();
  };

  try {
    recognition.start();
  } catch (err) {
    if (activeStop === stopFn) {
      activeStop = null;
    }
    const errName = err instanceof Error ? err.name : '';
    const mapped = errName === 'NotAllowedError' ? 'not-allowed' : 'start-failed';
    gotError = true;
    options.onError?.(mapped);
    options.onEnd?.();
  }

  return stopFn;
}
