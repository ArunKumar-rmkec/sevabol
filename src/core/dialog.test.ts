import { describe, expect, it } from 'vitest';
import {
  createInitialState,
  handleSilence,
  stepDialog,
  submitKeypadDigits,
} from './dialog';
import {
  formatHistoryItem,
  localizeCertificate,
  localizeDate,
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
    const rHi = stepDialog(hiState, 'कुछ नहीं', 'hi');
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
