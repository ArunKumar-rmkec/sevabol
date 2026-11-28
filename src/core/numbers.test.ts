import { describe, expect, it } from 'vitest';
import { extractDigits, formatDigitsInGroupsOfThree } from './numbers';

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
});

describe('formatDigitsInGroupsOfThree', () => {
  it('formats 12-digit numbers in space-separated groups of three', () => {
    expect(formatDigitsInGroupsOfThree('041234567890')).toBe('041 234 567 890');
    expect(formatDigitsInGroupsOfThree('9840123456')).toBe('984 012 345 6');
  });
});
