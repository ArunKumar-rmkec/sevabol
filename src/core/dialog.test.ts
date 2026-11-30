import { describe, expect, it } from 'vitest';
import {
  createInitialState,
  handleSilence,
  repromptForStep,
  stepDialog,
  submitKeypadDigits,
} from './dialog';
import {
  formatHistoryItem,
  localizeCertificate,
  localizeDate,
  STRINGS,
} from './strings';
import type { Lang } from './types';

describe('dialog state machine — bill status flow', () => {
  it('completes bill status end-to-end in English with spoken words and confirmation', () => {
    let state = createInitialState('en');

    const r1 = stepDialog(state, 'check my electricity bill', 'en');
    state = r1.state;
    expect(state.step).toBe('ask_consumer_number');
    expect(r1.reply).toContain('12-digit');

    const r2 = stepDialog(
      state,
      'zero four one two three four five six seven eight nine zero',
      'en',
    );
    state = r2.state;
    expect(state.step).toBe('confirm_consumer_number');
    expect(r2.reply).toContain('041 234 567 890');

    const r3 = stepDialog(state, 'yes', 'en');
    state = r3.state;
    expect(state.step).toBe('confirm_payment');
    expect(r3.reply).toContain('640');
    expect(r3.reply).toContain('5 December');
    expect(r3.reply.toLowerCase()).toContain('unpaid');
    expect(r3.reply).toContain('Shall I pay it with UPI?');
    expect(r3.ui.billCard?.consumerNumber).toBe('041234567890');
    expect(state.history).toHaveLength(1);
  });

  it('completes bill status in Tamil script with Tamil number words', () => {
    let state = createInitialState('ta');

    const r1 = stepDialog(state, 'என் மின்சார பில் எவ்வளவு', 'ta');
    state = r1.state;
    expect(state.step).toBe('ask_consumer_number');

    const r2 = stepDialog(
      state,
      'பூஜ்ஜியம் நான்கு ஒன்று இரண்டு மூன்று நான்கு ஐந்து ஆறு ஏழு எட்டு ஒன்பது பூஜ்ஜியம்',
      'ta',
    );
    state = r2.state;
    expect(state.step).toBe('confirm_consumer_number');
    expect(r2.reply).toContain('041 234 567 890');

    const r3 = stepDialog(state, 'ஆமாம்', 'ta');
    state = r3.state;
    expect(state.step).toBe('confirm_payment');
    expect(r3.reply).toContain('ரவி குமார்');
    expect(r3.reply).toContain('640');
    expect(r3.reply).toContain('5 டிசம்பர்');
    expect(r3.reply).not.toContain('December');
    expect(r3.reply).toContain('UPI');
    expect(r3.ui.billCard?.name).toBe('Ravi Kumar');
    expect(r3.ui.billCard?.nameTa).toBe('ரவி குமார்');
  });

  it('completes bill status in Hindi Devanagari with Hindi number words', () => {
    let state = createInitialState('hi');

    const r1 = stepDialog(state, 'मेरा बिजली बिल कितना है', 'hi');
    state = r1.state;
    expect(state.step).toBe('ask_consumer_number');

    const r2 = stepDialog(
      state,
      'शून्य चार एक दो तीन चार पाँच छह सात आठ नौ शून्य',
      'hi',
    );
    state = r2.state;
    expect(state.step).toBe('confirm_consumer_number');
    expect(r2.reply).toContain('041 234 567 890');

    const r3 = stepDialog(state, 'हाँ', 'hi');
    state = r3.state;
    expect(state.step).toBe('confirm_payment');
    expect(r3.reply).toContain('रवि कुमार');
    expect(r3.reply).toContain('640');
    expect(r3.reply).toContain('5 दिसंबर');
    expect(r3.reply).not.toContain('December');
    expect(r3.reply).toContain('UPI');
    expect(r3.ui.billCard?.amount).toBe(640);
    expect(r3.ui.billCard?.nameHi).toBe('रवि कुमार');
  });

  it('re-asks only the number when user says no to read-back', () => {
    let state = createInitialState('en');
    state = stepDialog(state, 'bill status', 'en').state;
    state = stepDialog(state, '041234567890', 'en').state;
    expect(state.step).toBe('confirm_consumer_number');

    const rNo = stepDialog(state, 'no, wrong number', 'en');
    state = rNo.state;
    expect(state.step).toBe('ask_consumer_number');
    expect(state.pendingDigits).toBeNull();

    const rRetry = stepDialog(state, '059876543210', 'en');
    state = rRetry.state;
    expect(rRetry.reply).toContain('059 876 543 210');

    const rConfirm = stepDialog(state, 'yes', 'en');
    expect(rConfirm.reply).toContain('420');
    expect(rConfirm.reply.toLowerCase()).toContain('paid');
  });

  it('supports partial correction in English after rejecting read-back and directly on confirmation', () => {
    let state = createInitialState('en');
    state = stepDialog(state, 'check my bill', 'en').state;
    state = stepDialog(state, '041234561111', 'en').state;
    expect(state.step).toBe('confirm_consumer_number');

    const rNo = stepDialog(state, 'no, that is wrong', 'en');
    state = rNo.state;
    expect(state.step).toBe('ask_consumer_number');
    expect(state.pendingDigits).toBeNull();

    const rFixLast = stepDialog(state, 'last four digits are 7 8 9 0', 'en');
    state = rFixLast.state;
    expect(state.step).toBe('confirm_consumer_number');
    expect(rFixLast.reply).toContain('041 234 567 890');

    // Direct "first three" correction while on confirmation step
    const rFixFirst = stepDialog(state, 'first three digits are 9 9 9', 'en');
    expect(rFixFirst.state.step).toBe('confirm_consumer_number');
    expect(rFixFirst.reply).toContain('999 234 567 890');

    const rFixBack = stepDialog(rFixFirst.state, 'first three digits are 0 4 1', 'en');
    const rConfirmed = stepDialog(rFixBack.state, 'yes', 'en');
    expect(rConfirmed.state.step).toBe('confirm_payment');
    expect(rConfirmed.ui.billCard?.consumerNumber).toBe('041234567890');
    expect(rConfirmed.reply).toContain('640');
  });

  it('supports partial correction in Tamil after rejecting read-back', () => {
    let state = createInitialState('ta');
    state = stepDialog(state, 'மின்சார பில் பார்க்கணும்', 'ta').state;
    state = stepDialog(state, '999234561111', 'ta').state;
    expect(state.step).toBe('confirm_consumer_number');

    const rNo = stepDialog(state, 'இல்லை தவறு', 'ta');
    state = rNo.state;
    expect(state.step).toBe('ask_consumer_number');

    const rFixLast = stepDialog(
      state,
      'கடைசி நான்கு இலக்கம் ஏழு எட்டு ஒன்பது பூஜ்ஜியம்',
      'ta',
    );
    state = rFixLast.state;
    expect(state.step).toBe('confirm_consumer_number');
    expect(rFixLast.reply).toContain('999 234 567 890');

    const rFixFirst = stepDialog(
      state,
      'முதல் மூன்று இலக்கம் பூஜ்ஜியம் நான்கு ஒன்று',
      'ta',
    );
    state = rFixFirst.state;
    expect(state.step).toBe('confirm_consumer_number');
    expect(rFixFirst.reply).toContain('041 234 567 890');

    const rConfirmed = stepDialog(state, 'ஆமாம்', 'ta');
    expect(rConfirmed.state.step).toBe('confirm_payment');
    expect(rConfirmed.reply).toContain('ரவி குமார்');
    expect(rConfirmed.reply).toContain('640');
  });

  it('supports partial correction in Hindi after rejecting read-back', () => {
    let state = createInitialState('hi');
    state = stepDialog(state, 'मेरा बिजली बिल देखना है', 'hi').state;
    state = stepDialog(state, '999234561111', 'hi').state;
    expect(state.step).toBe('confirm_consumer_number');

    const rNo = stepDialog(state, 'नहीं गलत है', 'hi');
    state = rNo.state;
    expect(state.step).toBe('ask_consumer_number');

    const rFixLast = stepDialog(state, 'आखिरी चार अंक 7 8 9 0', 'hi');
    state = rFixLast.state;
    expect(state.step).toBe('confirm_consumer_number');
    expect(rFixLast.reply).toContain('999 234 567 890');

    const rFixFirst = stepDialog(state, 'पहले तीन अंक शून्य चार एक', 'hi');
    state = rFixFirst.state;
    expect(state.step).toBe('confirm_consumer_number');
    expect(rFixFirst.reply).toContain('041 234 567 890');

    const rConfirmed = stepDialog(state, 'हाँ', 'hi');
    expect(rConfirmed.state.step).toBe('confirm_payment');
    expect(rConfirmed.reply).toContain('रवि कुमार');
    expect(rConfirmed.reply).toContain('640');
  });

  it('re-prompts twice on bad numbers then shows keypad on 3rd failure', () => {
    let state = createInitialState('en');
    state = stepDialog(state, 'check my bill', 'en').state;

    const fail1 = stepDialog(state, '1234', 'en');
    expect(fail1.ui.showKeypad).toBe(false);
    expect(fail1.reply).toContain('4 digits');

    const fail2 = stepDialog(fail1.state, '5678', 'en');
    expect(fail2.ui.showKeypad).toBe(false);

    const fail3 = stepDialog(fail2.state, 'gibberish', 'en');
    expect(fail3.ui.showKeypad).toBe(true);
    expect(fail3.ui.keypadLength).toBe(12);

    const fromKeypad = submitKeypadDigits(fail3.state, '041234567890', 'en');
    expect(fromKeypad.state.step).toBe('confirm_consumer_number');
    expect(fromKeypad.ui.showKeypad).toBe(false);
    expect(fromKeypad.reply).toContain('041 234 567 890');
  });
});

