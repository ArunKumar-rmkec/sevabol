import { detectLanguageChoice } from './langDetect';
import type { Intent, Lang } from './types';

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasAsciiWord(lower: string, words: string[]): boolean {
  for (const w of words) {
    const re = new RegExp(`\\b${escapeRegex(w)}\\b`, 'i');
    if (re.test(lower)) return true;
  }
  return false;
}

function hasSubstring(lower: string, stems: string[]): boolean {
  return stems.some((stem) => lower.includes(stem));
}

const NEGATION_ASCII = [
  'no',
  'nope',
  'nah',
  'wrong',
  'incorrect',
  'cancel',
  'stop',
  'never',
  "don't",
  'dont',
  'not',
  'illa',
  'illai',
  'vendam',
  'venam',
  'thappu',
  'thavaru',
  'nahi',
  'nahin',
  'mat',
  'galat',
  'band',
];

const NEGATION_INDIC = [
  'இல்லை',
  'இல்ல',
  'வேண்டாம்',
  'வேணாம்',
  'தப்பு',
  'தவறு',
  'நிறுத்து',
  'नहीं',
  'नही',
  'मत',
  'गलत',
  'कैंसल',
  'रद्द',
  'रोको',
];

const YES_ASCII = [
  'yes',
  'yeah',
  'yep',
  'yup',
  'ok',
  'okay',
  'sure',
  'correct',
  'right',
  'confirm',
  'proceed',
  'go ahead',
  'aama',
  'aamam',
  'aam',
  'seri',
  'sari',
  'saringa',
  'correctu',
  'pannu',
  'pannunga',
  'kattunga',
  'haan',
  'han',
  'hanji',
  'haanji',
  'ji',
  'theek',
  'thik',
  'sahi',
  'kar do',
  'kardo',
  'karo',
];

const YES_INDIC = [
  'ஆம்',
  'ஆமா',
  'ஆமாம்',
  'சரி',
  'சரிங்க',
  'ஓகே',
  'கரெக்ட்',
  'பண்ணு',
  'பண்ணுங்க',
  'கட்டுங்க',
  'செய்யுங்க',
  'हाँ',
  'हां',
  'जी',
  'ठीक',
  'सही',
  'कर दो',
  'करदो',
  'कर दीजिए',
  'ओके',
];

const CONFIRM_YES_ASCII = [
  'pay',
  'pay it',
  'pay now',
  'pay pannu',
  'ok pay',
  'go ahead and pay',
  'pay kar do',
  'haan bhar do',
  'bhar do',
  'bharo',
  'kattu',
  'kattunga',
];

const CONFIRM_YES_INDIC = [
  'கட்டு',
  'கட்டுங்க',
  'கட்டுங்கள்',
  'ஆமா கட்டு',
  'கட்டிடு',
  'भरो',
  'भर दो',
  'भर दीजिए',
  'पे कर दो',
];

const COMPLAINT_PHRASES = [
  'power cut',
  'no power',
  'no electricity',
  'no current',
  'power gone',
  'power off',
  'power failure',
  'current cut',
  'current illa',
  'current illai',
  'current pochu',
  'current poiduchu',
  'current poiruchu',
  'light poiduchu',
  'light pochu',
  'power poiduchu',
  'min thadai',
  'light gayi',
  'light gai',
  'light nahi',
  'bijli gayi',
  'bijli gai',
  'bijli chali gayi',
  'bijli nahi',
  'bijli cut',
  'batti gul',
];

const COMPLAINT_ASCII = [
  'complaint',
  'outage',
  'blackout',
  'fault',
  'minthadai',
  'pugar',
  'pugaar',
  'shikayat',
  'shikaayat',
];

const COMPLAINT_INDIC = [
  'கரண்ட் கட்',
  'கரன்ட் கட்',
  'மின்தடை',
  'மின் தடை',
  'பவர் கட்',
  'கரண்ட் இல்ல',
  'கரண்ட் இல்லை',
  'கரன்ட் இல்ல',
  'கரன்ட் இல்லை',
  'கரண்ட் போச்சு',
  'மின்சாரம் போச்சு',
  'மின்சாரம் போயிடுச்சு',
  'மின்சாரம் இல்லை',
  'புகார்',
  'बिजली गई',
  'बिजली चली गई',
  'बिजली नहीं',
  'बिजली कटी',
  'बिजली कट',
  'लाइट गई',
  'लाइट नहीं',
  'पावर कट',
  'बत्ती गुल',
  'शिकायत',
];

