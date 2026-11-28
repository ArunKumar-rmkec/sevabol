import { describe, expect, it } from 'vitest';
import { detectLanguageChoice } from './langDetect';

describe('detectLanguageChoice', () => {
  it('detects Tamil across Tamil, Devanagari, and Latin scripts', () => {
    expect(detectLanguageChoice('தமிழ்')).toBe('ta');
    expect(detectLanguageChoice('தமிழ')).toBe('ta');
    expect(detectLanguageChoice('தமிழில் பேசுங்க')).toBe('ta');
    expect(detectLanguageChoice('tamil')).toBe('ta');
    expect(detectLanguageChoice('Tamil please')).toBe('ta');
    expect(detectLanguageChoice('tamizh')).toBe('ta');
    expect(detectLanguageChoice('तमिल')).toBe('ta');
  });

  it('detects Hindi across Devanagari, Tamil, and Latin scripts', () => {
    expect(detectLanguageChoice('हिंदी')).toBe('hi');
    expect(detectLanguageChoice('हिन्दी')).toBe('hi');
    expect(detectLanguageChoice('हिंदी में बोलो')).toBe('hi');
    expect(detectLanguageChoice('hindi')).toBe('hi');
    expect(detectLanguageChoice('Hindi please')).toBe('hi');
    expect(detectLanguageChoice('ஹிந்தி')).toBe('hi');
    expect(detectLanguageChoice('இந்தி')).toBe('hi');
  });

  it('detects English across Latin, Tamil, and Devanagari scripts', () => {
    expect(detectLanguageChoice('english')).toBe('en');
    expect(detectLanguageChoice('English please')).toBe('en');
    expect(detectLanguageChoice('இங்கிலீஷ்')).toBe('en');
    expect(detectLanguageChoice('ஆங்கிலம்')).toBe('en');
    expect(detectLanguageChoice('अंग्रेज़ी')).toBe('en');
    expect(detectLanguageChoice('अंग्रेजी')).toBe('en');
    expect(detectLanguageChoice('इंग्लिश')).toBe('en');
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