describe('dialog state machine — bill pay & certificate status & rules', () => {
  it('pays bill only on clear spoken yes and cancels on no', () => {
    let state = createInitialState('en');
    const rStart = stepDialog(state, 'pay bill 041234567890', 'en');
    state = rStart.state;
    expect(state.step).toBe('confirm_consumer_number');

    const rAskPay = stepDialog(state, 'yes', 'en');
    state = rAskPay.state;
    expect(state.step).toBe('confirm_payment');
    expect(rAskPay.reply).toBe(
      'Your bill is ₹640, due on 5 December. Shall I pay it with UPI?',
    );

    const rCancel = stepDialog(state, 'no', 'en');
    expect(rCancel.state.step).toBe('anything_else');
    expect(rCancel.ui.receiptCard).toBeUndefined();
    expect(rCancel.reply).toContain('cancelled');

    // Now pay after checking bill
    const rPayAgain = stepDialog(rCancel.state, 'pay it', 'en');
    expect(rPayAgain.state.step).toBe('confirm_payment');

    const rPaid = stepDialog(rPayAgain.state, 'yes', 'en');
    expect(rPaid.state.step).toBe('anything_else');
    expect(rPaid.ui.showUpiModal).toBe(true);
    expect(rPaid.ui.receiptCard?.amount).toBe(640);
    expect(rPaid.ui.receiptCard?.consumerNumber).toBe('041234567890');
    expect(rPaid.ui.receiptCard?.transactionId).toMatch(/^UPI/);
    expect(rPaid.reply).toContain("Paid. ₹640. I've sent you an SMS receipt.");
    expect(rPaid.state.paidConsumerNumbers).toContain('041234567890');
  });

  it('accepts Tamil, Hindi, English, Tanglish, and Hinglish payment confirmations including bare pay words', () => {
    const cases: Array<readonly [Lang, string]> = [
      // English
      ['en', 'pay'],
      ['en', 'pay it'],
      ['en', 'pay now'],
      ['en', 'ok pay'],
      ['en', 'go ahead'],
      ['en', 'go ahead and pay'],
      ['en', 'sure'],
      ['en', 'sure go ahead'],
      // Tamil & Tanglish
      ['ta', 'பண்ணுங்க'],
      ['ta', 'aama seri'],
      ['ta', 'pay pannu'],
      ['ta', 'pannu'],
      ['ta', 'pannunga'],
      ['ta', 'கட்டு'],
      ['ta', 'கட்டுங்க'],
      ['ta', 'கட்டுங்கள்'],
      ['ta', 'ஆமா கட்டு'],
      ['ta', 'கட்டிடு'],
      // Hindi & Hinglish
      ['hi', 'कर दो'],
      ['hi', 'haan ji'],
      ['hi', 'भरो'],
      ['hi', 'भर दो'],
      ['hi', 'भर दीजिए'],
      ['hi', 'कर दीजिए'],
      ['hi', 'पे कर दो'],
      ['hi', 'pay kar do'],
      ['hi', 'haan bhar do'],
      ['hi', 'kar do'],
      ['hi', 'bhar do'],
    ];

    for (const [lang, confirmWord] of cases) {
      let state = createInitialState(lang);
      state = stepDialog(state, '041234567890', lang).state;
      state = stepDialog(state, lang === 'ta' ? 'ஆமாம்' : lang === 'hi' ? 'हाँ' : 'yes', lang).state;
      expect(state.step).toBe('confirm_payment');

      const paid = stepDialog(state, confirmWord, lang);
      expect(paid.ui.showUpiModal, `${lang}:${confirmWord}`).toBe(true);
      expect(paid.ui.receiptCard?.amount).toBe(640);
      expect(paid.state.paidConsumerNumbers).toContain('041234567890');
    }
  });

  it('never pays on multilingual no and re-asks up to 3 times before returning to menu', () => {
    for (const [lang, noWord] of [
      ['ta', 'வேண்டாம்'],
      ['ta', 'இல்லை'],
      ['ta', 'illa'],
      ['hi', 'नहीं'],
      ['hi', 'nahi'],
      ['hi', 'mat karo'],
      ['en', "don't"],
    ] as const) {
      let state = createInitialState(lang);
      state = stepDialog(state, '041234567890', lang).state;
      state = stepDialog(state, lang === 'ta' ? 'ஆமாம்' : lang === 'hi' ? 'हाँ' : 'yes', lang).state;
      expect(state.step).toBe('confirm_payment');

      const cancelled = stepDialog(state, noWord, lang);
      expect(cancelled.ui.showUpiModal).toBeFalsy();
      expect(cancelled.ui.receiptCard).toBeUndefined();
      expect(cancelled.state.paidConsumerNumbers).toHaveLength(0);
    }

    // Re-asks up to 3 times in en, ta, hi, then returns to menu WITHOUT paying
    for (const [lang, unclearText, expectedMenuHint] of [
      ['en', 'maybe later', "didn't understand"],
      ['ta', 'அப்புறம் பார்க்கலாம்', 'புரியவில்லை'],
      ['hi', 'बाद में देखते हैं', 'समझ नहीं आया'],
    ] as const) {
      let state = createInitialState(lang);
      state = stepDialog(state, '041234567890', lang).state;
      state = stepDialog(
        state,
        lang === 'ta' ? 'ஆமாம்' : lang === 'hi' ? 'हाँ' : 'yes',
        lang,
      ).state;
      expect(state.step).toBe('confirm_payment');

      for (let i = 0; i < 3; i++) {
        const reask = stepDialog(state, unclearText, lang);
        expect(reask.state.step).toBe('confirm_payment');
        expect(reask.ui.showUpiModal).toBeFalsy();
        expect(reask.state.paidConsumerNumbers).toHaveLength(0);
        state = reask.state;
      }

      const fallback = stepDialog(state, unclearText, lang);
      expect(fallback.state.step).toBe('greeting');
      expect(fallback.state.pendingFlow).toBeNull();
      expect(fallback.state.pendingDigits).toBeNull();
      expect(fallback.ui.showUpiModal).toBeFalsy();
      expect(fallback.ui.receiptCard).toBeUndefined();
      expect(fallback.state.paidConsumerNumbers).toHaveLength(0);
      expect(fallback.reply.toLowerCase()).toContain(expectedMenuHint);
    }

    // Clear yes after re-asks still completes payment
    let retryPay = createInitialState('en');
    retryPay = stepDialog(retryPay, '041234567890', 'en').state;
    retryPay = stepDialog(retryPay, 'yes', 'en').state;
    retryPay = stepDialog(retryPay, 'hmm', 'en').state;
    retryPay = stepDialog(retryPay, 'what was that', 'en').state;
    expect(retryPay.step).toBe('confirm_payment');
    const confirmed = stepDialog(retryPay, 'pay it', 'en');
    expect(confirmed.ui.showUpiModal).toBe(true);
    expect(confirmed.state.paidConsumerNumbers).toContain('041234567890');
  });

  it('completes certificate status flow by application number or mobile', () => {
    let state = createInitialState('en');

    const r1 = stepDialog(state, 'check my income certificate', 'en');
    state = r1.state;
    expect(state.step).toBe('ask_cert_id');

    const r2 = stepDialog(state, '9840123456', 'en');
    state = r2.state;
    expect(state.step).toBe('confirm_cert_id');
    expect(r2.reply).toContain('984 012 345 6');

    const r3 = stepDialog(state, 'yes', 'en');
    expect(r3.state.step).toBe('anything_else');
    expect(r3.ui.certificateCard?.applicationNumber).toBe('20260101');
    expect(r3.reply).toContain('Income Certificate');
    expect(r3.state.history).toHaveLength(1);
  });

  it('completes Hindi certificate check end-to-end with Hindi number words and readback', () => {
    let state = createInitialState('hi');

    const r1 = stepDialog(state, 'आय प्रमाणपत्र का स्टेटस बताइए', 'hi');
    state = r1.state;
    expect(state.step).toBe('ask_cert_id');

    const r2 = stepDialog(
      state,
      'नौ चार चार तीन दो एक शून्य नौ आठ सात',
      'hi',
    );
    state = r2.state;
    expect(state.step).toBe('confirm_cert_id');
    expect(r2.reply).toContain('944 321 098 7');

    // User rejects readback -> re-ask only that number
    const rNo = stepDialog(state, 'नहीं गलत है', 'hi');
    state = rNo.state;
    expect(state.step).toBe('ask_cert_id');

    // Now provide application number in Hindi words
    const rApp = stepDialog(
      state,
      'दो शून्य दो छह शून्य एक शून्य एक',
      'hi',
    );
    state = rApp.state;
    expect(state.step).toBe('confirm_cert_id');
    expect(rApp.reply).toContain('202 601 01');

    const rYes = stepDialog(state, 'हाँ सही है', 'hi');
    expect(rYes.state.step).toBe('anything_else');
    expect(rYes.ui.certificateCard?.applicationNumber).toBe('20260101');
    expect(rYes.reply).toContain('आय प्रमाणपत्र');
    expect(rYes.state.history[0]?.type).toBe('certificate_status');
  });

  it('completes Tamil certificate check by application number', () => {
    let state = createInitialState('ta');
    state = stepDialog(state, 'வருமான சான்றிதழ் நிலை என்ன', 'ta').state;
    expect(state.step).toBe('ask_cert_id');

    const rNum = stepDialog(state, '20260303', 'ta');
    expect(rNum.state.step).toBe('confirm_cert_id');

    const rOk = stepDialog(rNum.state, 'ஆமாம்', 'ta');
    expect(rOk.state.step).toBe('anything_else');
    expect(rOk.ui.certificateCard?.certificateType).toBe('Nativity Certificate');
    expect(rOk.reply).toContain('இருப்பிடச் சான்றிதழ்');
  });

  it('offers all 4 options on greeting and unclear intent in ta, hi, and en', () => {
    const enState = createInitialState('en');
    expect(enState.lastPrompt.toLowerCase()).toContain('power cut');
    const rEn = stepDialog(enState, 'tell me a joke', 'en');
    expect(rEn.state.step).toBe('greeting');
    expect(rEn.reply.toLowerCase()).toContain('bill');
    expect(rEn.reply.toLowerCase()).toContain('certificate');
    expect(rEn.reply.toLowerCase()).toContain('power cut');

    const taState = createInitialState('ta');
    expect(taState.lastPrompt).toContain('மின்தடை');
    const rTa = stepDialog(taState, 'என்ன இது', 'ta');
    expect(rTa.reply).toContain('மின்தடை');

    const hiState = createInitialState('hi');
    expect(hiState.lastPrompt).toContain('शिकायत');
    const rHi = stepDialog(hiState, 'यह क्या है', 'hi');
    expect(rHi.reply).toContain('शिकायत');
  });

  it('completes power cut complaint flow with area confirm, no-retry, deterministic ticket, and localized history', () => {
    let state = createInitialState('en');

    const r1 = stepDialog(state, 'power cut', 'en');
    state = r1.state;
    expect(state.step).toBe('ask_complaint_area');

    const rArea1 = stepDialog(state, 'Madurai', 'en');
    state = rArea1.state;
    expect(state.step).toBe('confirm_complaint_area');
    expect(rArea1.reply).toContain('Madurai');

    // User says no -> re-asks only the area
    const rNo = stepDialog(state, 'no', 'en');
    state = rNo.state;
    expect(state.step).toBe('ask_complaint_area');
    expect(state.pendingArea).toBeNull();

    const rArea2 = stepDialog(state, 'Anna Nagar', 'en');
    state = rArea2.state;
    expect(state.step).toBe('confirm_complaint_area');
    expect(rArea2.reply).toContain('Anna Nagar');

    const rYes = stepDialog(state, 'yes', 'en');
    expect(rYes.state.step).toBe('anything_else');
    expect(rYes.ui.complaintCard).toBeDefined();
    expect(rYes.ui.complaintCard?.ticketNumber).toMatch(/^TN-PC-\d{5}$/);
    expect(rYes.ui.complaintCard?.area).toBe('Anna Nagar');
    expect(rYes.ui.complaintCard?.status).toBe('registered');
    expect(rYes.reply).toContain('TN-PC');
    expect(rYes.reply).toContain('SMS sent');
    expect(rYes.reply.trim().split(/\s+/).length).toBeLessThanOrEqual(15);

    const hist = rYes.state.history[0];
    expect(hist?.type).toBe('complaint');
    expect(formatHistoryItem(hist, 'en')).toContain('Anna Nagar');
    expect(formatHistoryItem(hist, 'ta')).toContain('அண்ணா நகர்');
    expect(formatHistoryItem(hist, 'hi')).toContain('अन्ना नगर');
  });

  it('completes Tamil and Hindi power cut complaints including free-text locality', () => {
    // Tamil with known area
    let taState = createInitialState('ta');
    const ta1 = stepDialog(taState, 'கரண்ட் கட்', 'ta');
    expect(ta1.state.step).toBe('ask_complaint_area');
    const ta2 = stepDialog(ta1.state, 'அண்ணா நகர்', 'ta');
    expect(ta2.state.step).toBe('confirm_complaint_area');
    expect(ta2.reply).toContain('அண்ணா நகர்');
    const ta3 = stepDialog(ta2.state, 'ஆமாம்', 'ta');
    expect(ta3.ui.complaintCard?.ticketNumber).toMatch(/^TN-PC-\d{5}$/);
    expect(ta3.reply).toContain('SMS');
    expect(ta3.reply.trim().split(/\s+/).length).toBeLessThanOrEqual(15);

    // Hindi with free-text locality
    let hiState = createInitialState('hi');
    const hi1 = stepDialog(hiState, 'बिजली गई', 'hi');
    expect(hi1.state.step).toBe('ask_complaint_area');
    const hi2 = stepDialog(hi1.state, 'वेलाचेरी', 'hi');
    expect(hi2.state.step).toBe('confirm_complaint_area');
    expect(hi2.reply).toContain('वेलाचेरी');
    const hi3 = stepDialog(hi2.state, 'हाँ', 'hi');
    expect(hi3.ui.complaintCard?.area).toBe('वेलाचेरी');
    expect(hi3.ui.complaintCard?.ticketNumber).toMatch(/^TN-PC-\d{5}$/);
    expect(hi3.reply).toContain('SMS');
    expect(hi3.reply.trim().split(/\s+/).length).toBeLessThanOrEqual(15);
  });

  it('handles 8s silence by repeating once and cancelling payment', () => {
    let state = createInitialState('en');
    state = stepDialog(state, 'check my bill', 'en').state;

    const s1 = handleSilence(state, 'en');
    expect(s1.reply).toBe(state.lastPrompt);

    const s2 = handleSilence(s1.state, 'en');
    expect(s2.reply).toBe('');
    expect(s2.expectsAnswer).toBe(false);

    // Silence in confirm_payment cancels immediately
    let payState = createInitialState('en');
    payState = stepDialog(payState, 'pay bill 041234567890', 'en').state;
    payState = stepDialog(payState, 'yes', 'en').state;
    expect(payState.step).toBe('confirm_payment');

    const sCancel = handleSilence(payState, 'en');
    expect(sCancel.state.step).toBe('anything_else');
    expect(sCancel.reply).toContain('cancelled');
    expect(sCancel.expectsAnswer).toBe(true);
  });

  it('marks goodbye as terminal (expectsAnswer=false) and "Anything else?" as expecting an answer', () => {
    let state = createInitialState('en');
    state = stepDialog(state, 'check bill 059876543210', 'en').state;
    const paidStatus = stepDialog(state, 'yes', 'en');
    expect(paidStatus.reply).toContain('Anything else?');
    expect(paidStatus.expectsAnswer).toBe(true);

    const bye = stepDialog(paidStatus.state, 'no', 'en');
    expect(bye.state.step).toBe('greeting');
    expect(bye.expectsAnswer).toBe(false);
  });

  it('keeps dialog replies concise (under 15 words)', () => {
    let state = createInitialState('en');
    const r1 = stepDialog(state, 'check bill', 'en');
    const r2 = stepDialog(r1.state, '041234567890', 'en');
    const r3 = stepDialog(r2.state, 'yes', 'en');

    for (const r of [r1, r2, r3]) {
      const wordCount = r.reply.trim().split(/\s+/).length;
      expect(wordCount).toBeLessThanOrEqual(15);
    }
  });
});

