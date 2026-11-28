import { useEffect, useState } from 'react';
import type { CertView, HistoryEntry, Receipt } from './logic/dialog';
import { groupDigits } from './logic/numbers';
import { UI } from './logic/replies';
import type { Language } from './types';

export function LanguagePicker({ onPick }: { onPick: (language: Language) => void }) {
  return (
    <main className="picker">
      <div className="picker-mark" aria-hidden="true">
        <MicIcon />
      </div>
      <h1>SevaBol</h1>
      <div className="pick-list">
        <button type="button" data-testid="language-ta" onClick={() => onPick('ta')}>
          <span className="glyph" aria-hidden="true">த</span>
          <span>தமிழ்</span>
        </button>
        <button type="button" data-testid="language-hi" onClick={() => onPick('hi')}>
          <span className="glyph" aria-hidden="true">हि</span>
          <span>हिंदी</span>
        </button>
        <button type="button" data-testid="language-en" onClick={() => onPick('en')}>
          <span className="glyph" aria-hidden="true">A</span>
          <span>English</span>
        </button>
      </div>
    </main>
  );
}

export function ReplyCard({
  caption,
  language,
  voiceMissing,
  onReplay,
}: {
  caption: string;
  language: Language;
  voiceMissing: boolean;
  onReplay: () => void;
}) {
  const voiceLabel = language === 'ta' ? 'குரல் இல்லை' : language === 'hi' ? 'आवाज़ नहीं' : 'No voice';
  const replayLabel = language === 'ta' ? 'மீண்டும்' : language === 'hi' ? 'फिर से' : 'Replay';
  return (
    <article className="reply" data-testid="reply" lang={language === 'ta' ? 'ta' : language === 'hi' ? 'hi' : 'en'}>
      <div className="reply-tools">
        {voiceMissing ? (
          <span className="voice-missing" data-testid="voice-missing" aria-label={voiceLabel} title={voiceLabel}>
            <SpeakerOff />
            <span className="voice-script" aria-hidden="true">
              {language === 'ta' ? 'த' : language === 'hi' ? 'हि' : 'A'}
            </span>
          </span>
        ) : null}
        <button type="button" className="icon-btn" data-testid="replay" onClick={onReplay} aria-label={replayLabel}>
          <SpeakerIcon />
        </button>
      </div>
      <p data-testid="caption">{caption}</p>
    </article>
  );
}

export function UserLine({ text }: { text: string }) {
  if (!text) return null;
  return (
    <p className="user-said" data-testid="user-said">
      <MicIcon />
      <span>{text}</span>
    </p>
  );
}

export function ReceiptCard({ receipt, language }: { receipt: Receipt; language: Language }) {
  return (
    <article className="receipt" data-testid="receipt">
      <div className="receipt-top">
        <CheckIcon />
        <p>TANGEDCO</p>
      </div>
      <p className="amount">₹{receipt.amount}</p>
      <p className="who">{receipt.name}</p>
      <p className="mono">{groupDigits(receipt.consumerNumber)}</p>
      <p className="mono ref">{receipt.reference}</p>
      <p className="sms">
        <SmsIcon />
        {UI.sms[language]}
      </p>
    </article>
  );
}

export function CertCard({ cert }: { cert: CertView }) {
  return (
    <article className={`cert ${cert.tone}`} data-testid="certificate">
      <p className="cert-title">{cert.title}</p>
      <p className="cert-status">{cert.status}</p>
      <p className="who">{cert.holder}</p>
      <p className="mono">{cert.id}</p>
    </article>
  );
}

export function HistoryList({ items, language }: { items: HistoryEntry[]; language: Language }) {
  if (items.length === 0) return null;
  const visible = [...items].reverse().slice(0, 5);
  return (
    <section className="history" data-testid="history">
      <h2>{UI.history[language]}</h2>
      <ul>
        {visible.map((item) => (
          <li key={item.id} data-kind={item.kind}>
            {item.text}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function MicButton({ live, label, onClick }: { live: boolean; label: string; onClick: () => void }) {
  return (
    <div className="mic-wrap">
      <button
        type="button"
        className={live ? 'mic live' : 'mic'}
        data-testid="mic"
        data-listening={live ? 'true' : 'false'}
        aria-pressed={live}
        aria-label={label}
        onClick={onClick}
      >
        <MicIcon />
      </button>
      <p className="listen-label" data-testid="listen-label">
        {live ? label : ''}
      </p>
    </div>
  );
}

export function Keypad({
  kind,
  language,
  onSubmit,
}: {
  kind: 'bill' | 'cert';
  language: Language;
  onSubmit: (digits: string) => void;
}) {
  const [digits, setDigits] = useState('');
  const max = kind === 'bill' ? 12 : 10;
  const ready = kind === 'bill' ? digits.length === 12 : digits.length === 9 || digits.length === 10;

  useEffect(() => {
    setDigits('');
  }, [kind]);

  function push(digit: string) {
    setDigits((current) => (current.length >= max ? current : current + digit));
  }

  const clearLabel = language === 'ta' ? 'அழி' : language === 'hi' ? 'मिटाएँ' : 'Delete';
  const okLabel = language === 'ta' ? 'சரி' : language === 'hi' ? 'ठीक' : 'OK';

  return (
    <div className="keypad" data-testid="keypad">
      <p className="keypad-display">
        <span>{digits ? groupDigits(digits) : '—'}</span>
        <span className="count">
          {digits.length}/{max}
        </span>
      </p>
      <div className="keys">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
          <button key={digit} type="button" className="key" onClick={() => push(digit)}>
            {digit}
          </button>
        ))}
        <button type="button" className="key ghost" aria-label={clearLabel} onClick={() => setDigits((current) => current.slice(0, -1))}>
          ⌫
        </button>
        <button type="button" className="key" onClick={() => push('0')}>
          0
        </button>
        <button
          type="button"
          className="key go"
          data-testid="keypad-ok"
          aria-label={okLabel}
          disabled={!ready}
          onClick={() => onSubmit(digits)}
        >
          ✓
        </button>
      </div>
    </div>
  );
}

export function DemoBar({
  value,
  language,
  onChange,
  onFocus,
  onBlur,
  onSubmit,
}: {
  value: string;
  language: Language;
  onChange: (value: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  onSubmit: () => void;
}) {
  return (
    <form
      className="demo"
      data-testid="demo-bar"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <input
        id="demo-input"
        data-testid="demo-input"
        value={value}
        placeholder="தமிழ் · हिंदी · English"
        aria-label={UI.langName[language]}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        onChange={(event) => onChange(event.target.value)}
        onFocus={onFocus}
        onBlur={onBlur}
      />
      <button type="submit" data-testid="demo-send" aria-label={UI.send[language]}>
        <ArrowIcon />
      </button>
    </form>
  );
}

export function UpiOverlay({ amount, name }: { amount: number; name: string }) {
  return (
    <div className="upi" data-testid="upi" role="status">
      <div className="upi-card">
        <p className="upi-mark">UPI</p>
        <p className="upi-amount">₹{amount}</p>
        <p className="who">{name}</p>
        <p className="upi-to">TANGEDCO</p>
        <div className="dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  );
}

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M6 11a6 6 0 0 0 12 0M12 17v4M8 21h8" />
    </svg>
  );
}

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 10h4l5-4v12l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 7a7 7 0 0 1 0 10" />
    </svg>
  );
}

function SpeakerOff() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 10h4l5-4v12l-5-4H4zM16 10l4 4M20 10l-4 4" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l2.5 2.5L16.5 9" />
    </svg>
  );
}

function SmsIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 6h14v10H8l-3 3z" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
