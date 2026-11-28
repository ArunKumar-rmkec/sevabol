import { describe, expect, it } from 'vitest';
import { detectIntent, isClearNo, isClearYes } from './intent';

describe('detectIntent', () => {
  it('hears Tamil bill, payment, and certificate requests', () => {
    expect(detectIntent('என் மின்சார பில் எவ்வளவு')).toMatchObject({ intent: 'bill_status', language: 'ta' });
    expect(detectIntent('பில் பாக்கணும்')).toMatchObject({ intent: 'bill_status', language: 'ta' });
    expect(detectIntent('பில் கட்டணும்')).toMatchObject({ intent: 'bill_pay', language: 'ta' });
    expect(detectIntent('வருமான சான்றிதழ் ஸ்டேட்டஸ்')).toMatchObject({ intent: 'certificate', language: 'ta' });
    expect(detectIntent('ஆமா')).toMatchObject({ intent: 'yes', language: 'ta' });
    expect(detectIntent('இல்லை')).toMatchObject({ intent: 'no', language: 'ta' });
  });

  it('hears Hindi bill, payment, and certificate requests', () => {
    expect(detectIntent('मेरा बिजली का बिल बताओ')).toMatchObject({ intent: 'bill_status', language: 'hi' });
    expect(detectIntent('बिल कितना आया')).toMatchObject({ intent: 'bill_status', language: 'hi' });
    expect(detectIntent('बिल यूपीआई से भर दो')).toMatchObject({ intent: 'bill_pay', language: 'hi' });
    expect(detectIntent('आय प्रमाण पत्र का स्टेटस बताओ')).toMatchObject({
      intent: 'certificate',
      language: 'hi',
    });
    expect(detectIntent('हाँ')).toMatchObject({ intent: 'yes', language: 'hi' });
    expect(detectIntent('नहीं')).toMatchObject({ intent: 'no', language: 'hi' });
  });

  it('hears English requests', () => {
    expect(detectIntent('check my electricity bill')).toMatchObject({ intent: 'bill_status', language: 'en' });
    expect(detectIntent('What is my electricity bill')).toMatchObject({ intent: 'bill_status', language: 'en' });
    expect(detectIntent('pay my bill with upi')).toMatchObject({ intent: 'bill_pay', language: 'en' });
    expect(detectIntent('I want to pay the bill')).toMatchObject({ intent: 'bill_pay', language: 'en' });
    expect(detectIntent('income certificate status')).toMatchObject({ intent: 'certificate', language: 'en' });
    expect(detectIntent('yes')).toMatchObject({ intent: 'yes', language: 'en' });
    expect(detectIntent('no')).toMatchObject({ intent: 'no', language: 'en' });
  });

  it('hears Tanglish and Hinglish code-mixing and replies in that language', () => {
    expect(detectIntent('en bill check pannunga')).toMatchObject({ intent: 'bill_status', language: 'ta' });
    expect(detectIntent('current bill evlo')).toMatchObject({ intent: 'bill_status', language: 'ta' });
    expect(detectIntent('en current bill evlo nu sollunga')).toMatchObject({
      intent: 'bill_status',
      language: 'ta',
    });
    expect(detectIntent('bill pay pannunga')).toMatchObject({ intent: 'bill_pay', language: 'ta' });
    expect(detectIntent('bill pay pannunga upi la')).toMatchObject({ intent: 'bill_pay', language: 'ta' });
    expect(detectIntent('income certificate check pannunga')).toMatchObject({
      intent: 'certificate',
      language: 'ta',
    });
    expect(detectIntent('aama seri')).toMatchObject({ intent: 'yes', language: 'ta' });

    expect(detectIntent('mera bijli bill check karo')).toMatchObject({ intent: 'bill_status', language: 'hi' });
    expect(detectIntent('mera bill kitna hai')).toMatchObject({ intent: 'bill_status', language: 'hi' });
    expect(detectIntent('bill pay kar do upi se')).toMatchObject({ intent: 'bill_pay', language: 'hi' });
    expect(detectIntent('certificate ka status batao')).toMatchObject({
      intent: 'certificate',
      language: 'hi',
    });
    expect(detectIntent('nahi')).toMatchObject({ intent: 'no', language: 'hi' });
  });

  it('offers no task when the utterance is unclear', () => {
    expect(detectIntent('hello what can you do').intent).toBe('unknown');
    expect(detectIntent('something random').intent).toBe('unknown');
    expect(detectIntent('what do you need').intent).toBe('unknown');
  });
});

describe('clear yes and no', () => {
  it('accepts a short affirmation and rejects hedges, refusals, and mixed answers', () => {
    expect(isClearYes('yes')).toBe(true);
    expect(isClearYes('ஆமா')).toBe(true);
    expect(isClearYes('हाँ जी')).toBe(true);
    expect(isClearYes('ok pay')).toBe(true);
    expect(isClearYes('maybe')).toBe(false);
    expect(isClearYes('maybe later')).toBe(false);
    expect(isClearYes('yes no')).toBe(false);
    expect(isClearYes('no')).toBe(false);
    expect(isClearYes('hello there')).toBe(false);

    expect(isClearNo('no')).toBe(true);
    expect(isClearNo('இல்லை')).toBe(true);
    expect(isClearNo('வேண்டாம்')).toBe(true);
    expect(isClearNo('नहीं')).toBe(true);
    expect(isClearNo('nahi')).toBe(true);
    expect(isClearNo('cancel')).toBe(true);
    expect(isClearNo('yes')).toBe(false);
    expect(isClearNo('हाँ')).toBe(false);
  });
});
