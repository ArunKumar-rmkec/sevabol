import { describe, expect, it } from 'vitest';
import consumersData from '../data/consumers.json';
import certificatesData from '../data/certificates.json';
import {
  formatHistoryItem,
  formatHistoryTimestamp,
  localizeApplicantName,
  localizeDurationWithSuffix,
  localizeName,
  mapRecognitionError,
  MIC_ERROR_CODES,
  STRINGS,
} from './strings';
import type { CertificateRecord, ConsumerRecord, Lang } from './types';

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
        expect(STRINGS[lang].ui.largeTextOn.trim().length).toBeGreaterThan(0);
        expect(STRINGS[lang].ui.largeTextOff.trim().length).toBeGreaterThan(0);
        expect(STRINGS[lang].ui.keypadBackspace.trim().length).toBeGreaterThan(0);
        expect(STRINGS[lang].ui.complaintCardTitle.trim().length).toBeGreaterThan(0);
        expect(STRINGS[lang].ui.resetDemo.trim().length).toBeGreaterThan(0);
        expect(STRINGS[lang].ui.tapToStart.trim().length).toBeGreaterThan(0);
      }
      expect(STRINGS.en.micErrors[code].message).toBeTruthy();
    }

    expect(STRINGS.en.micErrors.denied.message.toLowerCase()).toContain('lock');
    expect(STRINGS.ta.micErrors.denied.message.toLowerCase()).not.toContain('lock');
    expect(STRINGS.ta.micErrors.denied.speech.toLowerCase()).not.toContain('lock');
    expect(STRINGS.en.micErrors.unsupported.message).toContain('Chrome');
    expect(STRINGS.ta.micErrors.unsupported.message).toContain('Chrome');
    expect(STRINGS.hi.micErrors.unsupported.message).toContain('Chrome');
    expect(STRINGS.en.micErrors.network.message.toLowerCase()).toContain('internet');
  });
});

describe('localized consumer and applicant names', () => {
  it('provides nameTa and nameHi for every consumer and applicant, with English fallback', () => {
    const consumers = consumersData as ConsumerRecord[];
    const certs = certificatesData as CertificateRecord[];

    for (const c of consumers) {
      expect(c.nameTa?.trim().length).toBeGreaterThan(0);
      expect(c.nameHi?.trim().length).toBeGreaterThan(0);
      expect(localizeName(c, 'ta')).toBe(c.nameTa);
      expect(localizeName(c, 'hi')).toBe(c.nameHi);
      expect(localizeName(c, 'en')).toBe(c.name);
    }

    for (const cert of certs) {
      expect(cert.applicantNameTa?.trim().length).toBeGreaterThan(0);
      expect(cert.applicantNameHi?.trim().length).toBeGreaterThan(0);
      expect(localizeApplicantName(cert, 'ta')).toBe(cert.applicantNameTa);
      expect(localizeApplicantName(cert, 'hi')).toBe(cert.applicantNameHi);
      expect(localizeApplicantName(cert, 'en')).toBe(cert.applicantName);
    }

    expect(localizeName({ name: 'Fallback User' }, 'ta')).toBe('Fallback User');
    expect(localizeName({ name: 'Fallback User' }, 'hi')).toBe('Fallback User');
    expect(
      formatHistoryItem(
        { id: '1', type: 'bill_pay', timestamp: '#1', name: 'Old Entry', amount: 100, paid: true },
        'ta',
      ),
    ).toContain('Old Entry');
  });

  it('localizes cert header, demo strip heading, Tamil ETA suffix, and history timestamps (C7)', () => {
    expect(STRINGS.ta.ui.certCardTitle).toContain('இ-சேவை');
    expect(STRINGS.hi.ui.certCardTitle).toContain('ई-सेवा');
    expect(STRINGS.ta.ui.howItWorksTitle).not.toContain('On-Device');
    expect(STRINGS.hi.ui.howItWorksTitle).not.toContain('On-Device');
    expect(STRINGS.hi.micErrors.denied.message.toLowerCase()).not.toContain('lock');
    expect(localizeDurationWithSuffix('3 hours', 'ta')).toBe('3 மணி நேரத்தில்');
    expect(localizeDurationWithSuffix('2 hours', 'ta')).toBe('2 மணி நேரத்தில்');
    expect(localizeDurationWithSuffix('90 minutes', 'ta')).toBe('90 நிமிடத்தில்');

    const formatted = formatHistoryTimestamp('2026-11-30T16:12:00.000Z', 'en');
    expect(formatted).not.toContain('#');
    expect(formatted).toMatch(/\d{1,2}:\d{2}/);
  });
});
