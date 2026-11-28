import { formatDigitsInGroupsOfThree } from '../core/numbers';
import { localizeDate, localizeName, STRINGS } from '../core/strings';
import type { Lang, ReceiptInfo } from '../core/types';

interface ReceiptCardProps {
  receipt: ReceiptInfo;
  lang: Lang;
}

export function ReceiptCard({ receipt, lang }: ReceiptCardProps) {
  const ui = STRINGS[lang].ui;

  return (
    <section
      className="card receipt-card"
      data-testid="receipt-card"
      aria-label={ui.receiptTitle}
    >
      <div className="bill-card-top">
        <span className="card-kicker">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          {ui.receiptTitle}
        </span>
        <span className="status-pill status-paid">
          {ui.paidLabel} • {localizeDate(receipt.date, lang)}
        </span>
      </div>

      <div className="receipt-amount">₹{receipt.amount}</div>
      <div className="bill-name">{localizeName(receipt, lang)}</div>

      <div className="bill-metrics">
        <div>
          <span className="metric-label">{ui.consumerLabel}</span>
          <span className="metric-value receipt-mono">
            {formatDigitsInGroupsOfThree(receipt.consumerNumber)}
          </span>
        </div>
        <div>
          <span className="metric-label">{ui.txnIdLabel}</span>
          <span className="metric-value receipt-mono">{receipt.transactionId}</span>
        </div>
      </div>

      <div className="sms-badge">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        <span>{ui.smsReceiptSent}</span>
      </div>
    </section>
  );
}
