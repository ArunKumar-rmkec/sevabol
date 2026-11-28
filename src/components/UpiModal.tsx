import { useEffect } from 'react';
import { formatDigitsInGroupsOfThree } from '../core/numbers';
import { localizeName, STRINGS } from '../core/strings';
import type { Lang, ReceiptInfo } from '../core/types';

interface UpiModalProps {
  receipt: ReceiptInfo;
  lang: Lang;
  onComplete: () => void;
}

const UPI_AUTO_COMPLETE_MS = 1500;

export function UpiModal({ receipt, lang, onComplete }: UpiModalProps) {
  const ui = STRINGS[lang].ui;

  useEffect(() => {
    const timer = window.setTimeout(onComplete, UPI_AUTO_COMPLETE_MS);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <section
      className="card upi-screen"
      data-testid="upi-screen"
      role="dialog"
      aria-label={ui.upiTitle}
    >
      <div className="upi-header">
        <span className="upi-badge">UPI</span>
        <span className="card-kicker">{ui.upiTitle}</span>
      </div>

      <div className="upi-amount">₹{receipt.amount}</div>
      <div className="upi-payee">
        {localizeName(receipt, lang)} • {formatDigitsInGroupsOfThree(receipt.consumerNumber)}
      </div>

      <div className="upi-spinner-row" aria-live="polite">
        <span className="upi-spinner" aria-hidden="true" />
        <span>{ui.upiProcessing}</span>
      </div>

      <button
        type="button"
        className="upi-confirm-btn"
        data-testid="upi-confirm"
        aria-label={ui.upiConfirmBtn}
        onClick={onComplete}
      >
        {ui.upiConfirmBtn}
      </button>
    </section>
  );
}
