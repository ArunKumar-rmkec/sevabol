import { describe, expect, it } from 'vitest';
import { initialState, transition, type DialogState } from './dialog';
import { wordCount } from './text';

const NOW = '2026-11-28T09:00:00.000Z';

function step(state: DialogState, event: Parameters<typeof transition>[1]): DialogState {
  const next = transition(state, event, NOW);
  expectShort(next);
  return next;
}

function say(state: DialogState, text: string, asrConfidence?: number): DialogState {
  return step(state, { type: 'utterance', text, asrConfidence });
}

function expectShort(state: DialogState): void {
  for (const line of [state.caption, state.speech]) {
    if (!line) continue;
    if (line.includes('Vanakkam') || line.includes('வணக்கம்') || line.includes('नमस्ते')) continue;
    expect(wordCount(line), line).toBeLessThanOrEqual(15);
  }
}

function choose(language: 'ta' | 'hi' | 'en'): DialogState {
  return step(initialState(), { type: 'language', language });
}

describe('dialog', () => {
  it('greets in the chosen language and offers the three tasks when unsure', () => {
    const tamil = choose('ta');
    expect(tamil.step).toBe('intent');
    expect(tamil.caption).toContain('வணக்கம்');
    expect(tamil.speech).toContain('சேவாபோல்');

    const english = say(choose('en'), 'hello there');
    expect(english.caption).toBe('Bill, payment, or certificate?');

    const hindi = say(choose('hi'), 'कुछ भी');
    expect(hindi.caption).toBe('बिल, भुगतान, या प्रमाणपत्र?');
  });

  it('checks a bill in Tamil, re-asks only the number after no, then speaks the amount', () => {
    let state = say(choose('ta'), 'என் மின்சார பில் சொல்லுங்க');
    expect(state.step).toBe('bill_number');
    expect(state.language).toBe('ta');
    expect(state.caption).toContain('12');

    state = say(
      state,
      'பூஜ்யம் நான்கு இரண்டு ஒன்று ஒன்று எட்டு ஒன்பது பூஜ்யம் மூன்று நான்கு ஐந்து ஆறு',
    );
    expect(state.step).toBe('bill_confirm');
    expect(state.candidate).toBe('042118903456');
    expect(state.caption).toContain('042 118 903 456');
    expect(state.speech.startsWith('பூஜ்யம் நான்கு இரண்டு')).toBe(true);

    state = say(state, 'இல்லை');
    expect(state.step).toBe('bill_number');
    expect(state.candidate).toBeNull();
    expect(state.billGoal).toBe('status');
    expect(state.caption).not.toContain('வணக்கம்');

    state = say(state, 'zero four two one one eight nine poojyam three naalu five aaru');
    expect(state.candidate).toBe('042118903456');
    state = say(state, 'ஆமா');
    expect(state.step).toBe('more');
    expect(state.language).toBe('ta');
    expect(state.caption).toContain('₹640');
    expect(state.caption).toContain('டிசம்பர்');
    expect(state.caption).toContain('பாக்கி');
    expect(state.showUpi).toBe(false);
    expect(state.history).toHaveLength(1);
  });

  it('pays only after a clear yes, and silence or no never pays', () => {
    let state = say(choose('en'), 'pay my electricity bill');
    state = say(state, '042118903456');
    state = say(state, 'yes');
    expect(state.step).toBe('pay_confirm');
    expect(state.caption).toBe('Your bill is ₹640, due on 5 December. Shall I pay it with UPI?');
    expect(state.showUpi).toBe(false);

    const repeated = step(state, { type: 'silence' });
    expect(repeated.step).toBe('pay_confirm');
    expect(repeated.showUpi).toBe(false);
    expect(repeated.receipt).toBeNull();

    const cancelledBySilence = step(repeated, { type: 'silence' });
    expect(cancelledBySilence.step).toBe('more');
    expect(cancelledBySilence.caption).toContain('Payment cancelled');
    expect(cancelledBySilence.receipt).toBeNull();
    expect(cancelledBySilence.showUpi).toBe(false);

    const declined = say(state, 'no');
    expect(declined.receipt).toBeNull();
    expect(declined.showUpi).toBe(false);
    expect(declined.caption).toContain('Payment cancelled');

    const unsure = say(state, 'maybe later');
    expect(unsure.showUpi).toBe(false);
    expect(unsure.step).toBe('pay_confirm');
    const stillUnsure = say(unsure, 'hmm');
    expect(stillUnsure.showUpi).toBe(false);
    expect(stillUnsure.receipt).toBeNull();

    const agreed = say(state, 'yes');
    expect(agreed.step).toBe('upi');
    expect(agreed.showUpi).toBe(true);
    expect(agreed.receipt).toBeNull();

    const paid = step(agreed, { type: 'upi_finished' });
    expect(paid.showReceipt).toBe(true);
    expect(paid.receipt).toMatchObject({
      amount: 640,
      name: 'Murugan S.',
      consumerNumber: '042118903456',
      reference: 'SVB903456640',
    });
    expect(paid.caption.startsWith("Paid. ₹640. I've sent you an SMS receipt.")).toBe(true);
    expect(paid.paidNumbers).toContain('042118903456');

    const again = say(paid, 'check my bill');
    expect(again.showUpi).toBe(false);
    expect(again.caption).toContain('Already paid');
  });

  it('does not open UPI for a bill that is already paid', () => {
    let state = say(choose('en'), 'I want to pay the bill');
    state = say(state, '110293847561');
    state = say(state, 'yes');
    expect(state.showUpi).toBe(false);
    expect(state.step).toBe('more');
    expect(state.caption).toContain('Already paid');
  });

  it('reads a certificate back and answers in Hindi', () => {
    let state = say(choose('en'), 'आय प्रमाण पत्र का स्टेटस बताओ');
    expect(state.language).toBe('hi');
    expect(state.step).toBe('cert_number');

    state = say(state, 'नौ आठ चार एक शून्य एक दो तीन चार पांच');
    expect(state.step).toBe('cert_confirm');
    expect(state.candidate).toBe('9841012345');
    expect(state.caption).toContain('984 101 234 5');

    state = say(state, 'नहीं');
    expect(state.step).toBe('cert_number');
    expect(state.candidate).toBeNull();

    state = say(state, '482910334');
    state = say(state, 'हाँ');
    expect(state.language).toBe('hi');
    expect(state.caption).toContain('आय प्रमाणपत्र');
    expect(state.caption).toContain('स्वीकृत');
    expect(state.showCert).toBe(true);
    expect(state.certView?.holder).toBe('Murugan S.');
    expect(state.history.some((item) => item.kind === 'certificate')).toBe(true);
  });

  it('re-prompts twice, then shows the keypad, and confirms a keypad number', () => {
    let state = say(choose('en'), 'check my bill');
    state = say(state, 'hello');
    expect(state.showKeypad).toBe(false);
    state = say(state, 'what');
    expect(state.showKeypad).toBe(false);
    state = say(state, 'nothing');
    expect(state.showKeypad).toBe(true);
    expect(state.step).toBe('bill_number');

    state = step(state, { type: 'keypad', digits: '042118903456' });
    expect(state.step).toBe('bill_confirm');
    expect(state.caption).toContain('042 118 903 456');
    expect(state.showKeypad).toBe(false);
  });

  it('treats a low-confidence hearing as a miss, but still reads back a clean number', () => {
    let state = say(choose('en'), 'check my electricity bill');
    state = say(state, 'oh four two one one eight nine zero three four five six', 0.2);
    expect(state.step).toBe('bill_number');

    state = say(state, '042118903456', 0);
    expect(state.step).toBe('bill_confirm');
    expect(state.candidate).toBe('042118903456');
  });

  it('repeats a question once after eight seconds of silence, then stops', () => {
    let state = choose('en');
    const greeting = state.caption;
    state = step(state, { type: 'silence' });
    expect(state.caption).toBe(greeting);
    expect(state.silenceCount).toBe(1);
    const turn = state.turn;
    state = step(state, { type: 'silence' });
    expect(state.turn).toBe(turn);
    expect(state.step).toBe('intent');
  });
});
