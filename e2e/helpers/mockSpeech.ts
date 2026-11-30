import type { Page } from '@playwright/test';

export type ScriptedSpeechStep =
  | { type: 'result'; transcript: string; delayMs?: number }
  | { type: 'error'; error: string; delayMs?: number };

export interface InstallSpeechMockOptions {
  supported?: boolean;
  speakDurationMs?: number;
  failFirstSpeak?: boolean;
  script?: ScriptedSpeechStep[];
}

export async function installSpeechMock(
  page: Page,
  options: InstallSpeechMockOptions = {},
): Promise<void> {
  const {
    supported = true,
    speakDurationMs = 200,
    failFirstSpeak = false,
    script = [],
  } = options;

  await page.addInitScript(
    ({
      supported: isSupported,
      speakDurationMs: speakMs,
      failFirstSpeak: blockFirst,
      script: initialScript,
    }) => {
      type RecInstance = {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: unknown) => void) | null;
        onerror: ((e: unknown) => void) | null;
        onend: (() => void) | null;
        _stopped: boolean;
        start: () => void;
        stop: () => void;
        abort: () => void;
      };

      let activeRec: RecInstance | null = null;
      let activeUtteranceToken = 0;
      let shouldBlockNextSpeak = blockFirst;

      const state = {
        startCount: 0,
        startedLangs: [] as string[],
        spoken: [] as Array<{ text: string; lang: string }>,
        scriptQueue: [...initialScript],
        queueResult(transcript: string, delayMs = 40) {
          this.scriptQueue.push({ type: 'result', transcript, delayMs });
        },
        queueError(error: string, delayMs = 40) {
          this.scriptQueue.push({ type: 'error', error, delayMs });
        },
        emitResult(transcript: string) {
          if (!activeRec || activeRec._stopped) return false;
          const rec = activeRec;
          activeRec = null;
          rec.onresult?.({
            resultIndex: 0,
            results: {
              length: 1,
              0: {
                isFinal: true,
                length: 1,
                0: { transcript, confidence: 0.99 },
              },
            },
          });
          rec.onend?.();
          return true;
        },
        emitError(error: string) {
          if (!activeRec || activeRec._stopped) return false;
          const rec = activeRec;
          activeRec = null;
          rec.onerror?.({ error });
          rec.onend?.();
          return true;
        },
      };

      (window as unknown as Record<string, unknown>).__mockSpeech = state;

      // Stub speechSynthesis deterministically
      const fakeVoices = [
        { name: 'Tamil IN', lang: 'ta-IN', localService: true, default: false, voiceURI: 'ta-IN' },
        { name: 'Hindi IN', lang: 'hi-IN', localService: true, default: false, voiceURI: 'hi-IN' },
        { name: 'English IN', lang: 'en-IN', localService: true, default: true, voiceURI: 'en-IN' },
      ];

      const synthMock = {
        speaking: false,
        pending: false,
        paused: false,
        getVoices: () => fakeVoices,
        addEventListener: () => {},
        removeEventListener: () => {},
        cancel: () => {
          activeUtteranceToken += 1;
          synthMock.speaking = false;
        },
        speak: (utterance: {
          text?: string;
          lang?: string;
          onstart?: () => void;
          onend?: () => void;
          onerror?: () => void;
        }) => {
          const token = ++activeUtteranceToken;
          state.spoken.push({
            text: utterance.text ?? '',
            lang: utterance.lang ?? '',
          });
          if (shouldBlockNextSpeak) {
            shouldBlockNextSpeak = false;
            synthMock.speaking = false;
            window.setTimeout(() => {
              if (token !== activeUtteranceToken) return;
              utterance.onerror?.();
            }, 0);
            return;
          }
          synthMock.speaking = true;
          window.setTimeout(() => {
            if (token !== activeUtteranceToken) return;
            utterance.onstart?.();
          }, 10);
          window.setTimeout(() => {
            if (token !== activeUtteranceToken) return;
            synthMock.speaking = false;
            utterance.onend?.();
          }, speakMs);
        },
      };

      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        writable: true,
        value: synthMock,
      });

      Object.defineProperty(window, 'SpeechSynthesisUtterance', {
        configurable: true,
        writable: true,
        value: class MockSpeechSynthesisUtterance {
          text: string;
          lang = 'en-IN';
          voice: unknown = null;
          rate = 1;
          onstart: (() => void) | null = null;
          onend: (() => void) | null = null;
          onerror: (() => void) | null = null;
          constructor(text = '') {
            this.text = text;
          }
        },
      });

      if (!isSupported) {
        try {
          delete (window as unknown as Record<string, unknown>).SpeechRecognition;
          delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
        } catch {
          // Ignore delete failures
        }
        Object.defineProperty(window, 'SpeechRecognition', {
          configurable: true,
          writable: true,
          value: undefined,
        });
        Object.defineProperty(window, 'webkitSpeechRecognition', {
          configurable: true,
          writable: true,
          value: undefined,
        });
        return;
      }

      class FakeSpeechRecognition implements RecInstance {
        lang = 'en-IN';
        continuous = false;
        interimResults = true;
        maxAlternatives = 1;
        onresult: ((e: unknown) => void) | null = null;
        onerror: ((e: unknown) => void) | null = null;
        onend: (() => void) | null = null;
        _stopped = false;

        start() {
          this._stopped = false;
          activeRec = this;
          state.startCount += 1;
          state.startedLangs.push(this.lang);

          const next = state.scriptQueue.shift();
          if (next) {
            const delay = next.delayMs ?? 40;
            window.setTimeout(() => {
              if (this._stopped || activeRec !== this) return;
              if (next.type === 'result') {
                state.emitResult(next.transcript);
              } else {
                state.emitError(next.error);
              }
            }, delay);
          }
        }

        stop() {
          if (this._stopped) return;
          this._stopped = true;
          if (activeRec === this) {
            activeRec = null;
          }
          this.onend?.();
        }

        abort() {
          this.stop();
        }
      }

      Object.defineProperty(window, 'SpeechRecognition', {
        configurable: true,
        writable: true,
        value: FakeSpeechRecognition,
      });
      Object.defineProperty(window, 'webkitSpeechRecognition', {
        configurable: true,
        writable: true,
        value: FakeSpeechRecognition,
      });
    },
    { supported, speakDurationMs, failFirstSpeak, script },
  );
}
