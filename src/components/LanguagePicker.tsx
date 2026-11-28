import type { Lang } from '../core/types';

interface LanguagePickerProps {
  onSelect: (lang: Lang) => void;
}

const LANGUAGES: Array<{
  code: Lang;
  native: string;
  english: string;
  sample: string;
  badge: string;
}> = [
  {
    code: 'ta',
    native: 'தமிழ்',
    english: 'Tamil',
    sample: 'வணக்கம்! குரலில் சேவை பெற தட்டவும்',
    badge: 'அ',
  },
  {
    code: 'hi',
    native: 'हिन्दी',
    english: 'Hindi',
    sample: 'नमस्ते! आवाज़ से सेवा के लिए दबाएं',
    badge: 'अ',
  },
  {
    code: 'en',
    native: 'English',
    english: 'English',
    sample: 'Tap to use SevaBol in English',
    badge: 'A',
  },
];

export function LanguagePicker({ onSelect }: LanguagePickerProps) {
  return (
    <main className="app-shell picker-shell">
      <header className="brand-header">
        <div className="brand-logo" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="22" />
          </svg>
        </div>
        <div>
          <h1 className="brand-title">SevaBol</h1>
          <p className="brand-subtitle">தமிழ் • हिन्दी • English</p>
        </div>
      </header>

      <section className="picker-prompt" aria-label="Choose your language">
        <p className="picker-heading">மொழியைத் தேர்ந்தெடுக்கவும் • भाषा चुनें • Choose Language</p>

        <div className="lang-grid">
          {LANGUAGES.map((item) => (
            <button
              key={item.code}
              type="button"
              data-testid={`lang-${item.code}`}
              className="lang-card"
              onClick={() => onSelect(item.code)}
            >
              <span className="lang-icon" aria-hidden="true">
                {item.badge}
              </span>
              <span className="lang-meta">
                <span className="lang-native">{item.native}</span>
                <span className="lang-sample">{item.sample}</span>
              </span>
              <span className="lang-arrow" aria-hidden="true">
                →
              </span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