describe('localization helpers — dates, certificates, and structured history', () => {
  it('localizes due dates and Today in Tamil and Hindi', () => {
    expect(localizeDate('5 December', 'en')).toBe('5 December');
    expect(localizeDate('5 December', 'ta')).toBe('5 டிசம்பர்');
    expect(localizeDate('5 December', 'hi')).toBe('5 दिसंबर');
    expect(localizeDate('28 November', 'ta')).toBe('28 நவம்பர்');
    expect(localizeDate('28 November', 'hi')).toBe('28 नवंबर');
    expect(localizeDate('Today', 'ta')).toBe('இன்று');
    expect(localizeDate('Today', 'hi')).toBe('आज');
  });

  it('localizes certificate type and statusDetail in Tamil and Hindi', () => {
    let certState = createInitialState('ta');
    certState = stepDialog(certState, 'சான்றிதழ் 20260202', 'ta').state;
    const res = stepDialog(certState, 'ஆமாம்', 'ta');
    const cert = res.ui.certificateCard!;
    expect(cert).toBeDefined();

    const taCert = localizeCertificate(cert, 'ta');
    expect(taCert.certificateType).toBe('சாதிச் சான்றிதழ்');
    expect(taCert.statusDetail).toContain('வட்டாட்சியர்');

    const hiCert = localizeCertificate(cert, 'hi');
    expect(hiCert.certificateType).toBe('जाति प्रमाणपत्र');
    expect(hiCert.statusDetail).toContain('तहसीलदार');

    const enCert = localizeCertificate(cert, 'en');
    expect(enCert.certificateType).toBe('Community Certificate');
    expect(enCert.statusDetail).toContain('Tahsildar');
  });

  it('renders structured history items dynamically in the active language', () => {
    let state = createInitialState('ta');
    state = stepDialog(state, '041234567890', 'ta').state;
    state = stepDialog(state, 'ஆமாம்', 'ta').state;
    const paidRes = stepDialog(state, 'பண்ணுங்க', 'ta');
    state = paidRes.state;

    const certRes = stepDialog(state, 'சான்றிதழ் 20260202', 'ta');
    const finalState = stepDialog(certRes.state, 'ஆமாம்', 'ta').state;

    const billItem = finalState.history.find((h) => h.type === 'bill_pay')!;
    const certItem = finalState.history.find((h) => h.type === 'certificate_status')!;

    expect(formatHistoryItem(billItem, 'ta')).toContain('கட்டப்பட்டது');
    expect(formatHistoryItem(billItem, 'ta')).toContain('ரவி குமார்');
    expect(formatHistoryItem(billItem, 'hi')).toContain('जमा हो चुका');
    expect(formatHistoryItem(billItem, 'hi')).toContain('रवि कुमार');
    expect(formatHistoryItem(billItem, 'en')).toContain('Paid');
    expect(formatHistoryItem(billItem, 'en')).toContain('Ravi Kumar');
    expect(paidRes.ui.receiptCard?.nameTa).toBe('ரவி குமார்');
    expect(paidRes.ui.receiptCard?.nameHi).toBe('रवि कुमार');

    expect(formatHistoryItem(certItem, 'ta')).toContain('சாதிச் சான்றிதழ்');
    expect(formatHistoryItem(certItem, 'hi')).toContain('जाति प्रमाणपत्र');
    expect(formatHistoryItem(certItem, 'en')).toContain('Community Certificate');
  });
});

