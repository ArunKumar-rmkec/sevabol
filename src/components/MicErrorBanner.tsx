import { STRINGS } from '../core/strings';
import type { Lang, MicErrorCode } from '../core/types';

interface MicErrorBannerProps {
  errorCode: MicErrorCode;
  lang: Lang;
  onRetry?: () => void;
}

function ErrorIcon({ errorCode }: { errorCode: MicErrorCode }) {
  switch (errorCode) {
    case 'denied':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      );
    case 'no-speech':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" y1="19" x2="12" y2="22" />
        </svg>
      );
    case 'no-mic':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <line x1="2" y1="2" x2="22" y2="22" />
          <path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2" />
          <path d="M5 10v2a7 7 0 0 0 12 5" />
          <path d="M15 9.34V5a3 3 0 0 0-5.68-1.33" />
          <line x1="12" y1="19" x2="12" y2="22" />
        </svg>
      );
    case 'network':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <line x1="2" y1="2" x2="22" y2="22" />
          <path d="M8.5 16.5a5 5 0 0 1 7 0" />
          <path d="M2 8.82a15 15 0 0 1 4.17-2.65" />
          <path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76" />
          <line x1="12" y1="20" x2="12.01" y2="20" />
        </svg>
      );
    case 'unsupported':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="4" />
          <line x1="21.17" y1="8" x2="12" y2="8" />
          <line x1="3.95" y1="6.06" x2="8.54" y2="14" />
          <line x1="10.88" y1="21.94" x2="15.46" y2="14" />
        </svg>
      );
  }
}

export function MicErrorBanner({ errorCode, lang, onRetry }: MicErrorBannerProps) {
  const s = STRINGS[lang];
  const copy = s.micErrors[errorCode];
  const showRetry =
    onRetry &&
    (errorCode === 'denied' ||
      errorCode === 'no-mic' ||
      errorCode === 'network' ||
      errorCode === 'no-speech');

  return (
    <div
      className={`mic-error-banner mic-error-${errorCode}`}
      data-testid="mic-error"
      data-error={errorCode}
      role="alert"
    >
      <div className="mic-error-icon" aria-hidden="true">
        <ErrorIcon errorCode={errorCode} />
      </div>
      <div className="mic-error-body">
        <div className="mic-error-title-row">
          <strong className="mic-error-title">{copy.title}</strong>
          {errorCode === 'unsupported' && (
            <span className="chrome-badge" data-testid="chrome-badge">
              {s.ui.chromeLabel}
            </span>
          )}
        </div>
        <p className="mic-error-msg">{copy.message}</p>
      </div>
      {showRetry && (
        <button
          type="button"
          className="mic-error-retry"
          data-testid="mic-error-retry"
          aria-label={s.ui.micErrorRetry}
          onClick={onRetry}
        >
          {s.ui.micErrorRetry}
        </button>
      )}
    </div>
  );
}
