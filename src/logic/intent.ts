import type { Language } from '../types';
import { countCues, tokenize } from './text';

export type IntentName =
  | 'bill_status'
  | 'bill_pay'
  | 'certificate'
  | 'yes'
  | 'no'
  | 'repeat'
  | 'unknown';

export interface IntentResult {
  intent: IntentName;
  /** Null when the utterance has no language signal (digits, "ok"). */
  language: Language | null;
  confidence: number;
}

const BILL_CUES = [
  'bill',
  'bills',
  'electricity',
  'eb',
  'tangedco',
  'current',
  'bijli',
  'bijlee',
  'பில்',
  'மின்சாரம்',
  'மின்கட்டணம்',
  'கரண்ட்',
  'எவ்வளவு',
  'बिल',
  'बिजली',
  'करंट',
  'कितना',
] as const;

const PAY_CUES = [
  'pay',
  'payment',
  'upi',
  'settle',
  'bharo',
  'bhardo',
  'கட்டணும்',
  'கட்டனும்',
  'கட்டுங்க',
  'கட்டுங்கள்',
  'செலுத்து',
  'செலுத்த',
  'யூபிஐ',
  'भुगतान',
  'भरना',
  'भर दो',
  'भरदो',
  'चुकाओ',
  'यूपीआई',
] as const;

const CERT_CUES = [
  'certificate',
  'certificates',
  'esevai',
  'sevai',
  'income',
  'pramanpatra',
  'praman',
  'சான்றிதழ்',
  'சர்டிபிகேட்',
  'வருமான',
  'விண்ணப்பம்',
  'प्रमाणपत्र',
  'प्रमाण पत्र',
  'प्रमाण',
  'सर्टिफिकेट',
  'आय',
  'आवेदन',
] as const;

const REPEAT_CUES = [
  'again',
  'repeat',
  'திரும்ப',
  'மீண்டும்',
  'மறுபடி',
  'दोबारा',
  'dobara',
  'phir',
  'fir',
  'thirumba',
  'thirumpi',
] as const;

const TA_LANG = [
  'en',
  'pannunga',
  'sollunga',
  'sollu',
  'evlo',
  'evvalavu',
  'aama',
  'aamam',
  'seri',
  'illa',
  'illai',
  'vendaam',
  'vendam',
  'venum',
  'paakanum',
  'pakkanum',
  'nambar',
  'kattanum',
  'katunga',
  'kattunga',
  'enaku',
  'enakku',
  'nu',
] as const;

const HI_LANG = [
  'mera',
  'meri',
  'mujhe',
  'bijli',
  'bijlee',
  'batao',
  'bataiye',
  'karo',
  'kijiye',
  'kitna',
  'haan',
  'nahi',
  'nahin',
  'bharo',
  'bhardo',
  'kar do',
  'bhar do',
] as const;

const EN_LANG = [
  'yes',
  'no',
  'yeah',
  'yep',
  'nope',
  'please',
  'check',
  'what',
  'want',
  'electricity',
  'the',
  'my',
  'bill',
  'pay',
  'payment',
  'certificate',
  'status',
  'number',
  'correct',
  'hello',
  'income',
  'need',
] as const;

const YES = new Set([
  'yes',
  'yeah',
  'yep',
  'yup',
  'ok',
  'okay',
  'correct',
  'right',
  'sure',
  'confirm',
  'ha',
  'ஆம்',
  'ஆமா',
  'ஆமாம்',
  'சரி',
  'ஆமாங்க',
  'aama',
  'aamam',
  'aam',
  'ama',
  'seri',
  'aamaa',
  'हाँ',
  'हां',
  'जी',
  'ठीक',
  'सही',
  'haan',
  'han',
  'haanji',
  'hanji',
  'theek',
  'thik',
  'sahi',
  'haaji',
  'pay',
  'payment',
  'upi',
  'கட்டணும்',
  'கட்டனும்',
  'செலுத்து',
  'யூபிஐ',
  'भर',
  'भुगतान',
  'यूपीआई',
  'bharo',
  'bhardo',
]);

