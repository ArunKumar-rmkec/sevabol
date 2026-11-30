import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AreaPicker } from './components/AreaPicker';
import { BillCard } from './components/BillCard';
import { CertificateCard } from './components/CertificateCard';
import { ComplaintCard } from './components/ComplaintCard';
import { HowItWorksStrip } from './components/HowItWorksStrip';
import { Keypad } from './components/Keypad';
import { LanguagePicker } from './components/LanguagePicker';
import { MicErrorBanner } from './components/MicErrorBanner';
import { ReceiptCard } from './components/ReceiptCard';
import { UpiModal } from './components/UpiModal';
import {
  createInitialState,
  handleSilence,
  repromptForStep,
  stepDialog,
  submitKeypadDigits,
} from './core/dialog';
import { detectIntent, detectSpokenLang } from './core/intent';
import { extractDigits } from './core/numbers';
import {
  formatHistoryItem,
  formatHistoryTimestamp,
  mapRecognitionError,
  STRINGS,
} from './core/strings';
import type {
  DialogState,
  DialogUI,
  HistoryItem,
  Lang,
  MicErrorCode,
  ReceiptInfo,
} from './core/types';
import { playListenBeep } from './speech/audio';
import { isSpeechRecognitionSupported, startListening } from './speech/stt';
import {
  isVoiceAvailableForLang,
  speakForReply,
  speakText,
  stopSpeaking,
  subscribeVoicesChanged,
} from './speech/tts';

const SILENCE_TIMEOUT_MS = 8000;
const HISTORY_STORAGE_KEY = 'sevabol_history_v1';
const PAID_STORAGE_KEY = 'sevabol_paid_v1';
const HANDS_FREE_STORAGE_KEY = 'sevabol_hands_free_v1';
const LANG_STORAGE_KEY = 'sevabol_lang_v1';
const LARGE_TEXT_STORAGE_KEY = 'sevabol_large_text_v1';

function loadLargeText(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(LARGE_TEXT_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function loadSavedLang(): Lang | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (raw === 'ta' || raw === 'hi' || raw === 'en') return raw;
    return null;
  } catch {
    return null;
  }
}

function saveLang(lang: Lang): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
}

