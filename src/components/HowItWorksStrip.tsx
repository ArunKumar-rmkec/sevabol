import { STRINGS } from '../core/strings';
import type { Lang } from '../core/types';

interface HowItWorksStripProps {
  lang: Lang;
  showSampleHint?: boolean;
  onSelectSample: (phrase: string) => void;
}

const SAMPLE_PHRASES: Record<Lang, Array<{ label: string; phrase: string }>> = {
  en: [
    { label: 'Bill status', phrase: 'Check my electricity bill' },
    { label: 'Pay bill', phrase: 'Pay bill 041234567890' },
    { label: 'Certificate', phrase: 'Income certificate 20260101' },
    { label: 'Power cut', phrase: 'Power cut in Anna Nagar' },
    {
      label: 'Spoken 12 digits',
      phrase: 'zero four one two three four five six seven eight nine zero',
    },
  ],
  ta: [
    { label: 'பில் நிலை', phrase: 'என் மின்சார பில் எவ்வளவு' },
    { label: 'பில் கட்ட', phrase: 'பில் கட்டணும் 041234567890' },
    { label: 'சான்றிதழ்', phrase: 'வருமான சான்றிதழ் 20260101' },
    { label: 'மின்தடை', phrase: 'அண்ணா நகர் கரண்ட் கட்' },
    {
      label: '12 இலக்க எண்',
      phrase: 'பூஜ்ஜியம் நான்கு ஒன்று இரண்டு மூன்று நான்கு ஐந்து ஆறு ஏழு எட்டு ஒன்பது பூஜ்ஜியம்',
    },
  ],
  hi: [
    { label: 'बिल स्थिति', phrase: 'मेरा बिजली बिल कितना है' },
    { label: 'बिल भरें', phrase: 'बिल भरना है 041234567890' },
    { label: 'प्रमाणपत्र', phrase: 'आय प्रमाणपत्र 20260101' },
    { label: 'बिजली कटौती', phrase: 'अन्ना नगर में बिजली गई' },
    {
      label: '12 अंक बोलकर',
      phrase: 'शून्य चार एक दो तीन चार पाँच छह सात आठ नौ शून्य',
    },
  ],
};

export function HowItWorksStrip({
  lang,
  showSampleHint = false,
  onSelectSample,
}: HowItWorksStripProps) {
  const ui = STRINGS[lang].ui;
  const samples = SAMPLE_PHRASES[lang];

  return (
    <section
      className="card how-it-works"
      data-testid="how-it-works"
      aria-label={ui.howItWorksTitle}
    >
      <div className="how-title">{ui.howItWorksTitle}</div>

      <div className="how-steps">
        <div className="how-step">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          </svg>
          <span>{ui.stepSpeechLabel}</span>
        </div>

        <span className="how-arrow" aria-hidden="true">→</span>

        <div className="how-step">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <rect x="4" y="4" width="16" height="16" rx="2" />
            <rect x="9" y="9" width="6" height="6" />
          </svg>
          <span>{ui.stepEngineLabel}</span>
        </div>

        <span className="how-arrow" aria-hidden="true">→</span>

        <div className="how-step">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          </svg>
          <span>{ui.stepReplyLabel}</span>
        </div>
      </div>

      <div className="how-samples-label">{ui.samplesLabel}</div>
      <div className="sample-chips">
        {samples.map((item) => (
          <button
            key={item.label}
            type="button"
            className="sample-chip"
            data-testid="sample-chip"
            aria-label={item.phrase}
            title={item.phrase}
            onClick={() => onSelectSample(item.phrase)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {showSampleHint && (
        <p className="demo-sample-hint" data-testid="demo-sample-hint">
          {ui.demoSampleHint}
        </p>
      )}
    </section>
  );
}
