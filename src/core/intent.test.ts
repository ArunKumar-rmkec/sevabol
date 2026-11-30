import { describe, expect, it } from 'vitest';
import { detectIntent, detectSpokenLang, isClosingPhrase, isMenuCommand } from './intent';

describe('detectIntent', () => {
  it('detects English intents accurately', () => {
    expect(detectIntent('Check my electricity bill')).toBe('bill_status');
    expect(detectIntent('What is my TNEB due amount?')).toBe('bill_status');
    expect(detectIntent('Is my bill already paid?')).toBe('bill_status');
    expect(detectIntent('Pay my electricity bill with UPI')).toBe('bill_pay');
    expect(detectIntent('Check my income certificate status')).toBe('certificate_status');
    expect(detectIntent('Report a power cut')).toBe('complaint');
    expect(detectIntent('There is no power in my street')).toBe('complaint');
    expect(detectIntent('I want to file a complaint')).toBe('complaint');
    for (const complaintPhrase of [
      'current poiduchu',
      'light poiduchu',
      'current illa',
      'current illai',
      'power poiduchu',
      'bijli gayi',
      'bijli gai',
      'bijli chali gayi',
      'light gayi',
      'கரண்ட் போச்சு',
      'கரண்ட் இல்லை',
      'மின்சாரம் போச்சு',
      'बिजली चली गई',
    ]) {
      expect(detectIntent(complaintPhrase), complaintPhrase).toBe('complaint');
    }
    expect(detectIntent('current bill evvalavu')).toBe('bill_status');
    expect(detectIntent('my current bill')).toBe('bill_status');
    expect(detectIntent('Yes, that is correct')).toBe('yes');
    expect(detectIntent('No, wrong number')).toBe('no');
    expect(detectIntent("No, don't pay it")).toBe('no');
    expect(detectIntent('What is the weather today?')).toBe('unknown');
  });

  it('detects Tamil script intents accurately', () => {
    expect(detectIntent('என் மின்சார பில் எவ்வளவு?')).toBe('bill_status');
    expect(detectIntent('கரண்ட் பில் பார்க்கணும்')).toBe('bill_status');
    expect(detectIntent('என் மின்சார பில் கட்டணும்')).toBe('bill_pay');
    expect(detectIntent('வருமான சான்றிதழ் நிலை என்ன?')).toBe('certificate_status');
    expect(detectIntent('கரண்ட் கட்')).toBe('complaint');
    expect(detectIntent('மின்தடை புகார்')).toBe('complaint');
    expect(detectIntent('பவர் கட்')).toBe('complaint');
    expect(detectIntent('ஆமாம் சரி')).toBe('yes');
    expect(detectIntent('இல்லை வேண்டாம்')).toBe('no');
  });

  it('detects Hindi Devanagari intents accurately', () => {
    expect(detectIntent('मेरा बिजली बिल कितना है?')).toBe('bill_status');
    expect(detectIntent('मेरा बिजली बिल भरना है')).toBe('bill_pay');
    expect(detectIntent('आय प्रमाणपत्र का स्टेटस बताइए')).toBe('certificate_status');
    expect(detectIntent('बिजली गई')).toBe('complaint');
    expect(detectIntent('बिजली नहीं आ रही')).toBe('complaint');
    expect(detectIntent('शिकायत दर्ज करनी है')).toBe('complaint');
    expect(detectIntent('हाँ ठीक है')).toBe('yes');
    expect(detectIntent('नहीं गलत है')).toBe('no');
  });

  it('detects Tanglish and Hinglish code-mixed intents accurately', () => {
    expect(detectIntent('current bill evlo irukku')).toBe('bill_status');
    expect(detectIntent('current illa')).toBe('complaint');
    expect(detectIntent('eb bill kattanum')).toBe('bill_pay');
    expect(detectIntent('income certificate status sollu')).toBe('certificate_status');
    expect(detectIntent('aama seri pannunga')).toBe('yes');
    expect(detectIntent('illa thappu')).toBe('no');

    expect(detectIntent('bijli bill kitna hai')).toBe('bill_status');
    expect(detectIntent('light gayi')).toBe('complaint');
    expect(detectIntent('bijli bill bharna hai')).toBe('bill_pay');
    expect(detectIntent('aay praman patra ka status')).toBe('certificate_status');
    expect(detectIntent('haan ji sahi hai')).toBe('yes');
    expect(detectIntent('nahi galat hai')).toBe('no');
  });

  it('respects expectingYesNo context for confirmation phrases', () => {
    expect(detectIntent('yes pay it', { expectingYesNo: true })).toBe('yes');
    expect(detectIntent('no cancel payment', { expectingYesNo: true })).toBe('no');
    expect(detectIntent('aama kattunga', { expectingYesNo: true })).toBe('yes');
    expect(detectIntent('nahi mat bharo', { expectingYesNo: true })).toBe('no');

    // Bare pay / கட்டு / भरो mean bill_pay at greeting, but yes when expectingYesNo
    expect(detectIntent('pay')).toBe('bill_pay');
    expect(detectIntent('கட்டு')).toBe('bill_pay');
    expect(detectIntent('भरो')).toBe('bill_pay');

    for (const phrase of [
      'pay',
      'pay it',
      'pay now',
      'ok pay',
      'go ahead and pay',
      'sure',
      'sure go ahead',
      'pay pannu',
      'pannu',
      'pannunga',
      'கட்டு',
      'கட்டுங்க',
      'கட்டுங்கள்',
      'ஆமா கட்டு',
      'கட்டிடு',
      'भरो',
      'भर दो',
      'भर दीजिए',
      'कर दो',
      'कर दीजिए',
      'पे कर दो',
      'pay kar do',
      'haan bhar do',
      'kar do',
      'bhar do',
    ]) {
      expect(detectIntent(phrase, { expectingYesNo: true }), phrase).toBe('yes');
    }

    for (const noPhrase of [
      'no',
      'வேண்டாம்',
      'नहीं',
      'nahi',
      'cancel',
      'stop',
      'illa',
      'mat karo',
      "don't",
    ]) {
      expect(detectIntent(noPhrase, { expectingYesNo: true }), noPhrase).toBe('no');
    }
  });
});

