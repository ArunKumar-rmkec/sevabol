import { useEffect, useState } from 'react';
import type { Language } from './types';

const TAG: Record<Language, string> = {
  ta: 'ta-IN',
  hi: 'hi-IN',
  en: 'en-IN',
};

interface RecognitionHandle {
  stop: () => void;
}

interface RecognitionResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }>>;
}

interface RecognitionErrorEvent {
  error: string;
}

interface RecognitionSession {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  abort: () => void;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

type RecognitionCtor = new () => RecognitionSession;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const host = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return host.SpeechRecognition ?? host.webkitSpeechRecognition ?? null;
}

export function recognitionSupported(): boolean {
  return recognitionCtor() !== null;
}

export function hasVoice(voices: SpeechSynthesisVoice[], language: Language): boolean {
  const prefix = language;
  return voices.some((voice) => voice.lang.toLowerCase().replaceAll('_', '-').startsWith(prefix));
}

export function useVoices(): { voices: SpeechSynthesisVoice[]; ready: boolean } {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) {
      setReady(true);
      return;
    }
    const load = () => {
      const list = synth.getVoices();
      if (list.length > 0) {
        setVoices(list);
        setReady(true);
      }
    };
    load();
    synth.addEventListener('voiceschanged', load);
    const timer = window.setTimeout(() => setReady(true), 1200);
    return () => {
      synth.removeEventListener('voiceschanged', load);
      window.clearTimeout(timer);
    };
  }, []);

  return { voices, ready };
}

/**
 * Speak in the active language. If that language has no installed voice,
 * stay silent: the caption is the reply. An English voice reading Tamil
 * is worse than quiet.
 */
export function speak(text: string, language: Language): void {
  const synth = window.speechSynthesis;
  if (!synth || !text) return;
  const voice = synth.getVoices().find((item) => item.lang.toLowerCase().replaceAll('_', '-').startsWith(language));
  if (!voice && language !== 'en') {
    synth.cancel();
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = TAG[language];
  utterance.rate = 0.92;
  if (voice) utterance.voice = voice;
  synth.cancel();
  synth.speak(utterance);
}

export function startListening(
  language: Language,
  handlers: {
    onResult: (text: string, confidence: number) => void;
    onEnd: () => void;
    onError: (error: string) => void;
  },
): RecognitionHandle {
  const Ctor = recognitionCtor();
  if (!Ctor) {
    handlers.onError('unsupported');
    return { stop() {} };
  }
  const session = new Ctor();
  let stopped = false;
  session.lang = TAG[language];
  session.continuous = false;
  session.interimResults = false;
  session.maxAlternatives = 1;
  session.onresult = (event) => {
    if (stopped) return;
    const alternative = event.results[0]?.[0];
    if (!alternative) return;
    stopped = true;
    handlers.onResult(alternative.transcript, alternative.confidence);
  };
  session.onerror = (event) => {
    if (stopped) return;
    handlers.onError(event.error);
  };
  session.onend = () => {
    if (!stopped) handlers.onEnd();
  };
  try {
    session.start();
  } catch {
    handlers.onError('start-failed');
  }
  return {
    stop() {
      stopped = true;
      try {
        session.abort();
      } catch {
        /* already closed */
      }
    },
  };
}