describe('global menu commands and mid-flow intent switching', () => {
  it('returns to menu from every non-greeting step in English, Tamil, and Hindi', () => {
    // Build representative states for every non-greeting step
    const askConsumer = stepDialog(createInitialState('en'), 'check bill', 'en').state;
    const confirmConsumer = stepDialog(askConsumer, '041234567890', 'en').state;
    const confirmPayment = stepDialog(confirmConsumer, 'yes', 'en').state;
    const askCert = stepDialog(createInitialState('ta'), 'சான்றிதழ் நிலை', 'ta').state;
    const confirmCert = stepDialog(askCert, '20260101', 'ta').state;
    const askArea = stepDialog(createInitialState('hi'), 'बिजली गई', 'hi').state;
    const confirmArea = stepDialog(askArea, 'Anna Nagar', 'hi').state;
    const anythingElse = stepDialog(confirmCert, 'ஆமாம்', 'ta').state;

    const stepsAndCmds: Array<[typeof askConsumer, Lang, string]> = [
      [askConsumer, 'en', 'go back'],
      [confirmConsumer, 'en', 'main menu'],
      [confirmPayment, 'en', 'cancel'],
      [askCert, 'ta', 'போதும்'],
      [confirmCert, 'ta', 'முதலில் இருந்து'],
      [askArea, 'hi', 'वापस'],
      [confirmArea, 'hi', 'शुरू से'],
      [anythingElse, 'ta', 'மெனு'],
    ];

    for (const [stepState, lang, cmd] of stepsAndCmds) {
      const res = stepDialog(stepState, cmd, lang);
      expect(res.state.step, `${stepState.step}:${cmd}`).toBe('greeting');
      expect(res.state.pendingFlow).toBeNull();
      expect(res.state.pendingDigits).toBeNull();
      expect(res.state.previousDigits).toBeNull();
      expect(res.state.pendingArea).toBeNull();
      expect(res.state.attempts).toBe(0);
      expect(res.ui.showKeypad).toBe(false);
      expect(res.ui.showUpiModal).toBeFalsy();
      expect(res.state.paidConsumerNumbers).toHaveLength(0);
    }

    // Confirm additional menu phrases (stop, restart, home, wapas, peeche, mudhal irundhu)
    for (const [lang, cmd] of [
      ['en', 'start over'],
      ['en', 'start again'],
      ['en', 'restart'],
      ['en', 'home'],
      ['en', 'stop'],
      ['ta', 'திரும்ப'],
      ['ta', 'நிறுத்து'],
      ['ta', 'mudhal irundhu'],
      ['hi', 'रुको'],
      ['hi', 'मेनू'],
      ['hi', 'बंद करो'],
      ['hi', 'पीछे'],
      ['hi', 'wapas'],
      ['hi', 'peeche'],
    ] as const) {
      const s0 = stepDialog(createInitialState(lang), '041234567890', lang).state;
      expect(s0.step).toBe('confirm_consumer_number');
      const res = stepDialog(s0, cmd, lang);
      expect(res.state.step, `${lang}:${cmd}`).toBe('greeting');
      expect(res.state.pendingDigits).toBeNull();
      expect(res.state.previousDigits).toBeNull();
    }

    // "போதும்" at anything_else is a closing (goodbye)
    const podhumAtAnythingElse = stepDialog(anythingElse, 'போதும்', 'ta');
    expect(podhumAtAnythingElse.state.step).toBe('greeting');
    expect(podhumAtAnythingElse.reply).toBe(STRINGS.ta.goodbye);
    expect(podhumAtAnythingElse.expectsAnswer).toBe(false);
  });

  it('switches flows mid-flow in en, ta, and hi when another clear intent is spoken without expected digits', () => {
    // EN: ask_consumer_number -> certificate_status
    let sEn = stepDialog(createInitialState('en'), 'check bill', 'en').state;
    expect(sEn.step).toBe('ask_consumer_number');
    const swCert = stepDialog(sEn, 'check my income certificate', 'en');
    expect(swCert.state.step).toBe('ask_cert_id');
    expect(swCert.state.pendingFlow).toBe('certificate_status');

    // EN: confirm_consumer_number -> complaint
    sEn = stepDialog(createInitialState('en'), 'check bill 041234567890', 'en').state;
    expect(sEn.step).toBe('confirm_consumer_number');
    const swComplaint = stepDialog(sEn, 'report power cut in Anna Nagar', 'en');
    expect(swComplaint.state.step).toBe('confirm_complaint_area');
    expect(swComplaint.state.pendingFlow).toBe('complaint');
    expect(swComplaint.state.pendingDigits).toBeNull();

    // TA: ask_cert_id -> bill_pay with 12 digits jumps straight to confirm_consumer_number
    const sTa = stepDialog(createInitialState('ta'), 'சான்றிதழ் நிலை', 'ta').state;
    expect(sTa.step).toBe('ask_cert_id');
    const swPayTa = stepDialog(sTa, 'பில் கட்டணும் 041234567890', 'ta');
    expect(swPayTa.state.step).toBe('confirm_consumer_number');
    expect(swPayTa.state.pendingFlow).toBe('bill_pay');
    expect(swPayTa.state.pendingDigits).toBe('041234567890');

    // TA: confirm_cert_id -> bill_status
    const sTaConfirmCert = stepDialog(sTa, '20260101', 'ta').state;
    expect(sTaConfirmCert.step).toBe('confirm_cert_id');
    const swBillTa = stepDialog(sTaConfirmCert, 'என் மின்சார பில் எவ்வளவு', 'ta');
    expect(swBillTa.state.step).toBe('ask_consumer_number');
    expect(swBillTa.state.pendingFlow).toBe('bill_status');

    // HI: ask_complaint_area -> bill_status
    const sHi = stepDialog(createInitialState('hi'), 'बिजली गई', 'hi').state;
    expect(sHi.step).toBe('ask_complaint_area');
    const swBillHi = stepDialog(sHi, 'मेरा बिजली बिल कितना है', 'hi');
    expect(swBillHi.state.step).toBe('ask_consumer_number');
    expect(swBillHi.state.pendingFlow).toBe('bill_status');
  });

  it('does not misread yes/no words or area names as flow switches', () => {
    // Area names containing EB / Power words stay in ask_complaint_area
    const compState = stepDialog(createInitialState('en'), 'power cut', 'en').state;
    const areaRes = stepDialog(compState, 'EB Colony', 'en');
    expect(areaRes.state.step).toBe('confirm_complaint_area');
    expect(areaRes.state.pendingFlow).toBe('complaint');
    expect(areaRes.reply).toContain('EB Colony');

    // Yes/No at confirm_consumer_number stay in bill_status flow
    const confState = stepDialog(createInitialState('en'), 'check bill 041234567890', 'en').state;
    const yesRes = stepDialog(confState, 'yes', 'en');
    expect(yesRes.state.step).toBe('confirm_payment');
    const noRes = stepDialog(confState, 'no', 'en');
    expect(noRes.state.step).toBe('ask_consumer_number');
    expect(noRes.state.pendingFlow).toBe('bill_status');
  });
});

