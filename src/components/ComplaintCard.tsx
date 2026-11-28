import { localizeArea } from '../core/complaint';
import { localizeDuration, STRINGS } from '../core/strings';
import type { ComplaintInfo, Lang } from '../core/types';

interface ComplaintCardProps {
  complaint: ComplaintInfo;
  lang: Lang;
}

export function ComplaintCard({ complaint, lang }: ComplaintCardProps) {
  const ui = STRINGS[lang].ui;
  const displayArea = localizeArea(complaint, lang);

  return (
    <section
      className="card complaint-card"
      data-testid="complaint-card"
      aria-label={ui.complaintCardTitle}
    >
      <div className="bill-card-top">
        <span className="card-kicker">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
          </svg>
          {ui.complaintCardTitle}
        </span>
        <span className="status-pill status-paid">{ui.registeredLabel}</span>
      </div>

      <div className="bill-name">{displayArea}</div>
      <div className="bill-number">{complaint.ticketNumber}</div>

      <div className="bill-metrics">
        <div>
          <span className="metric-label">{ui.ticketLabel}</span>
          <span className="metric-value receipt-mono">{complaint.ticketNumber}</span>
        </div>
        <div>
          <span className="metric-label">{ui.etaLabel}</span>
          <span className="metric-value">
            {localizeDuration(complaint.estimatedRestoration, lang)}
          </span>
        </div>
      </div>

      <div className="sms-badge">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        <span>{ui.smsComplaintSent}</span>
      </div>
    </section>
  );
}