const CERT_ASCII = [
  'certificate',
  'cert',
  'income',
  'community',
  'nativity',
  'caste',
  'domicile',
  'residence',
  'esevai',
  'e-sevai',
  'application',
  'patta',
  'chitta',
  'sandridhazh',
  'sanridhazh',
  'sandrithal',
  'varumanam',
  'varumana',
  'jaathi',
  'iruppidam',
  'vinnappam',
  'praman',
  'pramanpatra',
  'aay',
  'jaati',
  'niwas',
  'aavedan',
];

const CERT_INDIC = [
  'சான்றிதழ்',
  'வருமான',
  'சாதி',
  'இருப்பிட',
  'பிறப்பு',
  'ஈ-சேவை',
  'இசேவை',
  'விண்ணப்ப',
  'சர்டிபிகேட்',
  'प्रमाण',
  'सर्टिफिकेट',
  'आय',
  'जाति',
  'निवास',
  'जन्म',
  'आवेदन',
];

const BILL_PAY_ASCII = [
  'pay',
  'payment',
  'upi',
  'gpay',
  'phonepe',
  'paytm',
  'settle',
  'kattu',
  'kattanum',
  'katta',
  'kattalam',
  'kattunga',
  'bharna',
  'bharo',
  'bhar do',
  'bhugtan',
  'jama',
  'chuka',
];

const BILL_PAY_INDIC = [
  'கட்ட',
  'கட்டு',
  'கட்டணும்',
  'கட்டலாம்',
  'கட்டுங்க',
  'கட்டுங்கள்',
  'கட்டிடு',
  'யுபிஐ',
  'भरना',
  'भरो',
  'भर दो',
  'भर दीजिए',
  'पे कर दो',
  'भुगतान',
  'जमा कर',
  'पेमेंट',
];

const BILL_STATUS_ASCII = [
  'bill',
  'bills',
  'billu',
  'electricity',
  'electric',
  'power',
  'current',
  'eb',
  'tneb',
  'tangedco',
  'meter',
  'due',
  'balance',
  'amount',
  'how much',
  'status',
  'minsaram',
  'minsaaram',
  'karant',
  'evlo',
  'evvalavu',
  'baaki',
  'baki',
  'bijli',
  'bijlee',
  'kitna',
  'kitne',
  'bakaya',
  'rashi',
];

const BILL_STATUS_INDIC = [
  'பில்',
  'மின்சார',
  'மின்',
  'கரண்ட்',
  'கரன்ட்',
  'இபி',
  'எவ்வளவு',
  'பாக்கி',
  'நிலுவை',
  'बिल',
  'बिजली',
  'करंट',
  'मीटर',
  'कितना',
  'कितने',
  'बकाया',
  'बाकी',
  'राशि',
];

const PAID_INQUIRY_PHRASES = [
  'already paid',
  'paid or not',
  'is it paid',
  'bill paid',
  'is my bill paid',
  'paid status',
  'கட்டியாச்சா',
  'கட்டிட்டேனா',
  'जमा हुआ',
];

const MENU_ASCII = [
  'go back',
  'back',
  'start over',
  'start again',
  'restart',
  'menu',
  'main menu',
  'home',
  'cancel',
  'stop',
  'mudhal irundhu',
  'wapas',
  'peeche',
];

const MENU_INDIC = [
  'முதலில் இருந்து',
  'திரும்ப',
  'மெனு',
  'நிறுத்து',
  'रुको',
  'वापस',
  'मेनू',
  'शुरू से',
  'बंद करो',
  'पीछे',
];

