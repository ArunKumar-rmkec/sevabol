import { describe, expect, it } from 'vitest';
import {
  bcp47ToLang,
  detectLanguageChoice,
  resolvePickerRecognitionBcp47,
  rotatePickerRecognitionBcp47,
} from './langDetect';

describe('detectLanguageChoice', () => {
  it('detects Tamil across Tamil, Devanagari, and Latin/misheard forms', () => {
    expect(detectLanguageChoice('தமிழ்')).toBe('ta');
    expect(detectLanguageChoice('தமிழ')).toBe('ta');
    expect(detectLanguageChoice('தமிழில் பேசுங்க')).toBe('ta');
    expect(detectLanguageChoice('டமில்')).toBe('ta');
    expect(detectLanguageChoice('தமில்')).toBe('ta');
    expect(detectLanguageChoice('tamil')).toBe('ta');
    expect(detectLanguageChoice('Tamil please')).toBe('ta');
    expect(detectLanguageChoice('tamizh')).toBe('ta');
    expect(detectLanguageChoice('thamizh')).toBe('ta');
    expect(detectLanguageChoice('thamil')).toBe('ta');
    expect(detectLanguageChoice('tamilu')).toBe('ta');
    expect(detectLanguageChoice('तमिल')).toBe('ta');
    expect(detectLanguageChoice('तामिल')).toBe('ta');
    expect(detectLanguageChoice('तमिळ')).toBe('ta');
  });

  it('detects Hindi across Devanagari, Tamil, and Latin/misheard forms', () => {
    expect(detectLanguageChoice('हिंदी')).toBe('hi');
    expect(detectLanguageChoice('हिन्दी')).toBe('hi');
    expect(detectLanguageChoice('हिंदी में बोलो')).toBe('hi');
    expect(detectLanguageChoice('हिन्डी')).toBe('hi');
    expect(detectLanguageChoice('hindi')).toBe('hi');
    expect(detectLanguageChoice('hindhi')).toBe('hi');
    expect(detectLanguageChoice('hind')).toBe('hi');
    expect(detectLanguageChoice('Hindi please')).toBe('hi');
    expect(detectLanguageChoice('ஹிந்தி')).toBe('hi');
    expect(detectLanguageChoice('இந்தி')).toBe('hi');
    expect(detectLanguageChoice('ஹின்டி')).toBe('hi');
  });

  it('detects English across Latin/misheard, Tamil, and Devanagari forms', () => {
    expect(detectLanguageChoice('english')).toBe('en');
    expect(detectLanguageChoice('English please')).toBe('en');
    expect(detectLanguageChoice('angrezi')).toBe('en');
    expect(detectLanguageChoice('inglish')).toBe('en');
    expect(detectLanguageChoice('ingleesh')).toBe('en');
    expect(detectLanguageChoice('இங்கிலீஷ்')).toBe('en');
    expect(detectLanguageChoice('இங்கிலிஷ்')).toBe('en');
    expect(detectLanguageChoice('ஆங்கிலம்')).toBe('en');
    expect(detectLanguageChoice('अंग्रेज़ी')).toBe('en');
    expect(detectLanguageChoice('अंग्रेजी')).toBe('en');
    expect(detectLanguageChoice('इंग्लिश')).toBe('en');
    expect(detectLanguageChoice('इंग्लीश')).toBe('en');
  });

  it('returns null for empty, unrelated, or ambiguous multi-language text', () => {
    expect(detectLanguageChoice('')).toBeNull();
    expect(detectLanguageChoice('   ')).toBeNull();
    expect(detectLanguageChoice('hello')).toBeNull();
    expect(detectLanguageChoice('check my bill')).toBeNull();
    expect(detectLanguageChoice('தமிழ், ஹிந்தி, அல்லது English')).toBeNull();
    expect(detectLanguageChoice('tamil or hindi')).toBeNull();
  });
});

describe('picker recognition locale resolution and rotation', () => {
  it('prefers saved localStorage language, then navigator.language, defaulting to en-IN', () => {
    expect(resolvePickerRecognitionBcp47('ta', 'en-US')).toBe('ta-IN');
    expect(resolvePickerRecognitionBcp47('hi', 'ta-IN')).toBe('hi-IN');
    expect(resolvePickerRecognitionBcp47('en', 'hi-IN')).toBe('en-IN');

    expect(resolvePickerRecognitionBcp47(null, 'ta-IN')).toBe('ta-IN');
    expect(resolvePickerRecognitionBcp47(null, 'ta')).toBe('ta-IN');
    expect(resolvePickerRecognitionBcp47(null, 'hi-IN')).toBe('hi-IN');
    expect(resolvePickerRecognitionBcp47(null, 'hi')).toBe('hi-IN');
    expect(resolvePickerRecognitionBcp47(null, 'en-GB')).toBe('en-IN');
    expect(resolvePickerRecognitionBcp47(null, 'fr-FR')).toBe('en-IN');
    expect(resolvePickerRecognitionBcp47(null, null)).toBe('en-IN');
  });

  it('rotates to another locale among ta-IN, hi-IN, en-IN on re-prompt', () => {
    const firstEn = 'en-IN' as const;
    const secondFromEn = rotatePickerRecognitionBcp47(firstEn);
    expect(secondFromEn).not.toBe(firstEn);
    expect(['ta-IN', 'hi-IN']).toContain(secondFromEn);

    const firstTa = 'ta-IN' as const;
    const secondFromTa = rotatePickerRecognitionBcp47(firstTa);
    expect(secondFromTa).not.toBe(firstTa);
    expect(['hi-IN', 'en-IN']).toContain(secondFromTa);

    const firstHi = 'hi-IN' as const;
    const secondFromHi = rotatePickerRecognitionBcp47(firstHi);
    expect(secondFromHi).not.toBe(firstHi);
    expect(['ta-IN', 'en-IN']).toContain(secondFromHi);

    expect(bcp47ToLang('ta-IN')).toBe('ta');
    expect(bcp47ToLang('hi-IN')).toBe('hi');
    expect(bcp47ToLang('en-IN')).toBe('en');
  });
});
