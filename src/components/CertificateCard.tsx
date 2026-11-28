import { STRINGS } from '../core/strings';
import type { CertificateRecord, Lang } from '../core/types';

interface CertificateCardProps {
  cert: CertificateRecord;
  lang: Lang;
}

const STATUS_CLASS: Record<CertificateRecord['status'], string> = {
  approved: 'status-paid',
  ready: 'status-paid',
  pending: 'status-pending',
};

const STATUS_BADGE: Record<Lang, Record<CertificateRecord['status'], string>> = {
  en: { approved: 'Approved', pending: 'Pending', ready: 'Ready' },
  ta: { approved: 'ஒப்புதல்', pending: 'நிலுவையில்', ready: 'தயார்' },
  hi: { approved: 'स्वीकृत', pending: 'लंबित', ready: 'तैयार' },
};

export function CertificateCard({ cert, lang }: CertificateCardProps) {
  const ui = STRINGS[lang].ui;

  return (
    <section
      className="card cert-card"
      data-testid="certificate-card"
      aria-label={ui.certCardTitle}
    >
      <div className="bill-card-top">
        <span className="card-kicker">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
          {ui.certCardTitle}
        </span>
        <span className={`status-pill ${STATUS_CLASS[cert.status]}`}>
          {STATUS_BADGE[lang][cert.status]}
        </span>
      </div>

      <div className="bill-name">{cert.certificateType}</div>
      <div className="cert-applicant">{cert.applicantName}</div>

      <div className="bill-metrics">
        <div>
          <span className="metric-label">{ui.appNumberLabel}</span>
          <span className="metric-value receipt-mono">{cert.applicationNumber}</span>
        </div>
        <div>
          <span className="metric-label">{ui.mobileLabel}</span>
          <span className="metric-value receipt-mono">{cert.mobile}</span>
        </div>
      </div>

      <p className="cert-detail">{cert.statusDetail}</p>
    </section>
  );
}
