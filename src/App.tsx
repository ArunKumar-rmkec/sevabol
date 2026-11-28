import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CertCard,
  DemoBar,
  HistoryList,
  Keypad,
  LanguagePicker,
  MicButton,
  ReceiptCard,
  ReplyCard,
  UpiOverlay,
  UserLine,
} from './components';
import { initialState, isAwaitingSpeech, transition, type DialogEvent, type DialogState } from './logic/dialog';
import { UI } from './logic/replies';
import { hasVoice, recognitionSupported, speak, startListening, useVoices } from './speech';
import type { Language } from './types';

function flags() {
  const params = new URLSearchParams(window.location.search);
  return {
    demo: params.get('demo') === '1' || params.get('demo') === 'true',
    fresh: params.get('fresh') === '1',
  };
}

export function App() {
  const { demo, fresh } = useMemo(flags, []);
  const [state, setState] = useState<DialogState>(initialState);
  const [draft, setDraft] = useState('');
  const [demoFocused, setDemoFocused] = useState(false);
  const [micBlocked, setMicBlocked] = useState(false);
  const [supported, setSupported] = useState(true);
  const [micEpoch, setMicEpoch] = useState(0);
  const { voices, ready } = useVoices();

  const dispatch = useCallback((event: DialogEvent) => {
    setState((prev) => transition(prev, event));
  }, []);

  useEffect(() => {
    setSupported(recognitionSupported());
  }, []);

  useEffect(() => {
    if (fresh) return;
    try {
      const saved = localStorage.getItem('sevabol.lang');
      if (saved === 'ta' || saved === 'hi' || saved === 'en') {
        dispatch({ type: 'language', language: saved });
      }
    } catch {
      /* storage unavailable */
    }
  }, [dispatch, fresh]);

  useEffect(() => {
    const code = state.language === 'ta' ? 'ta' : state.language === 'hi' ? 'hi' : 'en';
    document.documentElement.lang = code;
  }, [state.language]);

  useEffect(() => {
    if (state.step === 'pick' || !state.speech) return;
    speak(state.speech, state.language);
  }, [state.turn, state.step, state.speech, state.language]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  useEffect(() => {
    if (!isAwaitingSpeech(state)) return;
    if (demoFocused || draft.trim()) return;
    const timer = window.setTimeout(() => dispatch({ type: 'silence' }), 8000);
    return () => window.clearTimeout(timer);
  }, [state, demoFocused, draft, dispatch]);

  useEffect(() => {
    if (!state.showUpi) return;
    const timer = window.setTimeout(() => dispatch({ type: 'upi_finished' }), 2400);
    return () => window.clearTimeout(timer);
  }, [state.showUpi, state.turn, dispatch]);

  const awaiting = isAwaitingSpeech(state);
  useEffect(() => {
    if (demo || !awaiting) return;
    let stopped = false;
    let restarts = 0;
    let current: { stop: () => void } | null = null;

    const open = () => {
      current = startListening(state.language, {
        onResult: (text, confidence) => {
          stopped = true;
          dispatch({ type: 'utterance', text, asrConfidence: confidence });
        },
        onEnd: () => {
          if (stopped || restarts > 8) return;
          restarts += 1;
          window.setTimeout(() => {
            if (!stopped) open();
          }, 200);
        },
        onError: (error) => {
          if (
            error === 'not-allowed' ||
            error === 'service-not-allowed' ||
            error === 'audio-capture' ||
            error === 'unsupported'
          ) {
            stopped = true;
            setMicBlocked(true);
          }
        },
      });
    };

    open();
    return () => {
      stopped = true;
      current?.stop();
    };
  }, [awaiting, demo, dispatch, micEpoch, state.language, state.turn]);

  function choose(language: Language) {
    try {
      localStorage.setItem('sevabol.lang', language);
    } catch {
      /* ignore */
    }
    dispatch({ type: 'language', language });
  }

  function sendDraft() {
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    dispatch({ type: 'utterance', text });
  }

  const showDemo = demo || !supported || micBlocked;
  const voiceMissing = ready && state.step !== 'pick' && !hasVoice(voices, state.language);
  const keypadKind = state.step === 'cert_number' || state.step === 'cert_confirm' ? 'cert' : 'bill';

  if (state.step === 'pick') {
    return (
      <div className="app">
        <LanguagePicker onPick={choose} />
      </div>
    );
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="dot" aria-hidden="true" />
          <h1>SevaBol</h1>
        </div>
        <button
          type="button"
          className="lang-chip"
          data-testid="change-language"
          onClick={() => dispatch({ type: 'open_picker' })}
        >
          {UI.langName[state.language]}
        </button>
      </header>

      <main className="stage">
        {state.caption ? (
          <ReplyCard
            caption={state.caption}
            language={state.language}
            voiceMissing={voiceMissing}
            onReplay={() => speak(state.speech, state.language)}
          />
        ) : null}
        <UserLine text={state.userSaid} />
        {state.showReceipt && state.receipt ? (
          <ReceiptCard receipt={state.receipt} language={state.language} />
        ) : null}
        {state.showCert && state.certView ? <CertCard cert={state.certView} /> : null}
        <HistoryList items={state.history} language={state.language} />
      </main>

      <footer className="footer">
        {state.showKeypad ? (
          <Keypad
            kind={keypadKind}
            language={state.language}
            onSubmit={(digits) => dispatch({ type: 'keypad', digits })}
          />
        ) : (
          <MicButton
            live={awaiting}
            label={UI.listening[state.language]}
            onClick={() => {
              if (showDemo) {
                document.getElementById('demo-input')?.focus();
                return;
              }
              setMicEpoch((value) => value + 1);
            }}
          />
        )}
        {showDemo ? (
          <DemoBar
            value={draft}
            language={state.language}
            onChange={setDraft}
            onFocus={() => setDemoFocused(true)}
            onBlur={() => setDemoFocused(false)}
            onSubmit={sendDraft}
          />
        ) : null}
      </footer>

      {state.showUpi && state.pendingPay ? (
        <UpiOverlay amount={state.pendingPay.amount} name={state.pendingPay.name} />
      ) : null}
    </div>
  );
}
