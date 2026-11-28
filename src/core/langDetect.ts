import type { Lang } from './types';

const TAMIL_INDIC = [
  'தமிழ்',
  'தமிழ',
  'தமிழு',
  'தமிழில்',
  'தமிழ்ல',
  'தமிழே',
  'தமிழா',
  'தமில்',
  'தமிள்',
  'டமில்',
  'டமிழ்',
  'தமீழ்',
  'तमिल',
  'तामिल',
  'तमिळ',
  'तमिलु',
  'तमील',
];

const TAMIL_LATIN = [
  'tamil',
  'tamilu',
  'tamizh',
  'thamizh',
  'thamil',
  'thamilu',
  'thamiz',
  'tamiz',
  'tamily',
  'tamili',
  'thamizhu',
  'damil',
  'damiz',
];

const HINDI_INDIC = [
  'हिंदी',
  'हिन्दी',
  'हिन्दि',
  'हिंदि',
  'हिन्दीं',
  'हिंदीं',
  'हींदी',
  'हिन्डी',
  'हिन्द',
  'हिंद',
  'ஹிந்தி',
  'இந்தி',
  'ஹிந்தீ',
  'இந்தீ',
  'ஹின்டி',
  'இன்டி',
];

const HINDI_LATIN = [
  'hindi',
  'hindhi',
  'hind',
  'hindee',
  'hinde',
  'hindii',
  'indhi',
  'hindustani',
  'hindusthani',
];

const ENGLISH_INDIC = [
  'இங்கிலீஷ்',
  'இங்க்லிஷ்',
  'இங்கிலிஷ்',
  'இங்கிலீசு',
  'இங்க்லீஷ்',
  'இங்லிஷ்',
  'எங்க்லிஷ்',
  'எங்கிலீஷ்',
  'ஆங்கிலம்',
  'ஆங்கில',
  'அங்க்ரேசி',
  'अंग्रेज़ी',
  'अंग्रेजी',
  'अंग्रेजि',
  'अंगरेजी',
  'अंग्रेसी',
  'इंग्लिश',
  'इंगलिश',
  'ईंग्लिश',
  'इंग्लीश',
  'ईंग्लीश',
  'इंगलीश',
  'इंग्लिष',
  'इंग्लिश्',
];

const ENGLISH_LATIN = [
  'english',
  'inglish',
  'ingleesh',
  'engleesh',
  'englis',
  'englesh',
  'inglis',
  'inglesh',
  'angrezi',
  'angrezy',
  'angreji',
  'angresi',
  'angrez',
  'angrej',
  'angilam',
  'aangilam',
  'angila',
  'aangila',
];

export type PickerBcp47 = 'ta-IN' | 'hi-IN' | 'en-IN';

const PICKER_BCP47_RING: readonly PickerBcp47[] = ['ta-IN', 'hi-IN', 'en-IN'];

/**
 * Resolves the initial SpeechRecognition BCP-47 tag for the language picker:
 * prefers last-used language (localStorage), then device language (ta/hi/en), else en-IN.
 */
export function resolvePickerRecognitionBcp47(
  savedLang?: string | null,
  navigatorLanguage?: string | null,
): PickerBcp47 {
  if (savedLang === 'ta') return 'ta-IN';
  if (savedLang === 'hi') return 'hi-IN';
  if (savedLang === 'en') return 'en-IN';

  const nav = (navigatorLanguage ?? '').trim().toLowerCase();
  if (nav.startsWith('ta')) return 'ta-IN';
  if (nav.startsWith('hi')) return 'hi-IN';
  if (nav.startsWith('en')) return 'en-IN';

  return 'en-IN';
}

/**
 * Rotates to another BCP-47 locale among ta-IN / hi-IN / en-IN for the picker re-prompt.
 */
export function rotatePickerRecognitionBcp47(current: PickerBcp47): PickerBcp47 {
  const idx = PICKER_BCP47_RING.indexOf(current);
  return PICKER_BCP47_RING[(idx + 1) % PICKER_BCP47_RING.length];
}

export function bcp47ToLang(bcp47: PickerBcp47): Lang {
  if (bcp47 === 'ta-IN') return 'ta';
  if (bcp47 === 'hi-IN') return 'hi';
  return 'en';
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWord(lower: string, words: string[]): boolean {
  return words.some((w) => new RegExp(`\\b${escapeRegex(w)}\\b`, 'i').test(lower));
}

function hasSubstr(lower: string, stems: string[]): boolean {
  return stems.some((stem) => lower.includes(stem));
}

/**
 * Pure language-choice detector for the voice-first language picker and ?demo=1 input.
 * Accepts transcripts in Tamil, Devanagari, or Latin scripts; returns null if no clear
 * single language is detected (e.g. noise or prompt echo containing multiple languages).
 */
export function detectLanguageChoice(utterance: string): Lang | null {
  const normalized = utterance.normalize('NFC').toLowerCase().trim();
  if (!normalized) return null;

  const matchesTa = hasSubstr(normalized, TAMIL_INDIC) || hasWord(normalized, TAMIL_LATIN);
  const matchesHi = hasSubstr(normalized, HINDI_INDIC) || hasWord(normalized, HINDI_LATIN);
  const matchesEn = hasSubstr(normalized, ENGLISH_INDIC) || hasWord(normalized, ENGLISH_LATIN);

  const count = Number(matchesTa) + Number(matchesHi) + Number(matchesEn);
  if (count !== 1) return null;

  if (matchesTa) return 'ta';
  if (matchesHi) return 'hi';
  return 'en';
}