describe('repromptForStep — mid-flow language switching', () => {
  it('re-prompts every step in ta, hi, and en while preserving pending state', () => {
    const askConsumer = stepDialog(createInitialState('en'), 'my bill', 'en').state;
    const confirmConsumer = stepDialog(askConsumer, '041234567890', 'en').state;
    const confirmPayment = stepDialog(confirmConsumer, 'yes', 'en').state;
    const askCert = stepDialog(createInitialState('en'), 'certificate', 'en').state;
    const confirmCert = stepDialog(askCert, '20260101', 'en').state;
    const askArea = stepDialog(createInitialState('en'), 'power cut', 'en').state;
    const confirmArea = stepDialog(askArea, 'Anna Nagar', 'en').state;
    const anythingElse = stepDialog(confirmCert, 'yes', 'en').state;

    for (const lang of ['ta', 'hi', 'en'] as const) {
      const s = STRINGS[lang];

      const r1 = repromptForStep(askConsumer, lang);
      expect(r1.reply).toBe(s.askConsumerNumber);
      expect(r1.state.pendingFlow).toBe('bill_status');
      expect(r1.expectsAnswer).toBe(true);

      const r2 = repromptForStep(confirmConsumer, lang);
      expect(r2.reply).toBe(s.confirmNumber('041 234 567 890'));
      expect(r2.state.pendingDigits).toBe('041234567890');

      const r3 = repromptForStep(confirmPayment, lang);
      expect(r3.reply).toBe(s.confirmPayment(640, '5 December'));
      expect(r3.state.pendingDigits).toBe('041234567890');
      expect(r3.state.lastConsumerNumber).toBe('041234567890');
      expect(r3.ui.billCard?.consumerNumber).toBe('041234567890');

      const r4 = repromptForStep(askCert, lang);
      expect(r4.reply).toBe(s.askCertId);

      const r5 = repromptForStep(confirmCert, lang);
      expect(r5.reply).toBe(s.confirmNumber('202 601 01'));
      expect(r5.state.pendingDigits).toBe('20260101');

      const r6 = repromptForStep(askArea, lang);
      expect(r6.reply).toBe(s.askComplaintArea);

      const r7 = repromptForStep(confirmArea, lang);
      expect(r7.state.pendingArea).toBe('Anna Nagar');
      if (lang === 'ta') expect(r7.reply).toContain('அண்ணா நகர்');
      if (lang === 'hi') expect(r7.reply).toContain('अन्ना नगर');
      if (lang === 'en') expect(r7.reply).toContain('Anna Nagar');

      const r8 = repromptForStep(anythingElse, lang);
      expect(r8.reply).toBe(s.anythingElsePrompt);
    }
  });
});

