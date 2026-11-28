import { useState } from 'react';
import { formatDigitsInGroupsOfThree } from '../core/numbers';
import { STRINGS } from '../core/strings';
import type { Lang } from '../core/types';

interface KeypadProps {
  lang: Lang;
  maxLength: number;
  onSubmit: (digits: string) => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];

export function Keypad({ lang, maxLength, onSubmit }: KeypadProps) {
  const [digits, setDigits] = useState('');
  const ui = STRINGS[lang].ui;

  const handleKey = (key: string) => {
    if (key === 'C') {
      setDigits('');
      return;
    }
    if (key === '⌫') {
      setDigits((prev) => prev.slice(0, -1));
      return;
    }
    setDigits((prev) => (prev.length < maxLength ? prev + key : prev));
  };

  const handleSubmit = () => {
    if (!digits) return;
    onSubmit(digits);
    setDigits('');
  };

  return (
    <section className="card keypad-card" aria-label={ui.keypadTitle}>
      <div className="keypad-header">
        <span className="card-kicker">{ui.keypadTitle}</span>
        <span className="keypad-count">
          {digits.length}/{maxLength}
        </span>
      </div>
      <div className="keypad-display" aria-live="polite">
        {digits ? formatDigitsInGroupsOfThree(digits) : '— — — —'}
      </div>
      <div className="keypad-grid">
        {KEYS.map((key) => {
          const ariaLabel =
            key === 'C'
              ? ui.keypadClear
              : key === '⌫'
                ? ui.keypadBackspace
                : key;
          return (
            <button
              key={key}
              type="button"
              className={`keypad-btn ${key === 'C' || key === '⌫' ? 'keypad-btn-alt' : ''}`}
              aria-label={ariaLabel}
              onClick={() => handleKey(key)}
            >
              {key}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        className="keypad-submit"
        aria-label={ui.keypadSubmit}
        disabled={digits.length === 0}
        onClick={handleSubmit}
      >
        {ui.keypadSubmit}
      </button>
    </section>
  );
}
