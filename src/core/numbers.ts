import type { Lang } from './types';

const UNICODE_DIGIT_MAP: Record<string, string> = {
  '௦': '0',
  '௧': '1',
  '௨': '2',
  '௩': '3',
  '௪': '4',
  '௫': '5',
  '௬': '6',
  '௭': '7',
  '௮': '8',
  '௯': '9',
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

const SINGLE_DIGIT_WORDS: Record<string, string> = {
  // English
  zero: '0',
  nil: '0',
  naught: '0',
  nought: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',

  // Tamil script
  'பூஜ்ஜியம்': '0',
  'பூஜ்யம்': '0',
  'பூச்சியம்': '0',
  'சூன்யம்': '0',
  'சைபர்': '0',
  'ஸீரோ': '0',
  'ஜீரோ': '0',
  'ஒன்று': '1',
  'ஒண்ணு': '1',
  'ஒன்னு': '1',
  'இரண்டு': '2',
  'ரெண்டு': '2',
  'ரண்டு': '2',
  'மூன்று': '3',
  'மூணு': '3',
  'மூனு': '3',
  'நான்கு': '4',
  'நாலு': '4',
  'ஐந்து': '5',
  'அஞ்சு': '5',
  'அஞ்சி': '5',
  'ஆறு': '6',
  'ஆரு': '6',
  'ஏழு': '7',
  'ஏலு': '7',
  'எட்டு': '8',
  'ஒன்பது': '9',
  'ஒம்போது': '9',
  'ஒன்போது': '9',
  'ஒம்பது': '9',

  // Tanglish
  poojyam: '0',
  poojjiyam: '0',
  poonjiyam: '0',
  poochiyam: '0',
  sipher: '0',
  ondru: '1',
  onnu: '1',
  onru: '1',
  ondu: '1',
  irandu: '2',
  rendu: '2',
  randu: '2',
  moondru: '3',
  moonru: '3',
  moonu: '3',
  munu: '3',
  naanku: '4',
  nanku: '4',
  naangu: '4',
  nangu: '4',
  naalu: '4',
  nalu: '4',
  aindhu: '5',
  ainthu: '5',
  aindu: '5',
  anju: '5',
  anji: '5',
  aaru: '6',
  aru: '6',
  ezhu: '7',
  eazhu: '7',
  elu: '7',
  yezhu: '7',
  ettu: '8',
  yettu: '8',
  onbadhu: '9',
  onbathu: '9',
  onpathu: '9',
  ombodhu: '9',
  ombathu: '9',
  ombadhu: '9',

  // Hindi Devanagari
  'शून्य': '0',
  'सिफर': '0',
  'सिफ़र': '0',
  'जीरो': '0',
  'ज़ीरो': '0',
  'ज़िरो': '0',
  'एक': '1',
  'दो': '2',
  'तीन': '3',
  'चार': '4',
  'पाँच': '5',
  'पांच': '5',
  'छह': '6',
  'छः': '6',
  'छे': '6',
  'छै': '6',
  'सात': '7',
  'आठ': '8',
  'नौ': '9',

  // Hinglish
  shunya: '0',
  shoonya: '0',
  sifar: '0',
  ek: '1',
  teen: '3',
  tin: '3',
  char: '4',
  chaar: '4',
  paanch: '5',
  panch: '5',
  paach: '5',
  chhah: '6',
  chhe: '6',
  che: '6',
  cheh: '6',
  saat: '7',
  aath: '8',
  ath: '8',
  nau: '9',
};

// Ambiguous words that only act as digits when in a digit-run / adjacent number context
const CONTEXT_SINGLE_DIGIT_WORDS: Record<string, { digit: string; lang: Lang }> = {
  o: { digit: '0', lang: 'en' },
  oh: { digit: '0', lang: 'en' },
  'ஓ': { digit: '0', lang: 'ta' },
  'ओ': { digit: '0', lang: 'hi' },
  'ஒரு': { digit: '1', lang: 'ta' },
  oru: { digit: '1', lang: 'ta' },
  do: { digit: '2', lang: 'hi' },
  sat: { digit: '7', lang: 'hi' },
};

const CONTEXT_ZERO_TOKENS = new Set(['o', 'oh', 'ஓ', 'ओ']);

const TENS_PREFIX_WORDS: Record<string, number> = {
  // English tens (can compose with 1-9, e.g. twenty three -> 23)
  twenty: 20,
  thirty: 30,
  forty: 40,
  fourty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,

  // Tamil combining tens (இருபத்தி மூன்று -> 23)
  'இருபத்தி': 20,
  'இருபத்து': 20,
  'முப்பத்தி': 30,
  'முப்பத்து': 30,
  'நாற்பத்தி': 40,
  'நாப்பத்தி': 40,
  'நாற்பத்து': 40,
  'ஐம்பத்தி': 50,
  'அம்பத்தி': 50,
  'ஐம்பத்து': 50,
  'அறுபத்தி': 60,
  'அறுபத்து': 60,
  'எழுபத்தி': 70,
  'எழுபத்து': 70,
  'எண்பத்தி': 80,
  'எண்பத்து': 80,
  'தொண்ணூற்றி': 90,
  'தொண்ணூத்தி': 90,
  irubaththi: 20,
  irupathi: 20,
  muppaththi: 30,
  muppathi: 30,
  naarpaththi: 40,
  naappaththi: 40,
  nappathi: 40,
  aimbaththi: 50,
  ambathi: 50,
  arubaththi: 60,
  arupathi: 60,
  ezhubaththi: 70,
  elupathi: 70,
  enbaththi: 80,
  embathi: 80,
  thonnootri: 90,
  thonnoothi: 90,
};

const FIXED_MULTI_DIGIT_WORDS: Record<string, string> = {
  // English 10-19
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

  // Tamil 10-90
  'பத்து': '10',
  'பதினொன்று': '11',
  'பதினொண்ணு': '11',
  'பன்னிரண்டு': '12',
  'பன்னெண்டு': '12',
  'பதிமூன்று': '13',
  'பதிமூணு': '13',
  'பதிநான்கு': '14',
  'பதினாலு': '14',
  'பதினைந்து': '15',
  'பதினஞ்சு': '15',
  'பதினாறு': '16',
  'பதினேழு': '17',
  'பதினெட்டு': '18',
  'பத்தொன்பது': '19',
  'இருபது': '20',
  'இருவது': '20',
  'முப்பது': '30',
  'நாற்பது': '40',
  'நாப்பது': '40',
  'ஐம்பது': '50',
  'அம்பது': '50',
  'அறுபது': '60',
  'எழுபது': '70',
  'எண்பது': '80',
  'தொண்ணூறு': '90',
  'தொன்னூறு': '90',
  'பன்னிரெண்டு': '12',

  // Tanglish 10-90
  paththu: '10',
  pathu: '10',
  padhinonnu: '11',
  pannendu: '12',
  pannirandu: '12',
  padhimoonu: '13',
  padhinaalu: '14',
  padhinanju: '15',
  padhinaaru: '16',
  padhinezhu: '17',
  padhinettu: '18',
  paththonbadhu: '19',
  irubadhu: '20',
  irupathu: '20',
  muppadhu: '30',
  muppathu: '30',
  naarpadhu: '40',
  naappadhu: '40',
  nappathu: '40',
  aimbadhu: '50',
  ambadhu: '50',
  ambathu: '50',
  arubadhu: '60',
  arupathu: '60',
  ezhubadhu: '70',
  elupathu: '70',
  enbadhu: '80',
  embathu: '80',
  thonnooru: '90',

  // Hindi 10-99 (Devanagari + common Hinglish)
  'दस': '10',
  'ग्यारह': '11',
  'बारह': '12',
  'तेरह': '13',
  'चौदह': '14',
  'पंद्रह': '15',
  'पन्द्रह': '15',
  'सोलह': '16',
  'सत्रह': '17',
  'अठारह': '18',
  'उन्नीस': '19',
  'बीस': '20',
  'इक्कीस': '21',
  'बाईस': '22',
  'तेईस': '23',
  'चौबीस': '24',
  'पच्चीस': '25',
  'छब्बीस': '26',
  'सत्ताईस': '27',
  'अट्ठाईस': '28',
  'उनतीस': '29',
  'तीस': '30',
  'इकतीस': '31',
  'इकत्तीस': '31',
  'बत्तीस': '32',
  'तैंतीस': '33',
  'चौंतीस': '34',
  'पैंतीस': '35',
  'छत्तीस': '36',
  'सैंतीस': '37',
  'अड़तीस': '38',
  'उनतालीस': '39',
  'चालीस': '40',
  'इकतालीस': '41',
  'बयालीस': '42',
  'तैंतालीस': '43',
  'चवालीस': '44',
  'पैंतालीस': '45',
  'छियालीस': '46',
  'सैंतालीस': '47',
  'अड़तालीस': '48',
  'उनचास': '49',
  'पचास': '50',
  'इक्यावन': '51',
  'बावन': '52',
  'तिरपन': '53',
  'चौवन': '54',
  'पचपन': '55',
  'छप्पन': '56',
  'सत्तावन': '57',
  'अट्ठावन': '58',
  'उनसठ': '59',
  'साठ': '60',
  'इकसठ': '61',
  'बासठ': '62',
  'तिरसठ': '63',
  'चौंसठ': '64',
  'पैंसठ': '65',
  'छियासठ': '66',
  'सड़सठ': '67',
  'अड़सठ': '68',
  'उनहत्तर': '69',
  'सत्तर': '70',
  'इकहत्तर': '71',
  'बहत्तर': '72',
  'तिहत्तर': '73',
  'चौहत्तर': '74',
  'पचहत्तर': '75',
  'छिहत्तर': '76',
  'सतहत्तर': '77',
  'सत्तहत्तर': '77',
  'अठहत्तर': '78',
  'उन्यासी': '79',
  'उन्नासी': '79',
  'अस्सी': '80',
  'इक्यासी': '81',
  'बयासी': '82',
  'तिरासी': '83',
  'चौरासी': '84',
  'पचासी': '85',
  'छियासी': '86',
  'सत्तासी': '87',
  'अट्ठासी': '88',
  'नवासी': '89',
  'नब्बे': '90',
  'इक्यानवे': '91',
  'इक्यानबे': '91',
  'बानवे': '92',
  'बानबे': '92',
  'तिरानवे': '93',
  'तिरानबे': '93',
  'चौरानवे': '94',
  'चौरानबे': '94',
  'पंचानवे': '95',
  'पचानवे': '95',
  'छियानवे': '96',
  'छियानबे': '96',
  'सत्तानवे': '97',
  'सत्तानबे': '97',
  'अट्ठानवे': '98',
  'अट्ठानबे': '98',
  'निन्यानवे': '99',
  'निन्यानबे': '99',
  das: '10',
  gyarah: '11',
  barah: '12',
  terah: '13',
  chaudah: '14',
  pandrah: '15',
  solah: '16',
  satrah: '17',
  atharah: '18',
  unnis: '19',
  bees: '20',
  ikkees: '21',
  ikkis: '21',
  baais: '22',
  bais: '22',
  teis: '23',
  chaubis: '24',
  pachchees: '25',
  pachis: '25',
  chhabbis: '26',
  sattais: '27',
  atthais: '28',
  untis: '29',
  tees: '30',
  iktis: '31',
  battis: '32',
  taintis: '33',
  chauntis: '34',
  paintis: '35',
  chhattis: '36',
  chhatis: '36',
  saintis: '37',
  adtis: '38',
  untalis: '39',
  chalis: '40',
  iktalis: '41',
  bayalis: '42',
  taintalis: '43',
  chawalis: '44',
  paintalis: '45',
  chhiyalis: '46',
  saintalis: '47',
  adtalis: '48',
  unchas: '49',
  pachas: '50',
  ikyawan: '51',
  bawan: '52',
  tirpan: '53',
  chauwan: '54',
  pachpan: '55',
  chhappan: '56',
  sattawan: '57',
  atthawan: '58',
  unsath: '59',
  saath: '60',
  iksath: '61',
  basath: '62',
  tirsath: '63',
  chaunsath: '64',
  painsath: '65',
  chhiyasath: '66',
  sadsath: '67',
  adsath: '68',
  unhattar: '69',
  sattar: '70',
  ikhattar: '71',
  bahattar: '72',
  tihattar: '73',
  chauhattar: '74',
  pachhattar: '75',
  chhihattar: '76',
  sathattar: '77',
  athhattar: '78',
  unyasi: '79',
  assi: '80',
  ikyasi: '81',
  bayasi: '82',
  tirasi: '83',
  chaurasi: '84',
  pachasi: '85',
  chhiyasi: '86',
  sattasi: '87',
  atthasi: '88',
  nawasi: '89',
  nabbe: '90',
  ikyanwe: '91',
  banwe: '92',
  tiranwe: '93',
  chauranwe: '94',
  panchanwe: '95',
  chhiyanwe: '96',
  sattanwe: '97',
  atthanwe: '98',
  ninyanwe: '99',
};

const MULTIPLIER_WORDS: Record<string, number> = {
  double: 2,
  'डबल': 2,
  'डब्बल': 2,
  'டபுள்': 2,
  'டபிள்': 2,
  triple: 3,
  'ट्रिपल': 3,
  'ट्रिप्पल': 3,
  'ट्रीपल': 3,
  'ட்ரிபிள்': 3,
  'டிரிபிள்': 3,
  'ட்ரிப்பிள்': 3,
};

const FIRST_POSITION_WORDS = new Set([
  'first',
  'முதல்',
  'முதல்ல',
  'mudhal',
  'muthal',
  'पहला',
  'पहले',
  'पहली',
  'शुरू',
  'शुरुआत',
  'फर्स्ट',
  'pehla',
  'pehle',
  'pahle',
  'pahla',
]);

const LAST_POSITION_WORDS = new Set([
  'last',
  'கடைசி',
  'கடைசியா',
  'kadaisi',
  'kadasi',
  'आखिरी',
  'आख़िरी',
  'आखरी',
  'अंतिम',
  'अन्तिम',
  'पिछले',
  'पिछला',
  'लास्ट',
  'aakhiri',
  'aakhri',
  'akhiri',
  'akhri',
  'antim',
]);

const DIGIT_UNIT_WORDS = new Set([
  'digit',
  'digits',
  'number',
  'numbers',
  'num',
  'இலக்கம்',
  'இலக்கங்கள்',
  'எண்',
  'எண்கள்',
  'நம்பர்',
  'ilakkam',
  'अंक',
  'अंकों',
  'नंबर',
  'डिजिट',
  'ank',
  'anko',
]);

const CORRECTION_CONNECTORS = new Set([
  'the',
  'of',
  'are',
  'is',
  'were',
  'was',
  'as',
  'to',
  'உள்ள',
  'என்பது',
  'ஆகும்',
  'के',
  'की',
  'का',
  'हैं',
  'है',
  'हो',
]);

function normalizeUnicodeDigits(input: string): string {
  let out = '';
  for (const ch of input) {
    out += UNICODE_DIGIT_MAP[ch] ?? ch;
  }
  return out;
}

function tokenizeNumberUtterance(utterance: string): string[] {
  const normalized = normalizeUnicodeDigits(utterance).normalize('NFC').toLowerCase().trim();
  if (!normalized) return [];

  // Split words and digits cleanly even if glued together (e.g. "123four", "double5")
  return normalized
    .replace(/(\d)([^\d\s,;:.!?/|।\-–—])/g, '$1 $2')
    .replace(/([^\d\s,;:.!?/|।\-–—])(\d)/g, '$1 $2')
    .split(/[\s,;:.!?/|।\-–—'"()]+/)
    .filter(Boolean);
}

function isPureDigits(token: string): boolean {
  return /^\d+$/.test(token);
}

function isStrongNumberToken(token: string): boolean {
  return (
    isPureDigits(token) ||
    token in SINGLE_DIGIT_WORDS ||
    token in TENS_PREFIX_WORDS ||
    token in FIXED_MULTI_DIGIT_WORDS ||
    token in MULTIPLIER_WORDS
  );
}

function hasStrongNumberAhead(tokens: string[], startIndex: number): boolean {
  for (let j = startIndex; j < tokens.length; j++) {
    const t = tokens[j];
    if (CONTEXT_ZERO_TOKENS.has(t)) continue;
    return isStrongNumberToken(t);
  }
  return false;
}

function resolveDigitToken(
  token: string,
  prevToken: string | undefined,
  nextToken: string | undefined,
  inDigitRun: boolean,
  tokens: string[],
  index: number,
): string | null {
  if (isPureDigits(token)) {
    return token;
  }
  if (token in SINGLE_DIGIT_WORDS) {
    return SINGLE_DIGIT_WORDS[token];
  }
  if (token in FIXED_MULTI_DIGIT_WORDS) {
    return FIXED_MULTI_DIGIT_WORDS[token];
  }
  const ctx = CONTEXT_SINGLE_DIGIT_WORDS[token];
  if (ctx) {
    if (CONTEXT_ZERO_TOKENS.has(token)) {
      const connectedToStrong =
        inDigitRun ||
        (prevToken !== undefined && isStrongNumberToken(prevToken)) ||
        hasStrongNumberAhead(tokens, index + 1);
      if (connectedToStrong) {
        return ctx.digit;
      }
      return null;
    }

    const adjacentToNumber =
      (prevToken !== undefined && isStrongNumberToken(prevToken)) ||
      (nextToken !== undefined && isStrongNumberToken(nextToken));
    if (adjacentToNumber) {
      return ctx.digit;
    }
  }
  return null;
}

function extractDigitsFromTokens(rawTokens: string[]): string {
  let result = '';
  let pendingMultiplier = 1;
  let inDigitRun = false;

  for (let i = 0; i < rawTokens.length; i++) {
    const token = rawTokens[i];
    const prev = i > 0 ? rawTokens[i - 1] : undefined;
    const next = i + 1 < rawTokens.length ? rawTokens[i + 1] : undefined;

    if (token in MULTIPLIER_WORDS) {
      pendingMultiplier = MULTIPLIER_WORDS[token];
      continue;
    }

    if (token in TENS_PREFIX_WORDS) {
      const tensVal = TENS_PREFIX_WORDS[token];
      const nextDigit =
        next !== undefined
          ? resolveDigitToken(next, token, rawTokens[i + 2], true, rawTokens, i + 1)
          : null;
      if (nextDigit !== null && nextDigit.length === 1 && nextDigit !== '0') {
        const combined = String(tensVal + Number(nextDigit));
        result +=
          pendingMultiplier > 1
            ? combined[0].repeat(pendingMultiplier) + combined.slice(1)
            : combined;
        pendingMultiplier = 1;
        inDigitRun = true;
        i++; // consume unit token
      } else {
        result += String(tensVal);
        pendingMultiplier = 1;
        inDigitRun = true;
      }
      continue;
    }

    const resolved = resolveDigitToken(token, prev, next, inDigitRun, rawTokens, i);
    if (resolved !== null) {
      if (pendingMultiplier > 1) {
        if (resolved.length === 1) {
          result += resolved.repeat(pendingMultiplier);
        } else {
          result += resolved[0].repeat(pendingMultiplier) + resolved.slice(1);
        }
        pendingMultiplier = 1;
      } else {
        result += resolved;
      }
      inDigitRun = true;
    } else {
      // Non-number word resets pending multiplier and digit run
      pendingMultiplier = 1;
      inDigitRun = false;
    }
  }

  return result;
}

/**
 * Extracts a string of digits from an utterance containing plain digits,
 * Tamil/Hindi/English number words, Tanglish/Hinglish words, or double/triple multipliers.
 */
export function extractDigits(utterance: string, _lang?: Lang): string {
  const rawTokens = tokenizeNumberUtterance(utterance);
  if (rawTokens.length === 0) return '';
  return extractDigitsFromTokens(rawTokens);
}

function parseSmallCountToken(token: string | undefined): number | null {
  if (!token) return null;
  let valStr: string | null = null;
  if (isPureDigits(token)) {
    valStr = token;
  } else if (token in SINGLE_DIGIT_WORDS) {
    valStr = SINGLE_DIGIT_WORDS[token];
  } else if (token in FIXED_MULTI_DIGIT_WORDS) {
    valStr = FIXED_MULTI_DIGIT_WORDS[token];
  } else if (token === 'ஒரு' || token === 'oru') {
    valStr = '1';
  } else if (token === 'do') {
    valStr = '2';
  }
  if (!valStr) return null;
  const num = Number(valStr);
  return num >= 1 && num <= 11 ? num : null;
}

export interface PartialCorrection {
  position: 'first' | 'last';
  count: number;
  digits: string;
}

/**
 * Parses a partial digit correction such as:
 * - "last four digits are 7 8 9 0"
 * - "first three digits are 0 4 1"
 * - "கடைசி நான்கு இலக்கம் 7 8 9 0"
 * - "आखिरी चार अंक 7 8 9 0"
 */
export function parsePartialCorrection(utterance: string): PartialCorrection | null {
  const tokens = tokenizeNumberUtterance(utterance);
  if (tokens.length < 2) return null;

  let posIdx = -1;
  let position: 'first' | 'last' | null = null;
  for (let i = 0; i < tokens.length; i++) {
    if (FIRST_POSITION_WORDS.has(tokens[i])) {
      posIdx = i;
      position = 'first';
      break;
    }
    if (LAST_POSITION_WORDS.has(tokens[i])) {
      posIdx = i;
      position = 'last';
      break;
    }
  }
  if (posIdx === -1 || !position) return null;

  let cursor = posIdx + 1;
  while (cursor < tokens.length && CORRECTION_CONNECTORS.has(tokens[cursor])) {
    cursor++;
  }
  if (cursor >= tokens.length) return null;

  let explicitCount: number | null = null;
  let digitsStartIdx = cursor;

  const countCandidate = parseSmallCountToken(tokens[cursor]);
  if (countCandidate !== null && cursor + 1 < tokens.length) {
    const afterCount = tokens[cursor + 1];
    const remainingDigits = extractDigitsFromTokens(tokens.slice(cursor + 1));
    if (
      DIGIT_UNIT_WORDS.has(afterCount) ||
      CORRECTION_CONNECTORS.has(afterCount) ||
      remainingDigits.length === countCandidate
    ) {
      explicitCount = countCandidate;
      digitsStartIdx = cursor + 1;
    }
  }

  const digits = extractDigitsFromTokens(tokens.slice(digitsStartIdx));
  if (!digits) return null;

  if (explicitCount !== null) {
    if (digits.length !== explicitCount) return null;
    return { position, count: explicitCount, digits };
  }

  return { position, count: digits.length, digits };
}

/**
 * Applies a partial digit correction onto a previously heard number.
 * Returns null if the utterance is not a valid partial correction for previousDigits.
 */
export function applyPartialCorrection(
  previousDigits: string,
  utterance: string,
): string | null {
  const cleanPrev = previousDigits.replace(/\D/g, '');
  if (!cleanPrev) return null;

  const parsed = parsePartialCorrection(utterance);
  if (!parsed) return null;
  if (parsed.digits.length === 0 || parsed.digits.length >= cleanPrev.length) {
    return null;
  }

  if (parsed.position === 'last') {
    return cleanPrev.slice(0, cleanPrev.length - parsed.digits.length) + parsed.digits;
  }
  return parsed.digits + cleanPrev.slice(parsed.digits.length);
}

/**
 * Formats a digit string into space-separated groups of three (e.g. "041 234 567 890").
 */
export function formatDigitsInGroupsOfThree(digits: string): string {
  const clean = digits.replace(/\D/g, '');
  if (!clean) return '';
  const groups: string[] = [];
  for (let i = 0; i < clean.length; i += 3) {
    groups.push(clean.slice(i, i + 3));
  }
  return groups.join(' ');
}

/**
 * Formats digits for read-back and display:
 * - 12-digit consumer numbers -> 3-3-3-3 (e.g. "041 234 567 890")
 * - 10-digit mobile numbers -> 5-5 (e.g. "98401 23456")
 * - 8-digit application numbers -> 4-4 (e.g. "2026 0101")
 * - Other lengths -> groups of 3
 */
export function formatForReadback(digits: string): string {
  const clean = digits.replace(/\D/g, '');
  if (!clean) return '';
  if (clean.length === 8) {
    return `${clean.slice(0, 4)} ${clean.slice(4)}`;
  }
  if (clean.length === 10) {
    return `${clean.slice(0, 5)} ${clean.slice(5)}`;
  }
  return formatDigitsInGroupsOfThree(clean);
}