describe('closings at anything_else and greeting', () => {
  it('treats all multilingual closing phrases as goodbye at anything_else and greeting', () => {
    const cases: Array<[ 'en' | 'ta' | 'hi', string ]> = [
      ['en', "that's all"],
      ['en', 'thats all'],
      ['en', 'nothing'],
      ['en', 'nothing else'],
      ['en', 'no thanks'],
      ['en', 'thank you'],
      ['en', 'thanks'],
      ['en', 'bye'],
      ['en', 'goodbye'],
      ['en', 'done'],
      ['en', 'finished'],
      ['en', 'that is it'],
      ['en', "I'm done"],
      ['ta', 'போதும்'],
      ['ta', 'ஒன்றுமில்லை'],
      ['ta', 'ஒண்ணும் இல்ல'],
      ['ta', 'நன்றி'],
      ['ta', 'வேறு எதுவும் இல்லை'],
      ['ta', 'இவ்வளவுதான்'],
      ['ta', 'nandri'],
      ['ta', 'podhum'],
      ['hi', 'धन्यवाद'],
      ['hi', 'शुक्रिया'],
      ['hi', 'बस'],
      ['hi', 'बस इतना ही'],
      ['hi', 'कुछ नहीं'],
      ['hi', 'और कुछ नहीं'],
      ['hi', 'ठीक है बस'],
      ['hi', 'dhanyavad'],
      ['hi', 'shukriya'],
    ];

    for (const [lang, phrase] of cases) {
      // At greeting
      const gRes = stepDialog(createInitialState(lang), phrase, lang);
      expect(gRes.state.step, `greeting:${lang}:${phrase}`).toBe('greeting');
      expect(gRes.reply, `greeting:${lang}:${phrase}`).toBe(STRINGS[lang].goodbye);
      expect(gRes.expectsAnswer, `greeting:${lang}:${phrase}`).toBe(false);

      // At anything_else
      const anythingElseState = {
        ...createInitialState(lang),
        step: 'anything_else' as const,
      };
      const aRes = stepDialog(anythingElseState, phrase, lang);
      expect(aRes.state.step, `anything_else:${lang}:${phrase}`).toBe('greeting');
      expect(aRes.reply, `anything_else:${lang}:${phrase}`).toBe(STRINGS[lang].goodbye);
      expect(aRes.expectsAnswer, `anything_else:${lang}:${phrase}`).toBe(false);
    }
  });

  it('still treats போதும் and बस in non-anything_else prompts as menu commands', () => {
    const taAsk = stepDialog(createInitialState('ta'), 'பில் பார்க்கணும்', 'ta').state;
    expect(taAsk.step).toBe('ask_consumer_number');
    const taMenu = stepDialog(taAsk, 'போதும்', 'ta');
    expect(taMenu.state.step).toBe('greeting');
    expect(taMenu.reply).toBe(STRINGS.ta.greeting);
    expect(taMenu.expectsAnswer).toBe(true);

    const hiConfirm = stepDialog(createInitialState('hi'), 'बिल 041234567890', 'hi').state;
    expect(hiConfirm.step).toBe('confirm_consumer_number');
    const hiMenu = stepDialog(hiConfirm, 'बस', 'hi');
    expect(hiMenu.state.step).toBe('greeting');
    expect(hiMenu.reply).toBe(STRINGS.hi.greeting);
    expect(hiMenu.expectsAnswer).toBe(true);
  });
});