const NO = new Set([
  'no',
  'nope',
  'nah',
  'cancel',
  'stop',
  'wrong',
  'dont',
  'இல்லை',
  'வேண்டாம்',
  'இல்ல',
  'नहीं',
  'नही',
  'ना',
  'मत',
  'na',
  'illa',
  'illai',
  'vendaam',
  'vendam',
  'nahi',
  'nahin',
  'nai',
  'galat',
  'radd',
]);

const HEDGES = new Set([
  'maybe',
  'later',
  'wait',
  'perhaps',
  'unsure',
  'ஒருவேளை',
  'பிறகு',
  'அப்புறம்',
  'शायद',
  'बाद',
  'रुको',
]);

const FILLERS = new Set([
  'a',
  'an',
  'the',
  'my',
  'your',
  'me',
  'i',
  'please',
  'pls',
  'ji',
  'bhai',
  'to',
  'it',
  'with',
  'uh',
  'um',
  'ah',
  'nu',
  'la',
  'se',
  'bro',
]);

function contentTokens(text: string): string[] {
  return tokenize(text).filter((token) => !FILLERS.has(token));
}

/**
 * A clear yes is a short utterance with an affirmation and no negation or hedge.
 * "yes", "ஆமா", "हाँ जी", and "pay" count. "maybe", "no", and "yes no" do not.
 */
export function isClearYes(text: string): boolean {
  const tokens = contentTokens(text);
  if (tokens.length === 0 || tokens.length > 8) return false;
  if (tokens.some((token) => HEDGES.has(token) || NO.has(token))) return false;
  return tokens.some((token) => YES.has(token));
}

/** A clear no has a refusal and no affirmation. Silence is not a no; the dialog handles that. */
export function isClearNo(text: string): boolean {
  const tokens = contentTokens(text);
  if (tokens.length === 0 || tokens.length > 8) return false;
  if (tokens.some((token) => YES.has(token))) return false;
  return tokens.some((token) => NO.has(token));
}

/**
 * Script wins. Otherwise Tanglish / Hinglish particles ("pannunga", "mera", "kar do")
 * win over shared English words like "bill". Digit-only speech returns null so the
 * dialog stays in the language already chosen.
 */
export function detectLanguage(text: string): Language | null {
  const tamil = text.match(/[\u0B80-\u0BFF]/g)?.length ?? 0;
  const hindi = text.match(/[\u0900-\u097F]/g)?.length ?? 0;
  if (tamil === 0 && hindi === 0 && !/[a-zA-Z]/.test(text)) return null;
  if (tamil > 0 && tamil >= hindi) return 'ta';
  if (hindi > 0) return 'hi';

  const ta = countCues(text, TA_LANG);
  const hi = countCues(text, HI_LANG);
  const en = countCues(text, EN_LANG);
  if (ta === 0 && hi === 0 && en === 0) return null;
  if (ta > hi && ta > 0) return 'ta';
  if (hi > ta && hi > 0) return 'hi';
  if (ta > 0 && hi > 0 && ta === hi) return 'ta';
  if (en > 0) return 'en';
  return null;
}

export function detectIntent(text: string): IntentResult {
  const language = detectLanguage(text);
  const trimmed = text.trim();
  if (!trimmed) return { intent: 'unknown', language, confidence: 0 };

  const bill = countCues(trimmed, BILL_CUES);
  const pay = countCues(trimmed, PAY_CUES);
  const cert = countCues(trimmed, CERT_CUES);

  if (pay > 0 && cert === 0) {
    return { intent: 'bill_pay', language, confidence: pay + bill > 1 ? 0.95 : 0.82 };
  }
  if (cert > 0 && cert >= bill) {
    return { intent: 'certificate', language, confidence: cert > 1 ? 0.95 : 0.84 };
  }
  if (bill > 0) {
    return { intent: 'bill_status', language, confidence: bill > 1 ? 0.95 : 0.82 };
  }
  if (isClearYes(trimmed)) return { intent: 'yes', language, confidence: 0.9 };
  if (isClearNo(trimmed)) return { intent: 'no', language, confidence: 0.9 };
  if (countCues(trimmed, REPEAT_CUES) > 0) return { intent: 'repeat', language, confidence: 0.8 };
  return { intent: 'unknown', language, confidence: 0.2 };
}
