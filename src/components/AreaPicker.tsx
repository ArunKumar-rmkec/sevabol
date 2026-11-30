import { KNOWN_AREAS, localizeArea } from '../core/complaint';
import { STRINGS } from '../core/strings';
import type { Lang } from '../core/types';

interface AreaPickerProps {
  lang: Lang;
  onSelect: (area: string) => void;
}

export function AreaPicker({ lang, onSelect }: AreaPickerProps) {
  const ui = STRINGS[lang].ui;

  return (
    <section
      className="card area-picker-card"
      data-testid="area-picker"
      aria-label={ui.areaPickerTitle}
    >
      <span className="card-kicker">{ui.areaPickerTitle}</span>
      <div className="area-picker-grid">
        {KNOWN_AREAS.map((entry) => {
          const label = localizeArea(entry, lang);
          return (
            <button
              key={entry.area}
              type="button"
              className="area-picker-btn"
              data-testid="area-option"
              aria-label={label}
              onClick={() => onSelect(label)}
            >
              {label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