describe('language flip safeguards (C1)', () => {
  it('does not flip language on romanized haan/aama/ji or yes/no/digits/area words', () => {
    let state = createInitialState('en');
    state = stepDialog(state, 'check bill 041234567890', 'en').state;
    expect(state.step).toBe('confirm_consumer_number');

    // Romanized Hindi/Tamil yes words must not flip 'en' to 'hi' or 'ta'
    const c1 = stepDialog(state, 'haan', 'en');
    expect(c1.state.lang).toBe('en');
    expect(c1.state.step).toBe('confirm_payment');
    expect(c1.reply).toContain('640');

    const c2 = stepDialog(c1.state, 'aama', 'en');
    expect(c2.state.lang).toBe('en');
    expect(c2.ui.showUpiModal).toBe(true);
    expect(c2.reply).toContain('Paid. ₹640.');

    // "ji" at confirm step keeps English
    let s2 = stepDialog(createInitialState('en'), '041234567890', 'en').state;
    s2 = stepDialog(s2, 'ji', 'en').state;
    expect(s2.lang).toBe('en');

    // Area words in Tamil/Hindi at ask_complaint_area keep English
    let comp = stepDialog(createInitialState('en'), 'power cut', 'en').state;
    comp = stepDialog(comp, 'அண்ணா நகர்', 'en').state;
    expect(comp.lang).toBe('en');
    expect(comp.step).toBe('confirm_complaint_area');

    // Number words in Hindi at ask_consumer_number keep English
    const askNum = stepDialog(createInitialState('en'), 'check bill', 'en').state;
    const numRes = stepDialog(
      askNum,
      'शून्य चार एक दो तीन चार पाँच छह सात आठ नौ शून्य',
      'en',
    );
    expect(numRes.state.lang).toBe('en');
    expect(numRes.state.step).toBe('confirm_consumer_number');
  });

  it('switches language only on explicit language requests or full different-script utterances at greeting/menu', () => {
    // Explicit requests mid-flow and at greeting
    for (const [phrase, expectedLang] of [
      ['Hindi', 'hi'],
      ['हिंदी', 'hi'],
      ['தமிழ்', 'ta'],
      ['Tamil', 'ta'],
      ['English', 'en'],
      ['speak Hindi', 'hi'],
      ['தமிழில் பேசு', 'ta'],
    ] as const) {
      const startLang = expectedLang === 'en' ? 'hi' : 'en';
      const midState = stepDialog(createInitialState(startLang), 'check bill', startLang).state;
      const res = stepDialog(midState, phrase, startLang);
      expect(res.state.lang, phrase).toBe(expectedLang);
      expect(res.state.step, phrase).toBe('ask_consumer_number');
      expect(res.reply, phrase).toBe(STRINGS[expectedLang].askConsumerNumber);
    }

    // Full different-script utterance at greeting switches language
    const taGreeting = stepDialog(createInitialState('en'), 'என் மின்சார பில் எவ்வளவு', 'en');
    expect(taGreeting.state.lang).toBe('ta');
    expect(taGreeting.state.step).toBe('ask_consumer_number');

    const hiGreeting = stepDialog(createInitialState('en'), 'मेरा बिजली बिल कितना है', 'en');
    expect(hiGreeting.state.lang).toBe('hi');
    expect(hiGreeting.state.step).toBe('ask_consumer_number');

    // Romanized utterance at greeting does NOT switch language
    const romanGreeting = stepDialog(createInitialState('en'), 'current bill evlo irukku', 'en');
    expect(romanGreeting.state.lang).toBe('en');
  });
});

