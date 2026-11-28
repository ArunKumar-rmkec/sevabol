import { formatDigitsInGroupsOfThree } from '../core/numbers';
import { localizeDate, localizeName, STRINGS } from '../core/strings';
import type { ConsumerRecord, Lang } from '../core/types';

interface BillCardProps {
  bill: ConsumerRecord;
  lang: Lang;
}

export function BillCard({ bill, lang }: BillCardProps) {
  const ui = STRINGS[lang].ui;

  return (
    <section className="card bill-card" aria-label={ui.billCardTitle}>
      <div className="bill-card-top">
        <span className="card-kicker">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
          </svg>
          {ui.billCardTitle}
        </span>
        <span className={`status-pill ${bill.paid ? 'status-paid' : 'status-unpaid'}`}>
          {bill.paid ? ui.paidLabel : ui.unpaidLabel}
        </span>
      </div>

      <div className="bill-name">{localizeName(bill, lang)}</div>
      <div className="bill-number">{formatDigitsInGroupsOfThree(bill.consumerNumber)}</div>

      <div className="bill-metrics">
        <div>
          <span className="metric-label">{ui.amountLabel}</span>
          <span className="metric-value">₹{bill.amount}</span>
        </div>
        <div>
          <span className="metric-label">{ui.dueLabel}</span>
          <span className="metric-value">{localizeDate(bill.dueDate, lang)}</span>
        </div>
      </div>
    </section>
  );
}
