import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  bcp47ToLang,
  detectLanguageChoice,
  resolvePickerRecognitionBcp47,
  rotatePickerRecognitionBcp47,
} from '../core/langDetect';
import { mapRecognitionError } from '../core/strings';
import type { Lang, MicErrorCode } from '../core/types';
import { playListenBeep } from '../speech/audio';
import { isSpeechRecognitionSupported, startListening } from '../speech/stt';
import { speakMultilingualPrompt } from '../speech/tts';
import { MicErrorBanner } from './MicErrorBanner';

interface LanguagePickerProps {
  isDemoMode: boolean;
  handsFree: boolean;
  largeText?: boolean;
  onSelect: (lang: Lang) => void;
}

const PICKER_SILENCE_MS = 8000;

const LANGUAGES: Array<{
  code: Lang;
  native: string;
  english: string;
  sample: string;
  badge: string;
}> = [
  {
    code: 'ta',
    native: 'தமிழ்',
    english: 'Tamil',
    sample: 'வணக்கம்! குரலில் சேவை பெற தட்டவும்',
    badge: 'அ',
  },
  {
    code: 'hi',
    native: 'हिन्दी',
    english: 'Hindi',
    sample: 'नमस्ते! आवाज़ से सेवा के लिए दबाएं',
    badge: 'अ',
  },
  {
    code: 'en',
    native: 'English',
    english: 'English',
    sample: 'Tap to use SevaBol in English',
    badge: 'A',
  },
];

