import { describe, expect, it } from 'vitest';
import { extractDigits, groupDigits } from './numbers';

describe('extractDigits', () => {
  it('reads twelve English digit words', () => {
    expect(extractDigits('one two three four five six seven eight nine zero one two').digits).toBe(
      '123456789012',
    );
  });

  it('reads Tamil digit words, including colloquial forms', () => {
    expect(
      extractDigits('ஒன்று இரண்டு மூன்று நான்கு ஐந்து ஆறு ஏழு எட்டு ஒன்பது பூஜ்யம் ஒன்று இரண்டு').digits,
    ).toBe('123456789012');
    expect(extractDigits('என் நம்பர் ஒன்னு ரெண்டு மூணு நாலு').digits).toBe('1234');
  });

  it('reads Hindi digit words and compounds', () => {
    expect(extractDigits('एक दो तीन चार पांच छह सात आठ नौ शून्य एक दो').digits).toBe('123456789012');
    expect(extractDigits('इक्कीस').digits).toBe('21');
    expect(extractDigits('नौ आठ चार एक शून्य एक दो तीन चार पांच').digits).toBe('9841012345');
  });

  it('reads code-mixed Tamil, Hindi, and English in one utterance', () => {
    expect(extractDigits('one two மூன்று four पाँच six').digits).toBe('123456');
    expect(extractDigits('mera number ek do teen char').digits).toBe('1234');
    expect(extractDigits('zero four two one one eight nine poojyam three naalu five aaru').digits).toBe(
      '042118903456',
    );
    expect(extractDigits('1 2 moonu 4 ஐந்து six').digits).toBe('123456');
  });

  it('reads ascii, Devanagari, and Tamil numerals, keeping leading zeros', () => {
    expect(extractDigits('042 118 903 456').digits).toBe('042118903456');
    expect(extractDigits('042-118-903-456').digits).toBe('042118903456');
    expect(extractDigits('९८४१०१२३४५').digits).toBe('9841012345');
    expect(extractDigits('௧௨௩௪').digits).toBe('1234');
  });

  it('expands double and triple', () => {
    expect(extractDigits('double three one triple zero').digits).toBe('331000');
    expect(extractDigits('double nine triple one').digits).toBe('99111');
    expect(extractDigits('டபுள் ஒன்று').digits).toBe('11');
    expect(extractDigits('डबल तीन').digits).toBe('33');
  });

  it('combines tens and ones in English and Tamil', () => {
    expect(extractDigits('twenty three forty five').digits).toBe('2345');
    expect(extractDigits('இருபத்தி மூன்று').digits).toBe('23');
    expect(extractDigits('oh four two one one eight').digits).toBe('042118');
  });

  it('does not treat an ordinary English sentence as a number', () => {
    expect(extractDigits('what do you need').digits).toBe('');
    expect(extractDigits('what do you need').confidence).toBe(0);
  });
});

describe('groupDigits', () => {
  it('groups a consumer number by threes', () => {
    expect(groupDigits('042118903456')).toBe('042 118 903 456');
  });
});
