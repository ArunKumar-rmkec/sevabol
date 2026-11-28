import type { Language } from '../types';

export interface DigitParse {
  digits: string;
  /** 0 when nothing was heard. Lower when an ambiguous word such as English "do" was used. */
  confidence: number;
}

const TAMIL_DIGITS = '௦௧௨௩௪௫௬௭௮௯';
const DEVANAGARI_DIGITS = '०१२३४५६७८९';

/**
 * Single-token digit words. Values may be one digit ("one" → 1) or a
 * complete number ("twelve" → 12, "इक्कीस" → 21, "பத்து" → 10).
 */
const WORDS: Record<string, string> = {
  zero: '0',
  nought: '0',
  naught: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
  eleven: '11',
  twelve: '12',
  thirteen: '13',
  fourteen: '14',
  fifteen: '15',
  sixteen: '16',
  seventeen: '17',
  eighteen: '18',
  nineteen: '19',
  siks: '6',
  fore: '4',

  onnu: '1',
  ondru: '1',
  rendu: '2',
  irandu: '2',
  moonu: '3',
  moondru: '3',
  moonru: '3',
  naalu: '4',
  naangu: '4',
  nal: '4',
  anju: '5',
  ainthu: '5',
  aintu: '5',
  aaru: '6',
  ezhu: '7',
  elu: '7',
  yezhu: '7',
  ettu: '8',
  onpathu: '9',
  onbathu: '9',
  ombathu: '9',
  ombadhu: '9',
  poojyam: '0',
  pujyam: '0',
  poojium: '0',
  suzhiyam: '0',
  pathu: '10',
  patthu: '10',
  irupathu: '20',
  muppathu: '30',
  narpathu: '40',
  aimpathu: '50',
  arupathu: '60',
  ezhupathu: '70',
  enpathu: '80',
  thonnuru: '90',

  ek: '1',
  char: '4',
  chaar: '4',
  panch: '5',
  paanch: '5',
  chhe: '6',
  chhah: '6',
  cheh: '6',
  saat: '7',
  aath: '8',
  aat: '8',
  nau: '9',
  nao: '9',
  shunya: '0',
  sunya: '0',
  das: '10',
  dus: '10',
  gyarah: '11',
  barah: '12',
  bees: '20',
  tees: '30',
  chalis: '40',
  pachas: '50',
  pachaas: '50',
  sattar: '70',
  assi: '80',
  nabbe: '90',

  பூஜ்யம்: '0',
  பூஜ்ஜியம்: '0',
  சுழியம்: '0',
  ஜீரோ: '0',
  சீரோ: '0',
  ஒன்று: '1',
  ஒன்னு: '1',
  இரண்டு: '2',
  ரெண்டு: '2',
  மூன்று: '3',
  மூணு: '3',
  நான்கு: '4',
  நாலு: '4',
  ஐந்து: '5',
  அஞ்சு: '5',
  ஆறு: '6',
  ஆரு: '6',
  ஏழு: '7',
  எட்டு: '8',
  ஒன்பது: '9',
  ஒம்பது: '9',
  ஒம்புது: '9',
  பத்து: '10',
  இருபது: '20',
  முப்பது: '30',
  நாற்பது: '40',
  ஐம்பது: '50',
  அறுபது: '60',
  எழுபது: '70',
  எண்பது: '80',
  தொண்ணூறு: '90',

  शून्य: '0',
  एक: '1',
  दो: '2',
  तीन: '3',
  चार: '4',
  पांच: '5',
  पाँच: '5',
  छह: '6',
  छे: '6',
  छः: '6',
  सात: '7',
  आठ: '8',
  नौ: '9',
  दस: '10',
  ग्यारह: '11',
  बारह: '12',
  तेरह: '13',
  चौदह: '14',
  पंद्रह: '15',
  पन्द्रह: '15',
  सोलह: '16',
  सत्रह: '17',
  अठारह: '18',
  उन्नीस: '19',
  बीस: '20',
  इक्कीस: '21',
  बाईस: '22',
  तेईस: '23',
  चौबीस: '24',
  पच्चीस: '25',
  छब्बीस: '26',
  सत्ताईस: '27',
  अट्ठाईस: '28',
  उनतीस: '29',
  तीस: '30',
  इकतीस: '31',
  बत्तीस: '32',
  तैंतीस: '33',
  चौंतीस: '34',
  पैंतीस: '35',
  छत्तीस: '36',
  सैंतीस: '37',
  अड़तीस: '38',
  उनतालीस: '39',
  चालीस: '40',
  इकतालीस: '41',
  बयालीस: '42',
  तैंतालीस: '43',
  चवालीस: '44',
  पैंतालीस: '45',
  छियालीस: '46',
  सैंतालीस: '47',
  अड़तालीस: '48',
  उनचास: '49',
  पचास: '50',
  इक्यावन: '51',
  बावन: '52',
  तिरपन: '53',
  चौवन: '54',
  पचपन: '55',
  छप्पन: '56',
  सत्तावन: '57',
  अट्ठावन: '58',
  उनसठ: '59',
  साठ: '60',
  इकसठ: '61',
  बासठ: '62',
  तिरसठ: '63',
  चौंसठ: '64',
  पैंसठ: '65',
  छियासठ: '66',
  सड़सठ: '67',
  अड़सठ: '68',
  उनहत्तर: '69',
  सत्तर: '70',
  इकहत्तर: '71',
  बहत्तर: '72',
  तिहत्तर: '73',
  चौहत्तर: '74',
  पचहत्तर: '75',
  छिहत्तर: '76',
  सतहत्तर: '77',
  अठहत्तर: '78',
  उन्यासी: '79',
  अस्सी: '80',
  इक्यासी: '81',
  बयासी: '82',
  तिरासी: '83',
  चौरासी: '84',
  पचासी: '85',
  छियासी: '86',
  सत्तासी: '87',
  अट्ठासी: '88',
  नवासी: '89',
  नब्बे: '90',
  इक्यानवे: '91',
  बानवे: '92',
  तिरानवे: '93',
  चौरानवे: '94',
  पचानवे: '95',
  छियानवे: '96',
  सत्तानवे: '97',
  अट्ठानवे: '98',
  निन्यानवे: '99',
};