describe('complaint area validation, not-found limits, and state resets (C2, C4, C9)', () => {
  it('validates complaint area and shows tappable area picker after 3 failed tries', () => {
    let state = stepDialog(createInitialState('en'), 'power cut', 'en').state;
    expect(state.step).toBe('ask_complaint_area');

    // Reject greeting, yes/no, and <3-letter words
    for (const bad of ['hello', 'yes', 'ok']) {
      const res = stepDialog(state, bad, 'en');
      expect(res.state.step, bad).toBe('ask_complaint_area');
      state = res.state;
    }

    expect(state.attempts).toBe(3);
    const lastFail = stepDialog(
      stepDialog(stepDialog(stepDialog(createInitialState('en'), 'power cut', 'en').state, 'hello', 'en').state, 'no', 'en').state,
      'ok',
      'en',
    );
    // Actually on 2nd fail ("no" at ask_complaint_area cancels to anything_else); test non-no invalid inputs:
    let s2 = stepDialog(createInitialState('en'), 'power cut', 'en').state;
    const f1 = stepDialog(s2, 'hello', 'en');
    expect(f1.ui.showAreaPicker).toBeFalsy();
    const f2 = stepDialog(f1.state, 'yes', 'en');
    expect(f2.ui.showAreaPicker).toBeFalsy();
    const f3 = stepDialog(f2.state, 'ab', 'en');
    expect(f3.state.step).toBe('ask_complaint_area');
    expect(f3.ui.showAreaPicker).toBe(true);
    expect(f3.reply.toLowerCase()).toContain('tap');

    // Selecting a valid area from picker continues cleanly
    const picked = stepDialog(f3.state, 'Madurai', 'en');
    expect(picked.state.step).toBe('confirm_complaint_area');
    expect(picked.state.pendingArea).toBe('Madurai');
    expect(lastFail.state.step).toBe('anything_else');
  });

  it('tracks not-found consumer/cert attempts across confirmations, shows keypad + hint on 3rd, and resets to menu on 4th', () => {
    // Consumer number not-found cycle
    let state = stepDialog(createInitialState('en'), 'check bill', 'en').state;
    for (const badNum of ['999999999991', '999999999992']) {
      state = stepDialog(state, badNum, 'en').state;
      expect(state.step).toBe('confirm_consumer_number');
      const nf = stepDialog(state, 'yes', 'en');
      expect(nf.state.step).toBe('ask_consumer_number');
      expect(nf.ui.showKeypad).toBe(false);
      state = nf.state;
    }

    // 3rd not-found triggers keypad + helpful hint + menu offer
    state = stepDialog(state, '999999999993', 'en').state;
    const nf3 = stepDialog(state, 'yes', 'en');
    expect(nf3.state.step).toBe('ask_consumer_number');
    expect(nf3.state.notFoundCount).toBe(3);
    expect(nf3.ui.showKeypad).toBe(true);
    expect(nf3.ui.showNotFoundHint).toBe(true);
    expect(nf3.reply.toLowerCase()).toContain('check the number on your bill');
    expect(nf3.reply.toLowerCase()).toContain('menu');

    // 4th not-found breaks loop back to menu
    const c4 = stepDialog(nf3.state, '999999999994', 'en').state;
    const nf4 = stepDialog(c4, 'yes', 'en');
    expect(nf4.state.step).toBe('greeting');
    expect(nf4.state.notFoundCount).toBe(0);

    // Certificate not-found cycle
    let certState = stepDialog(createInitialState('ta'), 'சான்றிதழ் நிலை', 'ta').state;
    for (const badCert of ['99990001', '99990002']) {
      certState = stepDialog(certState, badCert, 'ta').state;
      certState = stepDialog(certState, 'ஆமாம்', 'ta').state;
      expect(certState.step).toBe('ask_cert_id');
    }
    certState = stepDialog(certState, '99990003', 'ta').state;
    const certNf3 = stepDialog(certState, 'ஆமாம்', 'ta');
    expect(certNf3.ui.showKeypad).toBe(true);
    expect(certNf3.ui.showNotFoundHint).toBe(true);
    expect(certNf3.reply).toContain('மெனு');
  });

  it('clears previousDigits, pendingArea, pendingDigits, attempts, and notFoundCount on start/menu/finish (C9)', () => {
    let state = stepDialog(createInitialState('en'), 'check bill', 'en').state;
    state = stepDialog(state, '041234567890', 'en').state;
    expect(state.previousDigits).toBe('041234567890');

    // Confirm and pay -> clears all pending state
    state = stepDialog(state, 'yes', 'en').state;
    expect(state.previousDigits).toBeNull();
    const paid = stepDialog(state, 'yes', 'en');
    expect(paid.state.previousDigits).toBeNull();
    expect(paid.state.pendingDigits).toBeNull();
    expect(paid.state.pendingArea).toBeNull();
    expect(paid.state.attempts).toBe(0);
    expect(paid.state.notFoundCount).toBe(0);

    // Partial complaint flow then menu command -> clears pendingArea & attempts
    let comp = stepDialog(paid.state, 'power cut', 'en').state;
    comp = stepDialog(comp, 'Madurai', 'en').state;
    expect(comp.pendingArea).toBe('Madurai');
    const back = stepDialog(comp, 'menu', 'en');
    expect(back.state.step).toBe('greeting');
    expect(back.state.pendingArea).toBeNull();
    expect(back.state.previousDigits).toBeNull();
    expect(back.state.attempts).toBe(0);
  });
});