const HINDI_BAS_RE = /(?:^|[\s.,!?'"-])बस(?:$|[\s.,!?'"-])/u;

export function isMenuCommand(
  utterance: string,
  options?: { allowPodhum?: boolean },
): boolean {
  const lower = utterance.replace(/[’‘]/g, "'").toLowerCase().trim();
  if (!lower) return false;
  if (hasAsciiWord(lower, MENU_ASCII)) return true;
  if (hasSubstring(lower, MENU_INDIC)) return true;
  if (
    options?.allowPodhum !== false &&
    (lower.includes('போதும்') ||
      hasAsciiWord(lower, ['podhum']) ||
      HINDI_BAS_RE.test(lower))
  ) {
    return true;
  }
  return false;
}

const CLOSING_ASCII = [
  "that's all",
  'thats all',
  'nothing else',
  'nothing',
  'no thanks',
  'thank you',
  'thanks',
  'goodbye',
  'bye',
  'done',
  'finished',
  'that is it',
  "i'm done",
  'im done',
  'dhanyavad',
  'shukriya',
  'nandri',
  'podhum',
];

const CLOSING_INDIC = [
  'போதும்',
  'ஒன்றுமில்லை',
  'ஒண்ணும் இல்ல',
  'நன்றி',
  'வேறு எதுவும் இல்லை',
  'இவ்வளவுதான்',
  'धन्यवाद',
  'शुक्रिया',
  'बस इतना ही',
  'कुछ नहीं',
  'और कुछ नहीं',
  'ठीक है बस',
];

export function isClosingPhrase(utterance: string): boolean {
  const lower = utterance.replace(/[’‘]/g, "'").toLowerCase().trim();
  if (!lower) return false;
  return (
    hasAsciiWord(lower, CLOSING_ASCII) ||
    hasSubstring(lower, CLOSING_INDIC) ||
    HINDI_BAS_RE.test(lower)
  );
}

export interface DetectIntentOptions {
  expectingYesNo?: boolean;
}

export function detectIntent(utterance: string, options?: DetectIntentOptions): Intent {
  const lower = utterance.replace(/[’‘]/g, "'").toLowerCase().trim();
  if (!lower) return 'unknown';

  const hasNegation =
    hasAsciiWord(lower, NEGATION_ASCII) || hasSubstring(lower, NEGATION_INDIC);
  const hasYes =
    hasAsciiWord(lower, YES_ASCII) || hasSubstring(lower, YES_INDIC);

  if (options?.expectingYesNo) {
    if (hasNegation) return 'no';
    if (
      hasYes ||
      hasAsciiWord(lower, CONFIRM_YES_ASCII) ||
      hasSubstring(lower, CONFIRM_YES_INDIC)
    ) {
      return 'yes';
    }
  }

  // Negated actions like "don't pay" / "cancel payment" -> no
  if (hasNegation && (hasAsciiWord(lower, ['pay', 'upi', 'kattu', 'bharo', 'bharna']) || hasSubstring(lower, ['கட்ட', 'भर']))) {
    return 'no';
  }

  if (
    hasSubstring(lower, COMPLAINT_PHRASES) ||
    hasAsciiWord(lower, COMPLAINT_ASCII) ||
    hasSubstring(lower, COMPLAINT_INDIC)
  ) {
    return 'complaint';
  }

  if (hasAsciiWord(lower, CERT_ASCII) || hasSubstring(lower, CERT_INDIC)) {
    return 'certificate_status';
  }

  const isPaidInquiry =
    hasSubstring(lower, PAID_INQUIRY_PHRASES) &&
    !hasAsciiWord(lower, ['pay', 'upi', 'kattu', 'kattanum', 'bharo', 'bharna']);

  if (!isPaidInquiry && (hasAsciiWord(lower, BILL_PAY_ASCII) || hasSubstring(lower, BILL_PAY_INDIC))) {
    return 'bill_pay';
  }

  if (hasAsciiWord(lower, BILL_STATUS_ASCII) || hasSubstring(lower, BILL_STATUS_INDIC) || isPaidInquiry) {
    return 'bill_status';
  }

  if (hasNegation) return 'no';
  if (hasYes) return 'yes';

  return 'unknown';
}

const TANGLISH_MARKERS = [
  'vanakkam',
  'billu',
  'minsaram',
  'minsaaram',
  'kattu',
  'kattanum',
  'kattunga',
  'kattalam',
  'evlo',
  'evvalavu',
  'sollu',
  'sollunga',
  'paaru',
  'paru',
  'paakkanum',
  'aama',
  'aamam',
  'illa',
  'illai',
  'vendam',
  'venam',
  'seri',
  'sari',
  'saringa',
  'sandridhazh',
  'sanridhazh',
  'sandrithal',
  'varumanam',
  'vinnappam',
  'onnu',
  'ondru',
  'rendu',
  'irandu',
  'moonu',
  'moondru',
  'naalu',
  'naanku',
  'anju',
  'aindhu',
  'aaru',
  'ezhu',
  'ettu',
  'onbadhu',
  'poojyam',
  'minthadai',
  'pochu',
  'pugar',
  'pugaar',
  'irundhu',
  'nandri',
  'podhum',
];

const HINGLISH_MARKERS = [
  'namaste',
  'bijli',
  'bijlee',
  'kitna',
  'kitne',
  'batao',
  'bataiye',
  'bharna',
  'bharo',
  'bhugtan',
  'haan',
  'hanji',
  'haanji',
  'nahi',
  'nahin',
  'theek',
  'thik',
  'praman',
  'pramanpatra',
  'aay',
  'aavedan',
  'mera',
  'meri',
  'dikhao',
  'dekhna',
  'shunya',
  'ek',
  'teen',
  'char',
  'chaar',
  'paanch',
  'panch',
  'chhe',
  'saat',
  'aath',
  'nau',
  'gayi',
  'gai',
  'shikayat',
  'shikaayat',
  'wapas',
  'peeche',
  'dhanyavad',
  'shukriya',
];

const EXPLICIT_LANG_PHRASES: Array<{ lang: Lang; pattern: RegExp }> = [
  {
    lang: 'ta',
    pattern:
      /\b(?:speak\s+tamil|in\s+tamil|switch\s+to\s+tamil|tamil\s+please|tamizh\s+please)\b|தமிழில்(?:\s+பேசு|\s+பேசுங்கள்)?/i,
  },
  {
    lang: 'hi',
    pattern:
      /\b(?:speak\s+hindi|in\s+hindi|switch\s+to\s+hindi|hindi\s+mein(?:\s+bolo)?|hindi\s+please)\b|हिन्दी\s+में(?:\s+बोलो|\s+बोलिए)?|हिंदी\s+में(?:\s+बोलो|\s+बोलिए)?/i,
  },
  {
    lang: 'en',
    pattern:
      /\b(?:speak\s+english|in\s+english|switch\s+to\s+english|english\s+please)\b|இங்கிலீஷில்\s+பேசு|ஆங்கிலத்தில்\s+பேசு|इंग्लिश\s+में(?:\s+बोलो)?|अंग्रेजी\s+में(?:\s+बोलो)?/i,
  },
];

/**
 * Detects an explicit request to switch conversation language (e.g. "Hindi", "हिंदी",
 * "தமிழ்", "Tamil", "English", "speak Hindi", "தமிழில் பேசு").
 * Does NOT trigger on yes/no, digits, or casual Romanized words.
 */
export function detectExplicitLanguageRequest(
  utterance: string,
): { lang: Lang; pure: boolean } | null {
  const trimmed = utterance.normalize('NFC').trim();
  if (!trimmed) return null;

  const stripped = trimmed
    .replace(
      /^(?:please\s+|pls\s+|kindly\s+|switch\s+to\s+|change\s+to\s+|use\s+|speak\s+|in\s+)/i,
      '',
    )
    .replace(/\s+(?:please|pls|பேசு|பேசுங்கள்|बोलो|बोलिए)$/iu, '')
    .replace(/[.!?]+$/g, '')
    .trim();

  const pureMatch = detectLanguageChoice(stripped);
  if (pureMatch && stripped.split(/\s+/).length <= 2) {
    return { lang: pureMatch, pure: true };
  }

  for (const entry of EXPLICIT_LANG_PHRASES) {
    if (entry.pattern.test(trimmed)) {
      const remainder = trimmed
        .replace(entry.pattern, ' ')
        .replace(/[,.;:!?]+/g, ' ')
        .trim();
      return { lang: entry.lang, pure: remainder.length === 0 };
    }
  }

  return null;
}

/**
 * Detects language from script or clear Tanglish/Hinglish words.
 * Falls back to the caller's active language when ambiguous/ASCII English.
 */
export function detectSpokenLang(utterance: string, fallback: Lang): Lang {
  if (/[\u0B80-\u0BFF]/.test(utterance)) return 'ta';
  if (/[\u0900-\u097F]/.test(utterance)) return 'hi';

  const lower = utterance.toLowerCase();
  if (hasAsciiWord(lower, TANGLISH_MARKERS)) return 'ta';
  if (hasAsciiWord(lower, HINGLISH_MARKERS)) return 'hi';

  return fallback;
}