/**
 * Latin words that are digits only when the rest of the utterance is numeric.
 * "do" is Hindi 2 and also an English verb. "oh" is 0 and also an interjection.
 */
const AMBIGUOUS: Record<string, string> = {
  oh: '0',
  o: '0',
  won: '1',
  do: '2',
  too: '2',
  tin: '3',
  teen: '3',
  tree: '3',
  che: '6',
  sex: '6',
  ate: '8',
};

const EN_TENS: Record<string, number> = {
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

/** Tamil "இருபத்தி மூன்று" = 23. The stem supplies the tens digit. */
const TAMIL_STEMS: Record<string, string> = {
  இருபத்து: '2',
  இருபத்தி: '2',
  முப்பத்து: '3',
  முப்பத்தி: '3',
  நாற்பத்து: '4',
  நாற்பத்தி: '4',
  ஐம்பத்து: '5',
  ஐம்பத்தி: '5',
  அறுபத்து: '6',
  அறுபத்தி: '6',
  எழுபத்து: '7',
  எழுபத்தி: '7',
  எண்பத்து: '8',
  எண்பத்தி: '8',
  தொண்ணூற்று: '9',
  தொண்ணூற்றி: '9',
  irupathi: '2',
  muppathi: '3',
  narpathi: '4',
  aimpathi: '5',
  arupathi: '6',
  ezhupathi: '7',
  enpathi: '8',
  thonnootri: '9',
};

const DOUBLES = new Set(['double', 'doubles', 'twice', 'இரட்டை', 'டபுள்', 'डबल']);
const TRIPLES = new Set(['triple', 'triples', 'டிரிபிள்', 'ट्रिपल']);

const FILLERS = new Set([
  'a',
  'an',
  'the',
  'my',
  'your',
  'our',
  'me',
  'i',
  'im',
  'is',
  'are',
  'am',
  'was',
  'be',
  'to',
  'of',
  'on',
  'in',
  'with',
  'and',
  'for',
  'it',
  'that',
  'this',
  'please',
  'pls',
  'uh',
  'um',
  'ah',
  'hello',
  'hey',
  'number',
  'numbers',
  'digit',
  'digits',
  'consumer',
  'rupee',
  'rupees',
  'rs',
  'inr',
  'hundred',
  'thousand',
  'en',
  'mera',
  'meri',
  'mujhe',
  'hai',
  'hain',
  'ka',
  'ki',
  'ke',
  'ko',
  'se',
  'mein',
  'nu',
  'la',
  'ji',
  'bhai',
  'anna',
  'akka',
  'sir',
  'nambar',
  'nanbar',
  'sollu',
  'sollunga',
  'pannunga',
  'என்',
  'எண்',
  'நம்பர்',
  'नंबर',
  'नम्बर',
  'है',
  'मेरा',
  'मेरी',
  'का',
  'की',
  'के',
  'को',
  'से',
  'ரூபாய்',
  'रुपये',
  'रुपया',
  'பில்',
  'बिल',
  'bill',
]);

const SPOKEN: Record<Language, readonly string[]> = {
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'],
  ta: ['பூஜ்யம்', 'ஒன்று', 'இரண்டு', 'மூன்று', 'நான்கு', 'ஐந்து', 'ஆறு', 'ஏழு', 'எட்டு', 'ஒன்பது'],
  hi: ['शून्य', 'एक', 'दो', 'तीन', 'चार', 'पांच', 'छह', 'सात', 'आठ', 'नौ'],
};

function numberTokens(input: string): string[] {
  const mapped = input
    .normalize('NFKC')
    .replace(/[௦-௯]/g, (ch) => String(TAMIL_DIGITS.indexOf(ch)))
    .replace(/[०-९]/g, (ch) => String(DEVANAGARI_DIGITS.indexOf(ch)))
    .toLowerCase();
  return mapped
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .replace(/(\d)/g, ' $1 ')
    .split(/\s+/)
    .filter(Boolean);
}

function oneDigit(token: string, allowAmbiguous: boolean): string | null {
  if (!token) return null;
  if (/^\d$/.test(token)) return token;
  const known = WORDS[token];
  if (known && known.length === 1) return known;
  if (allowAmbiguous) {
    const ambiguous = AMBIGUOUS[token];
    if (ambiguous && ambiguous.length === 1) return ambiguous;
  }
  return null;
}

function ambiguousAllowed(tokens: string[]): boolean {
  let unambiguous = 0;
  let ambiguous = 0;
  let operator = false;
  for (const token of tokens) {
    if (FILLERS.has(token)) continue;
    if (DOUBLES.has(token) || TRIPLES.has(token)) {
      operator = true;
      continue;
    }
    if (TAMIL_STEMS[token] || token in EN_TENS || WORDS[token] || /^\d+$/.test(token)) {
      unambiguous += 1;
    } else if (AMBIGUOUS[token]) {
      ambiguous += 1;
    }
  }
  return unambiguous > 0 || ambiguous >= 2 || (operator && ambiguous >= 1);
}

/**
 * Pull a digit string out of a spoken utterance.
 * Unknown words are skipped, so "my number is one two moonu" yields 123.
 * Compound English ("twenty three") and Tamil ("இருபத்தி மூன்று") collapse
 * to two digits. "double" / "triple" repeat the next digit.
 */
export function extractDigits(utterance: string): DigitParse {
  const tokens = numberTokens(utterance);
  if (tokens.length === 0) return { digits: '', confidence: 0 };

  const allowAmbiguous = ambiguousAllowed(tokens);
  let digits = '';
  let usedAmbiguous = false;
  let unknown = 0;

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i] ?? '';
    if (FILLERS.has(token)) continue;

    if (DOUBLES.has(token) || TRIPLES.has(token)) {
      const times = DOUBLES.has(token) ? 2 : 3;
      const next = tokens[i + 1] ?? '';
      const digit = oneDigit(next, allowAmbiguous);
      if (digit) {
        digits += digit.repeat(times);
        if (AMBIGUOUS[next]) usedAmbiguous = true;
        i += 1;
        continue;
      }
      unknown += 1;
      continue;
    }

    const stem = TAMIL_STEMS[token];
    if (stem) {
      const next = tokens[i + 1] ?? '';
      const ones = oneDigit(next, allowAmbiguous);
      if (ones && ones !== '0') {
        digits += stem + ones;
        if (AMBIGUOUS[next]) usedAmbiguous = true;
        i += 1;
        continue;
      }
      digits += `${stem}0`;
      continue;
    }

    if (token in EN_TENS) {
      const tens = EN_TENS[token] ?? 0;
      const next = tokens[i + 1] ?? '';
      const ones = oneDigit(next, allowAmbiguous);
      if (ones && ones !== '0') {
        digits += String(tens + Number(ones));
        if (AMBIGUOUS[next]) usedAmbiguous = true;
        i += 1;
        continue;
      }
      digits += String(tens);
      continue;
    }

    const known = WORDS[token];
    if (known) {
      digits += known;
      continue;
    }

    if (allowAmbiguous && AMBIGUOUS[token]) {
      digits += AMBIGUOUS[token];
      usedAmbiguous = true;
      continue;
    }

    if (/^\d+$/.test(token)) {
      digits += token;
      continue;
    }

    unknown += 1;
  }

  if (!digits) return { digits: '', confidence: 0 };
  const confidence = usedAmbiguous ? 0.72 : unknown > 0 ? 0.84 : 0.96;
  return { digits, confidence };
}

export function groupDigits(digits: string, size = 3): string {
  const parts: string[] = [];
  for (let i = 0; i < digits.length; i += size) parts.push(digits.slice(i, i + size));
  return parts.join(' ');
}

export function speakDigits(digits: string, language: Language): string {
  const names = SPOKEN[language];
  return [...digits].map((digit) => names[Number(digit)] ?? digit).join(' ');
}