describe('detectSpokenLang', () => {
  it('identifies Tamil, Hindi, Tanglish, Hinglish, and falls back otherwise', () => {
    expect(detectSpokenLang('என் பில் எவ்வளவு', 'en')).toBe('ta');
    expect(detectSpokenLang('मेरा बिजली बिल', 'en')).toBe('hi');
    expect(detectSpokenLang('current bill evlo', 'en')).toBe('ta');
    expect(detectSpokenLang('bijli bill kitna hai', 'en')).toBe('hi');
    expect(detectSpokenLang('check my electricity bill', 'ta')).toBe('ta');
    expect(detectSpokenLang('check my electricity bill', 'en')).toBe('en');
  });
});

describe('isMenuCommand', () => {
  it('recognizes English, Tamil, Hindi, Tanglish, and Hinglish menu commands', () => {
    for (const cmd of [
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
      'போதும்',
      'முதலில் இருந்து',
      'திரும்ப',
      'மெனு',
      'நிறுத்து',
      'mudhal irundhu',
      'रुको',
      'वापस',
      'मेनू',
      'शुरू से',
      'बंद करो',
      'पीछे',
      'wapas',
      'peeche',
    ]) {
      expect(isMenuCommand(cmd), cmd).toBe(true);
    }

    expect(isMenuCommand('போதும்', { allowPodhum: false })).toBe(false);
    expect(isMenuCommand('बस', { allowPodhum: false })).toBe(false);
    expect(isMenuCommand('बस')).toBe(true);
    expect(isMenuCommand('yes')).toBe(false);
    expect(isMenuCommand('Anna Nagar')).toBe(false);
  });
});

describe('isClosingPhrase', () => {
  it('recognizes English, Tamil, Hindi, Tanglish, and Hinglish closing phrases without misreading as flow intents', () => {
    const closings = [
      "that's all",
      'thats all',
      'nothing',
      'nothing else',
      'no thanks',
      'thank you',
      'thanks',
      'bye',
      'goodbye',
      'done',
      'finished',
      'that is it',
      "I'm done",
      'போதும்',
      'ஒன்றுமில்லை',
      'ஒண்ணும் இல்ல',
      'நன்றி',
      'வேறு எதுவும் இல்லை',
      'இவ்வளவுதான்',
      'धन्यवाद',
      'शुक्रिया',
      'बस',
      'बस इतना ही',
      'कुछ नहीं',
      'और कुछ नहीं',
      'ठीक है बस',
      'dhanyavad',
      'shukriya',
      'nandri',
      'podhum',
    ];

    for (const phrase of closings) {
      expect(isClosingPhrase(phrase), phrase).toBe(true);
      const intent = detectIntent(phrase);
      expect(
        ['bill_status', 'bill_pay', 'certificate_status', 'complaint'],
        `${phrase} should not map to a flow intent`,
      ).not.toContain(intent);
    }
  });
});