export function LanguagePicker({
  isDemoMode,
  handsFree,
  largeText = false,
  onSelect,
}: LanguagePickerProps) {
  const [voicePhase, setVoicePhase] = useState<'idle' | 'speaking' | 'listening'>('idle');
  const [heardText, setHeardText] = useState('');
  const [demoText, setDemoText] = useState('');
  const [demoHint, setDemoHint] = useState('');
  const [pickerError, setPickerError] = useState<MicErrorCode | null>(null);
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  const attemptRef = useRef(0);
  const disposedRef = useRef(false);
  const firstSpeakCheckedRef = useRef(false);
  const cancelSpeechRef = useRef<(() => void) | null>(null);
  const cancelBeepRef = useRef<(() => void) | null>(null);
  const stopListenRef = useRef<(() => void) | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const cleanupVoice = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    cancelBeepRef.current?.();
    cancelBeepRef.current = null;
    cancelSpeechRef.current?.();
    cancelSpeechRef.current = null;
    stopListenRef.current?.();
    stopListenRef.current = null;
  }, []);

  const chooseLanguage = useCallback(
    (lang: Lang) => {
      disposedRef.current = true;
      cleanupVoice();
      setVoicePhase('idle');
      onSelectRef.current(lang);
    },
    [cleanupVoice],
  );

  const startPromptRound = useCallback(() => {
    if (disposedRef.current) return;

    const detectBlocked = !isDemoMode && !firstSpeakCheckedRef.current;
    firstSpeakCheckedRef.current = true;

    cancelSpeechRef.current = speakMultilingualPrompt({
      detectBlocked,
      onBlocked: () => {
        cancelSpeechRef.current = null;
        if (!disposedRef.current) {
          setVoicePhase('idle');
          setNeedsAudioUnlock(true);
        }
      },
      onStart: () => {
        if (!disposedRef.current) {
          setVoicePhase('speaking');
        }
      },
      onDone: () => {
        cancelSpeechRef.current = null;
        if (disposedRef.current) return;

        if (!isSpeechRecognitionSupported()) {
          setVoicePhase('idle');
          if (!isDemoMode) {
            setPickerError('unsupported');
          }
          return;
        }

        let beepCancelled = false;
        const beep = playListenBeep(150);
        cancelBeepRef.current = () => {
          beepCancelled = true;
          beep.cancel();
        };

        void beep.promise.then(() => {
          if (beepCancelled || disposedRef.current) return;
          cancelBeepRef.current = null;

          if (!isSpeechRecognitionSupported()) {
            setVoicePhase('idle');
            return;
          }

          setVoicePhase('listening');
          let roundSettled = false;

          const retryOrLeave = () => {
            if (roundSettled || disposedRef.current) return;
            roundSettled = true;
            if (silenceTimerRef.current !== null) {
              window.clearTimeout(silenceTimerRef.current);
              silenceTimerRef.current = null;
            }
            stopListenRef.current?.();
            stopListenRef.current = null;
            setVoicePhase('idle');

            if (attemptRef.current === 0) {
              attemptRef.current = 1;
              startPromptRound();
            }
          };

          silenceTimerRef.current = window.setTimeout(retryOrLeave, PICKER_SILENCE_MS);

          let savedLang: string | null = null;
          try {
            savedLang = window.localStorage.getItem('sevabol_lang_v1');
          } catch {
            savedLang = null;
          }
          const navLang = typeof navigator !== 'undefined' ? navigator.language : null;
          const initialBcp47 = resolvePickerRecognitionBcp47(savedLang, navLang);
          const activeBcp47 =
            attemptRef.current === 0
              ? initialBcp47
              : rotatePickerRecognitionBcp47(initialBcp47);

          stopListenRef.current = startListening({
            lang: bcp47ToLang(activeBcp47),
            bcp47: activeBcp47,
            onInterim: (interim) => {
              if (!disposedRef.current) setHeardText(interim);
            },
            onResult: (transcript) => {
              if (roundSettled || disposedRef.current) return;
              roundSettled = true;
              if (silenceTimerRef.current !== null) {
                window.clearTimeout(silenceTimerRef.current);
                silenceTimerRef.current = null;
              }
              stopListenRef.current = null;
              setHeardText(transcript);

              const matched = detectLanguageChoice(transcript);
              if (matched) {
                chooseLanguage(matched);
                return;
              }

              setVoicePhase('idle');
              if (attemptRef.current === 0) {
                attemptRef.current = 1;
                startPromptRound();
              }
            },
            onError: (code) => {
              if (roundSettled || disposedRef.current) return;
              roundSettled = true;
              if (silenceTimerRef.current !== null) {
                window.clearTimeout(silenceTimerRef.current);
                silenceTimerRef.current = null;
              }
              stopListenRef.current = null;
              setVoicePhase('idle');

              if (code === 'not-supported') {
                setPickerError('unsupported');
                return;
              }
              const mapped = mapRecognitionError(code);
              if (mapped === 'no-speech') {
                if (attemptRef.current === 0) {
                  attemptRef.current = 1;
                  startPromptRound();
                } else {
                  setPickerError('no-speech');
                }
                return;
              }
              setPickerError(mapped);
            },
            onEnd: () => {
              if (!disposedRef.current && !roundSettled) {
                setVoicePhase('idle');
              }
              stopListenRef.current = null;
            },
          });
        });
      },
    });
  }, [chooseLanguage, isDemoMode]);

  useEffect(() => {
    disposedRef.current = false;
    attemptRef.current = 0;

    if (!handsFree) {
      return () => {
        disposedRef.current = true;
        cleanupVoice();
      };
    }

    const sttOk = isSpeechRecognitionSupported();
    if (!sttOk && !isDemoMode) {
      setPickerError('unsupported');
    }

    startPromptRound();

    return () => {
      disposedRef.current = true;
      cleanupVoice();
    };
  }, [cleanupVoice, handsFree, isDemoMode, retryToken, startPromptRound]);

  const handleTapToStart = () => {
    setNeedsAudioUnlock(false);
    firstSpeakCheckedRef.current = true;
    startPromptRound();
  };

  const handleDemoSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = demoText.trim();
    if (!cleaned) return;
    const matched = detectLanguageChoice(cleaned);
    if (matched) {
      setDemoText('');
      setDemoHint('');
      chooseLanguage(matched);
      return;
    }
    setDemoHint('தமிழ் / हिन्दी / English');
  };

  return (
    <main className={`app-shell picker-shell ${largeText ? 'large-text' : ''}`}>
      <header className="brand-header">
        <div className="brand-logo" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="22" />
          </svg>
        </div>
        <div>
          <h1 className="brand-title">SevaBol</h1>
          <p className="brand-subtitle">தமிழ் • हिन्दी • English</p>
        </div>
      </header>

      <section className="picker-prompt" aria-label="Choose your language">
        <p className="picker-heading">மொழியைத் தேர்ந்தெடுக்கவும் • भाषा चुनें • Choose Language</p>

        {voicePhase !== 'idle' && (
          <div
            className={`picker-voice-pill ${
              voicePhase === 'listening' ? 'picker-voice-listening' : 'picker-voice-speaking'
            }`}
            data-testid="picker-voice-status"
            role="status"
            aria-live="polite"
          >
            <span className="picker-voice-dot" aria-hidden="true" />
            <span>
              {voicePhase === 'listening'
                ? 'Listening… தமிழ் / हिन्दी / English'
                : 'தமிழ் • हिन्दी • English…'}
            </span>
          </div>
        )}

        {heardText && (
          <p className="picker-heard" data-testid="picker-heard">
            {heardText}
          </p>
        )}

        {!isDemoMode && needsAudioUnlock && (
          <button
            type="button"
            className="tap-to-start-btn"
            data-testid="tap-to-start"
            aria-label="தொடங்க தட்டவும் / शुरू करने के लिए छुएं / Tap to start"
            onClick={handleTapToStart}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
            <span>தொடங்க தட்டவும் • शुरू करने के लिए छुएं • Tap to start</span>
          </button>
        )}

        {pickerError && (
          <MicErrorBanner
            errorCode={pickerError}
            lang="en"
            onRetry={() => {
              setPickerError(null);
              setRetryToken((n) => n + 1);
            }}
          />
        )}

        <div className="lang-grid">
          {LANGUAGES.map((item) => (
            <button
              key={item.code}
              type="button"
              data-testid={`lang-${item.code}`}
              className="lang-card"
              aria-label={`${item.native} (${item.english})`}
              onClick={() => chooseLanguage(item.code)}
            >
              <span className="lang-icon" aria-hidden="true">
                {item.badge}
              </span>
              <span className="lang-meta">
                <span className="lang-native">{item.native}</span>
                <span className="lang-sample">{item.sample}</span>
              </span>
              <span className="lang-arrow" aria-hidden="true">
                →
              </span>
            </button>
          ))}
        </div>
      </section>

      {(isDemoMode || pickerError !== null) && (
        <div className="picker-demo-wrap">
          <form className="demo-bar" onSubmit={handleDemoSubmit}>
            <input
              type="text"
              className="demo-input"
              data-testid="demo-input"
              value={demoText}
              onChange={(e) => setDemoText(e.target.value)}
              placeholder="தமிழ், हिन्दी, or English…"
              aria-label="Type your language choice"
            />
            <button
              type="submit"
              className="demo-send"
              data-testid="demo-send"
              aria-label="Go"
            >
              Go
            </button>
          </form>
          {demoHint && <p className="picker-demo-hint">{demoHint}</p>}
        </div>
      )}
    </main>
  );
}
