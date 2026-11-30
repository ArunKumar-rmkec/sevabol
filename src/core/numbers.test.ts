import { describe, expect, it } from 'vitest';
import {
  applyPartialCorrection,
  extractDigits,
  formatDigitsInGroupsOfThree,
  formatForReadback,
  parsePartialCorrection,
} from './numbers';

describe('extractDigits', () => {
  it('extracts 12-digit consumer number spoken entirely in Tamil script words', () => {
    const utterance =
      'பூஜ்ஜியம் நான்கு ஒன்று இரண்டு மூன்று நான்கு ஐந்து ஆறு ஏழு எட்டு ஒன்பது பூஜ்ஜியம்';
    expect(extractDigits(utterance, 'ta')).toBe('041234567890');
  });

  it('extracts colloquial Tamil number words', () => {
    const utterance =
      'பூஜ்யம் அஞ்சு ஒன்பது எட்டு ஏழு ஆறு அஞ்சு நாலு மூணு ரெண்டு ஒண்ணு பூஜ்யம்';
    expect(extractDigits(utterance, 'ta')).toBe('059876543210');
  });

  it('extracts 12-digit consumer number spoken in Tanglish', () => {
    const utterance =
      'poojyam naalu onnu rendu moonu naalu anju aaru ezhu ettu onbadhu poojyam';
    expect(extractDigits(utterance, 'ta')).toBe('041234567890');
  });

  it('extracts 12-digit consumer number spoken entirely in Hindi Devanagari words', () => {
    const utterance =
      'शून्य चार एक दो तीन चार पाँच छह सात आठ नौ शून्य';
    expect(extractDigits(utterance, 'hi')).toBe('041234567890');
  });

  it('extracts 12-digit consumer number spoken in Hinglish', () => {
    const utterance =
      'shunya char ek do teen char paanch chhe saat aath nau shunya';
    expect(extractDigits(utterance, 'hi')).toBe('041234567890');
  });

  it('handles English double and triple multipliers', () => {
    expect(
      extractDigits('zero four one two three four double five six triple zero', 'en'),
    ).toBe('041234556000');
    expect(extractDigits('double oh seven', 'en')).toBe('007');
    expect(extractDigits('triple nine', 'en')).toBe('999');
  });

  it('handles mixed digits and words across languages', () => {
    expect(extractDigits('0412 double 3 456 triple 0', 'en')).toBe('041233456000');
    expect(extractDigits('என் நம்பர் 0412 மூன்று நான்கு 567890', 'ta')).toBe(
      '041234567890',
    );
    expect(extractDigits('मेरा नंबर 0412 तीन चार 567890 है', 'hi')).toBe(
      '041234567890',
    );
  });

  it('normalizes Tamil and Devanagari native numeral digits', () => {
    expect(extractDigits('௦௪௧௨௩௪௫௬௭௮௯௦')).toBe('041234567890');
    expect(extractDigits('०४१२३४५६७८९०')).toBe('041234567890');
  });

  it('handles English and Tamil tens composition', () => {
    expect(extractDigits('zero four twelve thirty four fifty six seventy eight ninety', 'en')).toBe(
      '041234567890',
    );
    expect(extractDigits('இருபத்தி மூணு', 'ta')).toBe('23');
  });

  it('does not treat English "do" or Tamil "oru" as digits in non-number sentences', () => {
    expect(extractDigits('what do I need to pay', 'en')).toBe('');
    expect(extractDigits('ஒரு பில் பார்க்கணும்', 'ta')).toBe('');
  });

  it('extracts spaced digits and digits separated by hyphens, commas, and dots', () => {
    expect(extractDigits('4 1 2 3')).toBe('4123');
    expect(extractDigits('041-234-567-890')).toBe('041234567890');
    expect(extractDigits('4, 1, 2, 3')).toBe('4123');
    expect(extractDigits('4.1.2.3')).toBe('4123');
    expect(extractDigits('௦ ௪ ௧-௨,௩.௪')).toBe('041234');
    expect(extractDigits('०-४, १.२ ३')).toBe('04123');
  });

  it('treats oh/o/ஓ/ओ as zero only in digit-run context', () => {
    expect(extractDigits('oh')).toBe('');
    expect(extractDigits('o')).toBe('');
    expect(extractDigits('ஓ')).toBe('');
    expect(extractDigits('ओ')).toBe('');
    expect(extractDigits('oh check my bill', 'en')).toBe('');
    expect(extractDigits('ஓ என் பில் பார்க்கணும்', 'ta')).toBe('');
    expect(extractDigits('ओ मेरा बिल बताओ', 'hi')).toBe('');

    expect(extractDigits('four oh one two', 'en')).toBe('4012');
    expect(extractDigits('five oh oh', 'en')).toBe('500');
    expect(extractDigits('oh oh seven', 'en')).toBe('007');
    expect(extractDigits('o four o one', 'en')).toBe('0401');
    expect(extractDigits('நான்கு ஓ ஒன்று', 'ta')).toBe('401');
    expect(extractDigits('चार ओ एक', 'hi')).toBe('401');
    expect(extractDigits('டபிள் ஓ ஏழு', 'ta')).toBe('007');
    expect(extractDigits('डबल ओ सात', 'hi')).toBe('007');
  });

  it('handles double and triple multipliers in Tamil and Hindi', () => {
    expect(extractDigits('டபிள் ஐந்து', 'ta')).toBe('55');
    expect(extractDigits('டிரிபிள் பூஜ்ஜியம்', 'ta')).toBe('000');
    expect(extractDigits('ட்ரிப்பிள் மூன்று', 'ta')).toBe('333');
    expect(extractDigits('डबल पांच', 'hi')).toBe('55');
    expect(extractDigits('ट्रिपल शून्य', 'hi')).toBe('000');
    expect(extractDigits('041234 डबल 5 6 ट्रिपल 0', 'hi')).toBe('041234556000');
  });

  it('extracts Hindi compound number words 11-99, Tamil tens, and English pairs (C6)', () => {
    expect(extractDigits('चौंतीस', 'hi')).toBe('34');
    expect(extractDigits('ग्यारह बाईस तैंतीस चवालीस पचपन छियासठ सतहत्तर अट्ठासी निन्यानवे', 'hi')).toBe(
      '112233445566778899',
    );
    expect(extractDigits('चौदह सत्ताईस उनतालीस तिरपन चौंसठ अठहत्तर नवासी', 'hi')).toBe('14273953647889');
    expect(extractDigits('gyarah barah chauntis chhappan ninyanwe', 'hi')).toBe('1112345699');
    expect(
      extractDigits('பத்து பதினொன்று பன்னிரண்டு இருபது முப்பது நாற்பது ஐம்பது அறுபது எழுபது எண்பது தொண்ணூறு', 'ta'),
    ).toBe('1011122030405060708090');
    expect(extractDigits('twelve thirty four', 'en')).toBe('1234');
  });
});

