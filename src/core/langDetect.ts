import type { Lang } from './types';

const TAMIL_INDIC = [
  'தமிழ்',
  'தமிழ',
  'தமிழு',
  'தமிழில்',
  'தமிழ்ல',
  'டமில்',
  'तमिल',
  'तामिल',
];

const TAMIL_LATIN = ['tamil', 'tamizh', 'thamizh', 'thamil', 'tamiz', 'tamily'];

const HINDI_INDIC = [
  'हिंदी',
  'हिन्दी',
  'हिन्दि',
  'हिंदि',
  'ஹிந்தி',
  'இந்தி',
];

const HINDI_LATIN = ['hindi', 'hindee', 'hindustani'];

const ENGLISH_INDIC = [
  'இங்கிலீஷ்',
  'இங்க்லிஷ்',
  'ஆங்கிலம்',
  'எங்க்லிஷ்',
  'अंग्रेज़ी',
  'अंग्रेजी',
  'इंग्लिश',
  'इंगलिश',
  'ईंग्लिश',
];

const ENGLISH_LATIN = [
  'english',
  'inglish',
  'angrezi',
  'angreji',
  'angilam',
  'aangilam',
];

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
