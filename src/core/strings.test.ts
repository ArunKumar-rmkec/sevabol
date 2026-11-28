import { describe, expect, it } from 'vitest';
import { mapRecognitionError, MIC_ERROR_CODES, STRINGS } from './strings';
import type { Lang } from './types';

describe('mic error mapping and localization', () => {
  it('maps every Web Speech recognition error to a canonical MicErrorCode', () => {
    expect(mapRecognitionError('not-allowed')).toBe('denied');
    expect(mapRecognitionError('service-not-allowed')).toBe('denied');
    expect(mapRecognitionError('no-speech')).toBe('no-speech');
    expect(mapRecognitionError('aborted')).toBe('no-speech');
    expect(mapRecognitionError('audio-capture')).toBe('no-mic');
    expect(mapRecognitionError('network')).toBe('network');
    expect(mapRecognitionError('not-supported')).toBe('unsupported');
  });

  it('provides non-empty localized copy for every error code in ta, hi, and en', () => {
    const langs: Lang[] = ['ta', 'hi', 'en'];
    for (const code of MIC_ERROR_CODES) {
      for (const lang of langs) {
        const copy = STRINGS[lang].micErrors[code];
        expect(copy, `missing ${code} for ${lang}`).toBeDefined();
        expect(copy.title.trim().length).toBeGreaterThan(0);
        expect(copy.message.trim().length).toBeGreaterThan(0);
        expect(copy.speech.trim().length).toBeGreaterThan(0);
        expect(STRINGS[lang].ui.micErrorRetry.trim().length).toBeGreaterThan(0);
        expect(STRINGS[lang].ui.chromeLabel.trim().length).toBeGreaterThan(0);
      }
      expect(STRINGS.en.micErrors[code].message).toBeTruthy();
    }

    expect(STRINGS.en.micErrors.denied.message.toLowerCase()).toContain('lock');
    expect(STRINGS.en.micErrors.unsupported.message).toContain('Chrome');
    expect(STRINGS.ta.micErrors.unsupported.message).toContain('Chrome');
    expect(STRINGS.hi.micErrors.unsupported.message).toContain('Chrome');
    expect(STRINGS.en.micErrors.network.message.toLowerCase()).toContain('internet');
  });
});