describe('partial digit correction parsing', () => {
  it('parses and applies last/first corrections across English, Tamil, and Hindi', () => {
    expect(parsePartialCorrection('last four digits are 7 8 9 0')).toEqual({
      position: 'last',
      count: 4,
      digits: '7890',
    });
    expect(applyPartialCorrection('041234561111', 'last four digits are 7 8 9 0')).toBe(
      '041234567890',
    );
    expect(applyPartialCorrection('999234567890', 'first three digits are 0 4 1')).toBe(
      '041234567890',
    );
    expect(applyPartialCorrection('041234561111', 'கடைசி நான்கு இலக்கம் 7 8 9 0')).toBe(
      '041234567890',
    );
    expect(
      applyPartialCorrection(
        '041234561111',
        'கடைசி நான்கு இலக்கம் ஏழு எட்டு ஒன்பது பூஜ்ஜியம்',
      ),
    ).toBe('041234567890');
    expect(applyPartialCorrection('999234567890', 'முதல் மூன்று இலக்கம் 0 4 1')).toBe(
      '041234567890',
    );
    expect(applyPartialCorrection('041234561111', 'आखिरी चार अंक 7 8 9 0')).toBe(
      '041234567890',
    );
    expect(
      applyPartialCorrection('041234561111', 'आखिरी चार अंक सात आठ नौ शून्य'),
    ).toBe('041234567890');
    expect(applyPartialCorrection('999234567890', 'पहले तीन अंक 0 4 1')).toBe(
      '041234567890',
    );
    expect(applyPartialCorrection('041234561111', 'last 7 8 9 0')).toBe('041234567890');
    expect(applyPartialCorrection('041234561111', 'last four digits are 7 8')).toBeNull();
  });
});

describe('formatDigitsInGroupsOfThree and formatForReadback', () => {
  it('formats 12-digit numbers in space-separated groups of three', () => {
    expect(formatDigitsInGroupsOfThree('041234567890')).toBe('041 234 567 890');
    expect(formatDigitsInGroupsOfThree('9840123456')).toBe('984 012 345 6');
  });

  it('formats 12-digit as 3-3-3-3, 10-digit as 5-5, and 8-digit as 4-4 for readback (C5)', () => {
    expect(formatForReadback('041234567890')).toBe('041 234 567 890');
    expect(formatForReadback('9840123456')).toBe('98401 23456');
    expect(formatForReadback('20260101')).toBe('2026 0101');
    expect(formatForReadback('48213')).toBe('482 13');
  });
});