function loadStoredArray<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function saveStoredArray<T>(key: string, value: T[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

function removeStoredKey(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

function loadHandsFree(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(HANDS_FREE_STORAGE_KEY);
    if (raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function App() {
  const isDemoMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('demo') === '1';
  }, []);

  const initialSavedLang = useMemo(() => loadSavedLang(), []);
  const [selectedLang, setSelectedLang] = useState<Lang | null>(initialSavedLang);
  const [handsFree, setHandsFree] = useState<boolean>(() => loadHandsFree());
  const [largeText, setLargeText] = useState<boolean>(() => loadLargeText());
  const [dialogState, setDialogState] = useState<DialogState>(() => {
    if (isDemoMode) {
      removeStoredKey(PAID_STORAGE_KEY);
    }
    return {
      ...createInitialState(initialSavedLang ?? 'en'),
      history: loadStoredArray<HistoryItem>(HISTORY_STORAGE_KEY),
      paidConsumerNumbers: isDemoMode ? [] : loadStoredArray<string>(PAID_STORAGE_KEY),
    };
  });
  const [dialogUI, setDialogUI] = useState<DialogUI>({ showKeypad: false });
  const [reply, setReply] = useState(() =>
    initialSavedLang ? STRINGS[initialSavedLang].greeting : '',
  );
  const [userSaid, setUserSaid] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceAvailable, setVoiceAvailable] = useState(true);
  const [demoText, setDemoText] = useState('');
  const [micError, setMicError] = useState<MicErrorCode | null>(() =>
    initialSavedLang && !isDemoMode && !isSpeechRecognitionSupported()
      ? 'unsupported'
      : null,
  );
  const [upiPendingReceipt, setUpiPendingReceipt] = useState<ReceiptInfo | null>(null);
  const [pendingSuccessReply, setPendingSuccessReply] = useState<{
    text: string;
    lang: Lang;
  } | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptInfo | null>(null);
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState(false);
  const [engineTrace, setEngineTrace] = useState<{
    intent: string;
    digits: string;
  }>({ intent: '—', digits: '' });

  const stopListeningRef = useRef<(() => void) | null>(null);
  const cancelSpeechRef = useRef<(() => void) | null>(null);
  const cancelBeepRef = useRef<(() => void) | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const isSpeakingRef = useRef(false);
  const isListeningRef = useRef(false);
  const consecutiveSilenceRef = useRef(0);
  const expectsAnswerRef = useRef(true);
  const spokenUnsupportedRef = useRef(false);
  const firstSpeakCheckedRef = useRef(false);

  const stateRef = useRef(dialogState);
  stateRef.current = dialogState;
  const handsFreeRef = useRef(handsFree);
  handsFreeRef.current = handsFree;
  const upiPendingRef = useRef(upiPendingReceipt);
  upiPendingRef.current = upiPendingReceipt;
  const micErrorRef = useRef(micError);
  micErrorRef.current = micError;

  const activeLang: Lang = selectedLang ?? dialogState.lang;
  const activeLangRef = useRef(activeLang);
  activeLangRef.current = activeLang;

  const sttSupported = isSpeechRecognitionSupported();

  useEffect(() => {
    if (dialogState.history.length === 0) {
      removeStoredKey(HISTORY_STORAGE_KEY);
    } else {
      saveStoredArray(HISTORY_STORAGE_KEY, dialogState.history);
    }
  }, [dialogState.history]);

  useEffect(() => {
    if (dialogState.paidConsumerNumbers.length === 0) {
      removeStoredKey(PAID_STORAGE_KEY);
    } else {
      saveStoredArray(PAID_STORAGE_KEY, dialogState.paidConsumerNumbers);
    }
  }, [dialogState.paidConsumerNumbers]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(HANDS_FREE_STORAGE_KEY, String(handsFree));
    } catch {
      // Ignore storage errors
    }
  }, [handsFree]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(LARGE_TEXT_STORAGE_KEY, String(largeText));
    } catch {
      // Ignore storage errors
    }
  }, [largeText]);

  useEffect(() => {
    const checkVoice = () => {
      setVoiceAvailable(isVoiceAvailableForLang(activeLang));
    };
    checkVoice();
    return subscribeVoicesChanged(checkVoice);
  }, [activeLang]);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const stopAllSpeechAndPending = useCallback(() => {
    cancelBeepRef.current?.();
    cancelBeepRef.current = null;
    cancelSpeechRef.current?.();
    cancelSpeechRef.current = null;
    stopSpeaking();
    isSpeakingRef.current = false;
    setIsSpeaking(false);
  }, []);

  const stopActiveListening = useCallback(() => {
    clearSilenceTimer();
    cancelBeepRef.current?.();
    cancelBeepRef.current = null;
    stopListeningRef.current?.();
    stopListeningRef.current = null;
    isListeningRef.current = false;
    setIsListening(false);
  }, [clearSilenceTimer]);

  useEffect(() => {
    return () => {
      clearSilenceTimer();
      stopActiveListening();
      stopAllSpeechAndPending();
    };
  }, [clearSilenceTimer, stopActiveListening, stopAllSpeechAndPending]);

  const speakReplyRef = useRef<
    (text: string, lang: Lang, expectsAnswer?: boolean, spokenOverride?: string) => void
  >(() => {});
  const processUtteranceRef = useRef<(utterance: string) => void>(() => {});

  const speakErrorOnce = useCallback((code: MicErrorCode, lang: Lang) => {
    const speech = STRINGS[lang].micErrors[code].speech;
    if (!speech) return;
    speakText(speech, lang, {
      onStart: () => {
        isSpeakingRef.current = true;
        setIsSpeaking(true);
      },
      onEnd: () => {
        isSpeakingRef.current = false;
        setIsSpeaking(false);
      },
    });
  }, []);

  const handleSilentRound = useCallback(
    (fromNoSpeech = false) => {
      consecutiveSilenceRef.current += 1;
      const current = stateRef.current;
      const silenceResult = handleSilence(current, current.lang);
      setDialogState(silenceResult.state);

      if (fromNoSpeech) {
        setMicError('no-speech');
      }

      if (consecutiveSilenceRef.current >= 2) {
        // Stop auto-listening after 2 consecutive silent/no-speech rounds
        expectsAnswerRef.current = false;
        if (fromNoSpeech) {
          speakErrorOnce('no-speech', silenceResult.state.lang);
        }
        if (silenceResult.reply && silenceResult.state.step === 'anything_else') {
          setReply(silenceResult.reply);
        }
        return;
      }

      if (silenceResult.reply) {
        setReply(silenceResult.reply);
        const spokenText = fromNoSpeech
          ? `${STRINGS[silenceResult.state.lang].micErrors['no-speech'].speech} ${silenceResult.reply}`
          : silenceResult.reply;
        speakReplyRef.current(
          silenceResult.reply,
          silenceResult.state.lang,
          silenceResult.expectsAnswer ?? true,
          spokenText,
        );
      }
    },
    [speakErrorOnce],
  );

  const beginListening = useCallback(
    (options: { withBeep: boolean; preserveNoSpeechError?: boolean }) => {
      if (isSpeakingRef.current || isListeningRef.current || stopListeningRef.current) {
        return;
      }

      if (!isSpeechRecognitionSupported()) {
        setMicError('unsupported');
        if (!spokenUnsupportedRef.current || !options.withBeep) {
          spokenUnsupportedRef.current = true;
          speakErrorOnce('unsupported', activeLangRef.current);
        }
        return;
      }

      const startRecognitionNow = () => {
        if (
          isSpeakingRef.current ||
          isListeningRef.current ||
          stopListeningRef.current
        ) {
          return;
        }
        if (!isSpeechRecognitionSupported()) {
          setMicError('unsupported');
          if (!spokenUnsupportedRef.current || !options.withBeep) {
            spokenUnsupportedRef.current = true;
            speakErrorOnce('unsupported', activeLangRef.current);
          }
          return;
        }

        if (!(options.preserveNoSpeechError && micErrorRef.current === 'no-speech')) {
          setMicError(null);
        }
        isListeningRef.current = true;
        setIsListening(true);

        clearSilenceTimer();
        silenceTimerRef.current = window.setTimeout(() => {
          stopActiveListening();
          handleSilentRound(false);
        }, SILENCE_TIMEOUT_MS);

        stopListeningRef.current = startListening({
          lang: activeLangRef.current,
          onInterim: (interim) => {
            setUserSaid(interim);
          },
          onResult: (finalText) => {
            clearSilenceTimer();
            isListeningRef.current = false;
            setIsListening(false);
            stopListeningRef.current = null;
            consecutiveSilenceRef.current = 0;
            processUtteranceRef.current(finalText);
          },
          onError: (rawCode) => {
            clearSilenceTimer();
            isListeningRef.current = false;
            setIsListening(false);
            stopListeningRef.current = null;
            const mapped = mapRecognitionError(rawCode);
            if (mapped === 'no-speech') {
              handleSilentRound(true);
            } else {
              setMicError(mapped);
              speakErrorOnce(mapped, activeLangRef.current);
            }
          },
          onEnd: () => {
            clearSilenceTimer();
            isListeningRef.current = false;
            setIsListening(false);
            stopListeningRef.current = null;
          },
        });
      };

      if (!options.withBeep) {
        startRecognitionNow();
        return;
      }

      let cancelled = false;
      const beep = playListenBeep(150);
      cancelBeepRef.current = () => {
        cancelled = true;
        beep.cancel();
      };
      void beep.promise.then(() => {
        if (cancelled) return;
        cancelBeepRef.current = null;
        startRecognitionNow();
      });
    },
    [clearSilenceTimer, handleSilentRound, speakErrorOnce, stopActiveListening],
  );

  const speakReply = useCallback(
    (text: string, lang: Lang, expectsAnswer = true, spokenOverride?: string) => {
      if (!text) return;
      stopAllSpeechAndPending();
      stopActiveListening();
      expectsAnswerRef.current = expectsAnswer;

      const detectBlocked = !isDemoMode && !firstSpeakCheckedRef.current;
      firstSpeakCheckedRef.current = true;

      cancelSpeechRef.current = speakForReply(spokenOverride ?? text, lang, {
        detectBlocked,
        onBlocked: () => {
          cancelSpeechRef.current = null;
          isSpeakingRef.current = false;
          setIsSpeaking(false);
          setNeedsAudioUnlock(true);
        },
        onStart: () => {
          isSpeakingRef.current = true;
          setIsSpeaking(true);
        },
        onDone: () => {
          cancelSpeechRef.current = null;
          isSpeakingRef.current = false;
          setIsSpeaking(false);

          if (!isSpeechRecognitionSupported() && !isDemoMode) {
            setMicError('unsupported');
            if (!spokenUnsupportedRef.current) {
              spokenUnsupportedRef.current = true;
              speakErrorOnce('unsupported', lang);
            }
            return;
          }

          if (
            expectsAnswerRef.current &&
            handsFreeRef.current &&
            consecutiveSilenceRef.current < 2 &&
            !upiPendingRef.current
          ) {
            if (!isSpeechRecognitionSupported() && isDemoMode) {
              return;
            }
            beginListening({
              withBeep: true,
              preserveNoSpeechError: micErrorRef.current === 'no-speech',
            });
          }
        },
      });
    },
    [beginListening, isDemoMode, speakErrorOnce, stopActiveListening, stopAllSpeechAndPending],
  );

  speakReplyRef.current = speakReply;

  const applyResult = useCallback(
    (result: ReturnType<typeof stepDialog>) => {
      setDialogState(result.state);
      setDialogUI(result.ui);
      setSelectedLang(result.state.lang);
      saveLang(result.state.lang);

      if (result.ui.showUpiModal && result.ui.receiptCard) {
        stopAllSpeechAndPending();
        stopActiveListening();
        setActiveReceipt(null);
        setUpiPendingReceipt(result.ui.receiptCard);
        setPendingSuccessReply({ text: result.reply, lang: result.state.lang });
        setReply(STRINGS[result.state.lang].ui.upiProcessing);
        return;
      }

      setUpiPendingReceipt(null);
      setPendingSuccessReply(null);
      setActiveReceipt(null);

      if (result.reply) {
        setReply(result.reply);
        speakReply(result.reply, result.state.lang, result.expectsAnswer ?? true);
      }
    },
    [speakReply, stopActiveListening, stopAllSpeechAndPending],
  );

  const handleUpiComplete = useCallback(() => {
    if (!upiPendingReceipt) return;
    upiPendingRef.current = null;
    setActiveReceipt(upiPendingReceipt);
    setUpiPendingReceipt(null);
    if (pendingSuccessReply) {
      setReply(pendingSuccessReply.text);
      speakReply(pendingSuccessReply.text, pendingSuccessReply.lang, true);
      setPendingSuccessReply(null);
    }
  }, [pendingSuccessReply, speakReply, upiPendingReceipt]);

  const processUtterance = useCallback(
    (utterance: string) => {
      const cleaned = utterance.trim();
      if (!cleaned) return;
      stopActiveListening();
      stopAllSpeechAndPending();
      setNeedsAudioUnlock(false);
      consecutiveSilenceRef.current = 0;
      setMicError((prev) => (prev === 'unsupported' ? prev : null));
      setUserSaid(cleaned);
      const current = stateRef.current;
      const traceLang = detectSpokenLang(cleaned, current.lang);
      const expectingYesNo =
        current.step === 'confirm_consumer_number' ||
        current.step === 'confirm_payment' ||
        current.step === 'confirm_cert_id' ||
        current.step === 'confirm_complaint_area' ||
        current.step === 'anything_else';
      setEngineTrace({
        intent: detectIntent(cleaned, { expectingYesNo }),
        digits: extractDigits(cleaned, traceLang),
      });
      const result = stepDialog(current, cleaned, current.lang);
      applyResult(result);
    },
    [applyResult, stopActiveListening, stopAllSpeechAndPending],
  );

  processUtteranceRef.current = processUtterance;

  const handleSelectLanguage = (lang: Lang) => {
    stopActiveListening();
    stopAllSpeechAndPending();
    setNeedsAudioUnlock(false);
    firstSpeakCheckedRef.current = true;
    consecutiveSilenceRef.current = 0;
    saveLang(lang);
    const current = stateRef.current;
    const initial: DialogState = {
      ...createInitialState(lang),
      history: current.history,
      paidConsumerNumbers: current.paidConsumerNumbers,
    };
    const greeting = STRINGS[lang].greeting;
    setSelectedLang(lang);
    setDialogState(initial);
    setDialogUI({ showKeypad: false });
    setUpiPendingReceipt(null);
    setPendingSuccessReply(null);
    setActiveReceipt(null);
    setUserSaid('');
    setEngineTrace({ intent: '—', digits: '' });
    setReply(greeting);
    setMicError(!isDemoMode && !isSpeechRecognitionSupported() ? 'unsupported' : null);
    speakReply(greeting, lang, true);
  };

  const handleSwitchLanguage = (lang: Lang) => {
    stopActiveListening();
    stopAllSpeechAndPending();
    consecutiveSilenceRef.current = 0;
    saveLang(lang);
    const current = stateRef.current;
    const isFresh = current.step === 'greeting' && !userSaid;
    if (isFresh) {
      handleSelectLanguage(lang);
      return;
    }
    setSelectedLang(lang);
    if (upiPendingRef.current) {
      setDialogState((prev) => ({ ...prev, lang }));
      return;
    }
    const reprompt = repromptForStep(current, lang);
    setDialogState(reprompt.state);
    setDialogUI((prev) => ({
      ...prev,
      showKeypad: reprompt.ui.showKeypad,
      keypadLength: reprompt.ui.keypadLength ?? prev.keypadLength,
      showAreaPicker: reprompt.ui.showAreaPicker,
      showNotFoundHint: reprompt.ui.showNotFoundHint ?? prev.showNotFoundHint,
      billCard: reprompt.ui.billCard ?? prev.billCard,
    }));
    setReply(reprompt.reply);
    speakReply(reprompt.reply, lang, reprompt.expectsAnswer ?? true);
  };

  const handleOpenLanguagePicker = () => {
    stopActiveListening();
    stopAllSpeechAndPending();
    consecutiveSilenceRef.current = 0;
    setMicError(null);
    setSelectedLang(null);
  };

  const handleClearHistory = () => {
    removeStoredKey(HISTORY_STORAGE_KEY);
    removeStoredKey(PAID_STORAGE_KEY);
    setDialogState((prev) => ({
      ...prev,
      history: [],
      paidConsumerNumbers: [],
    }));
  };

  const handleResetDemo = () => {
    stopActiveListening();
    stopAllSpeechAndPending();
    consecutiveSilenceRef.current = 0;
    removeStoredKey(HISTORY_STORAGE_KEY);
    removeStoredKey(PAID_STORAGE_KEY);
    const lang = activeLangRef.current;
    const greeting = STRINGS[lang].greeting;
    setDialogState(createInitialState(lang));
    setDialogUI({ showKeypad: false });
    setUpiPendingReceipt(null);
    setPendingSuccessReply(null);
    setActiveReceipt(null);
    setUserSaid('');
    setDemoText('');
    setEngineTrace({ intent: '—', digits: '' });
    setReply(greeting);
    setMicError(!isDemoMode && !isSpeechRecognitionSupported() ? 'unsupported' : null);
    speakReply(greeting, lang, true);
  };

  const handleToggleHandsFree = () => {
    setHandsFree((prev) => {
      const next = !prev;
      if (!next) {
        cancelBeepRef.current?.();
        cancelBeepRef.current = null;
      }
      return next;
    });
  };

  const handleMicToggle = () => {
    if (isListeningRef.current) {
      stopActiveListening();
      return;
    }

    if (isSpeakingRef.current || cancelSpeechRef.current || cancelBeepRef.current) {
      stopAllSpeechAndPending();
    }

    setNeedsAudioUnlock(false);
    consecutiveSilenceRef.current = 0;
    setMicError(null);
    beginListening({ withBeep: false });
  };

  const handleDemoSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!demoText.trim()) return;
    processUtterance(demoText);
    setDemoText('');
  };

  const handleKeypadSubmit = (digits: string) => {
    stopActiveListening();
    stopAllSpeechAndPending();
    consecutiveSilenceRef.current = 0;
    setMicError((prev) => (prev === 'unsupported' ? prev : null));
    setUserSaid(digits);
    const current = stateRef.current;
    setEngineTrace({ intent: 'keypad', digits: digits.replace(/\D/g, '') });
    const result = submitKeypadDigits(current, digits, current.lang);
    applyResult(result);
  };

  const handleRetryMic = () => {
    stopAllSpeechAndPending();
    consecutiveSilenceRef.current = 0;
    setMicError(null);
    beginListening({ withBeep: false });
  };

  const handleTapToStart = () => {
    setNeedsAudioUnlock(false);
    firstSpeakCheckedRef.current = true;
    consecutiveSilenceRef.current = 0;
    speakReply(STRINGS[activeLang].greeting, activeLang, true);
  };

  useEffect(() => {
    if (initialSavedLang) {
      speakReplyRef.current(STRINGS[initialSavedLang].greeting, initialSavedLang, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (selectedLang === null) {
    return (
      <LanguagePicker
        isDemoMode={isDemoMode}
        handsFree={handsFree}
        largeText={largeText}
        onSelect={handleSelectLanguage}
      />
    );
  }

  const s = STRINGS[activeLang];
  const micState: 'idle' | 'listening' | 'speaking' | 'error' = isListening
    ? 'listening'
    : isSpeaking
      ? 'speaking'
      : micError
        ? 'error'
        : 'idle';

  const isDigitStep =
    dialogState.step === 'ask_consumer_number' || dialogState.step === 'ask_cert_id';
  const showKeypadFallback =
    dialogUI.showKeypad ||
    (isDigitStep && micError !== null && micError !== 'no-speech');
  const keypadLength =
    dialogUI.keypadLength ?? (dialogState.step === 'ask_cert_id' ? 10 : 12);
  const showTextInput =
    isDemoMode ||
    micError !== null ||
    (!sttSupported && !isDemoMode) ||
    Boolean(dialogUI.showAreaPicker);

  return (
    <main
      className={`app-shell ${largeText ? 'large-text' : ''}`}
      data-large-text={largeText ? 'true' : 'false'}
    >
      <header className="top-bar">
        <div className="top-brand">
          <span className="brand-dot" aria-hidden="true" />
          <div>
            <h1 className="top-title">SevaBol</h1>
            <p className="top-subtitle">{s.ui.subtitle}</p>
          </div>
        </div>

        <div className="top-controls">
          <div className="top-actions">
            {isDemoMode && (
              <button
                type="button"
                data-testid="reset-demo"
                className="reset-demo-btn"
                onClick={handleResetDemo}
                aria-label={s.ui.resetDemo}
                title={s.ui.resetDemo}
              >
                {s.ui.resetDemo}
              </button>
            )}

            <button
              type="button"
              data-testid="large-text-toggle"
              className={`a11y-toggle ${largeText ? 'a11y-toggle-on' : ''}`}
              onClick={() => setLargeText((prev) => !prev)}
              aria-pressed={largeText}
              aria-label={largeText ? s.ui.largeTextOn : s.ui.largeTextOff}
              title={largeText ? s.ui.largeTextOn : s.ui.largeTextOff}
            >
              <span aria-hidden="true">A+</span>
            </button>

            <button
              type="button"
              data-testid="hands-free-toggle"
              className={`hf-toggle ${handsFree ? 'hf-toggle-on' : 'hf-toggle-off'}`}
              onClick={handleToggleHandsFree}
              aria-pressed={handsFree}
              aria-label={handsFree ? s.ui.handsFreeOn : s.ui.handsFreeOff}
              title={handsFree ? s.ui.handsFreeOn : s.ui.handsFreeOff}
            >
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                {handsFree ? (
                  <>
                    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  </>
                ) : (
                  <>
                    <line x1="2" y1="2" x2="22" y2="22" />
                    <path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2" />
                    <path d="M5 10v2a7 7 0 0 0 12 5" />
                    <path d="M15 9.34V5a3 3 0 0 0-5.68-1.33" />
                  </>
                )}
              </svg>
              <span className="hf-toggle-label">{s.ui.handsFreeLabel}</span>
            </button>
          </div>

          <div className="lang-pills" role="group" aria-label={s.ui.changeLang}>
            {(['ta', 'hi', 'en'] as Lang[]).map((code) => (
              <button
                key={code}
                type="button"
                data-testid={`lang-${code}`}
                className={`lang-pill ${activeLang === code ? 'lang-pill-active' : ''}`}
                aria-pressed={activeLang === code}
                aria-label={`${s.ui.changeLang}: ${STRINGS[code].nativeName}`}
                onClick={() => handleSwitchLanguage(code)}
              >
                {code === 'ta' ? 'தமிழ்' : code === 'hi' ? 'हिन्दी' : 'EN'}
              </button>
            ))}
            <button
              type="button"
              data-testid="change-language"
              className="lang-pill lang-picker-btn"
              onClick={handleOpenLanguagePicker}
              aria-label={s.ui.pickerButton}
              title={s.ui.pickerButton}
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {!voiceAvailable && (
        <div className="voice-banner" role="status">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <line x1="23" y1="9" x2="17" y2="15" />
            <line x1="17" y1="9" x2="23" y2="15" />
          </svg>
          <span>{s.ui.voiceUnavailable}</span>
        </div>
      )}

      <section className="captions-area">
        <div className="caption-card reply-card" aria-live="polite">
          <div className="caption-header">
            <span className="caption-label">{s.ui.sevaBol}</span>
            <button
              type="button"
              className={`replay-btn ${isSpeaking ? 'replay-btn-active' : ''}`}
              aria-label={s.ui.replay}
              title={s.ui.replay}
              onClick={() => speakReply(reply, activeLang, expectsAnswerRef.current)}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            </button>
          </div>
          <p className="caption-text reply-text" data-testid="reply">
            {reply}
          </p>
        </div>

        <div className="caption-card user-card">
          <span className="caption-label">{s.ui.youSaid}</span>
          <p className="caption-text user-text" data-testid="user-said">
            {userSaid}
          </p>
        </div>

        {isDemoMode && (
          <div className="engine-trace" data-testid="engine-trace" aria-live="off">
            <span>
              intent: <strong>{engineTrace.intent}</strong>
            </span>
            <span aria-hidden="true">•</span>
            <span>
              digits: <strong>{engineTrace.digits || '—'}</strong>
            </span>
            <span aria-hidden="true">•</span>
            <span>
              state: <strong>{dialogState.step}</strong>
            </span>
          </div>
        )}
      </section>

      {dialogUI.billCard && !upiPendingReceipt && !activeReceipt && (
        <BillCard bill={dialogUI.billCard} lang={activeLang} />
      )}

      {upiPendingReceipt && (
        <UpiModal
          receipt={upiPendingReceipt}
          lang={activeLang}
          onComplete={handleUpiComplete}
        />
      )}

      {activeReceipt && <ReceiptCard receipt={activeReceipt} lang={activeLang} />}

      {dialogUI.certificateCard && (
        <CertificateCard cert={dialogUI.certificateCard} lang={activeLang} />
      )}

      {dialogUI.complaintCard && (
        <ComplaintCard complaint={dialogUI.complaintCard} lang={activeLang} />
      )}

      {micError && (
        <MicErrorBanner errorCode={micError} lang={activeLang} onRetry={handleRetryMic} />
      )}

      {dialogUI.showAreaPicker && (
        <AreaPicker lang={activeLang} onSelect={processUtterance} />
      )}

      {showKeypadFallback && (
        <Keypad
          lang={activeLang}
          maxLength={keypadLength}
          onSubmit={handleKeypadSubmit}
        />
      )}

      {showTextInput && (
        <form className="demo-bar" onSubmit={handleDemoSubmit}>
          <input
            type="text"
            className="demo-input"
            data-testid="demo-input"
            value={demoText}
            onChange={(e) => setDemoText(e.target.value)}
            placeholder={s.ui.demoPlaceholder}
            aria-label={s.ui.demoPlaceholder}
          />
          <button
            type="submit"
            className="demo-send"
            data-testid="demo-send"
            aria-label={s.ui.demoSend}
          >
            {s.ui.demoSend}
          </button>
        </form>
      )}

      {isDemoMode && (
        <HowItWorksStrip
          lang={activeLang}
          showSampleHint={Boolean(dialogUI.showNotFoundHint)}
          onSelectSample={processUtterance}
        />
      )}

      {!isDemoMode && needsAudioUnlock && (
        <button
          type="button"
          className="tap-to-start-btn"
          data-testid="tap-to-start"
          aria-label={s.ui.tapToStart}
          onClick={handleTapToStart}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </svg>
          <span>{s.ui.tapToStart}</span>
        </button>
      )}

      <section className="mic-dock">
        <button
          type="button"
          data-testid="mic-button"
          data-state={micState}
          className={`mic-btn ${isListening ? 'mic-btn-listening' : ''} ${
            isSpeaking && !isListening ? 'mic-btn-speaking' : ''
          } ${micState === 'error' ? 'mic-btn-error' : ''}`}
          onClick={handleMicToggle}
          aria-pressed={isListening}
          aria-label={
            isListening
              ? s.ui.listening
              : isSpeaking
                ? s.ui.speaking
                : s.ui.tapToSpeak
          }
        >
          <span className="mic-ring" aria-hidden="true" />
          <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="22" />
          </svg>
        </button>
        <p className="mic-hint" role="status" aria-live="polite" data-testid="mic-status">
          {isListening
            ? s.ui.listening
            : isSpeaking
              ? s.ui.speaking
              : s.ui.tapToSpeak}
        </p>
      </section>

      {dialogState.history.length > 0 && (
        <section
          className="card history-card"
          data-testid="history"
          aria-label={s.ui.historyTitle}
        >
          <div className="history-header">
            <span className="card-kicker">{s.ui.historyTitle}</span>
            <button
              type="button"
              className="history-clear-btn"
              aria-label={s.ui.clearHistory}
              onClick={handleClearHistory}
            >
              {s.ui.clearHistory}
            </button>
          </div>
          <ul className="history-list">
            {dialogState.history.map((item) => (
              <li key={item.id} className="history-item">
                <span>{formatHistoryItem(item, activeLang)}</span>
                <span className="history-tag">
                  {formatHistoryTimestamp(item.timestamp, activeLang)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

export default App;
