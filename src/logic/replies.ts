import type { CertificateStatus, CertificateType, Language } from '../types';
import { groupDigits, speakDigits } from './numbers';
import { wordCount } from './text';

const MONTHS: Record<Language, readonly string[]> = {
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  ta: [
    'ஜனவரி',
    'பிப்ரவரி',
    'மார்ச்',
    'ஏப்ரல்',
    'மே',
    'ஜூன்',
    'ஜூலை',
    'ஆகஸ்ட்',
    'செப்டம்பர்',
    'அக்டோபர்',
    'நவம்பர்',
    'டிசம்பர்',
  ],
  hi: [
    'जनवरी',
    'फरवरी',
    'मार्च',
    'अप्रैल',
    'मई',
    'जून',
    'जुलाई',
    'अगस्त',
    'सितंबर',
    'अक्टूबर',
    'नवंबर',
    'दिसंबर',
  ],
};

const MORE: Record<Language, string> = {
  en: 'Anything else?',
  ta: 'வேறு ஏதாவது?',
  hi: 'और कुछ?',
};

const CONFIRM: Record<Language, string> = {
  en: 'Correct?',
  ta: 'சரியா?',
  hi: 'सही?',
};

const CERT_TYPE: Record<Language, Record<CertificateType, string>> = {
  en: {
    income: 'Income certificate',
    community: 'Community certificate',
    nativity: 'Nativity certificate',
    first_graduate: 'First graduate certificate',
  },
  ta: {
    income: 'வருமான சான்றிதழ்',
    community: 'சமுதாய சான்றிதழ்',
    nativity: 'பூர்வீக சான்றிதழ்',
    first_graduate: 'முதல் பட்டதாரி சான்றிதழ்',
  },
  hi: {
    income: 'आय प्रमाणपत्र',
    community: 'जाति प्रमाणपत्र',
    nativity: 'मूल निवास प्रमाणपत्र',
    first_graduate: 'प्रथम स्नातक प्रमाणपत्र',
  },
};

const CERT_STATUS_SENTENCE: Record<Language, Record<CertificateStatus, string>> = {
  en: {
    approved: 'is approved',
    pending: 'is pending',
    rejected: 'was rejected',
    processing: 'is in progress',
  },
  ta: {
    approved: 'அங்கீகரிக்கப்பட்டது',
    pending: 'நிலுவையில் உள்ளது',
    rejected: 'நிராகரிக்கப்பட்டது',
    processing: 'செயலில் உள்ளது',
  },
  hi: {
    approved: 'स्वीकृत है',
    pending: 'लंबित है',
    rejected: 'अस्वीकृत है',
    processing: 'प्रक्रिया में है',
  },
};

export const CERT_STATUS_SHORT: Record<Language, Record<CertificateStatus, string>> = {
  en: {
    approved: 'Approved',
    pending: 'Pending',
    rejected: 'Rejected',
    processing: 'In progress',
  },
  ta: {
    approved: 'அங்கீகாரம்',
    pending: 'நிலுவை',
    rejected: 'நிராகரிப்பு',
    processing: 'செயலில்',
  },
  hi: {
    approved: 'स्वीकृत',
    pending: 'लंबित',
    rejected: 'अस्वीकृत',
    processing: 'प्रक्रिया में',
  },
};

export const UI = {
  listening: { ta: 'கேட்கிறேன்', hi: 'सुन रहे हैं', en: 'Listening' },
  history: { ta: 'முன்பு', hi: 'पिछला', en: 'History' },
  sms: { ta: 'குறுந்தகவல் அனுப்பப்பட்டது', hi: 'एसएमएस भेज दिया', en: 'SMS sent' },
  send: { ta: 'அனுப்பு', hi: 'भेजें', en: 'Send' },
  langName: { ta: 'தமிழ்', hi: 'हिंदी', en: 'English' },
  brand: 'SevaBol',
} as const;

export function dueParts(iso: string, language: Language): { day: string; month: string } {
  const [, monthRaw, dayRaw] = iso.split('-');
  const monthIndex = Number(monthRaw) - 1;
  const months = MONTHS[language];
  return {
    day: String(Number(dayRaw)),
    month: months[monthIndex] ?? '',
  };
}

/** Append "Anything else?" only while the caption stays within 15 words. */
export function withMore(main: string, language: Language): string {
  const combined = `${main} ${MORE[language]}`;
  return wordCount(combined) <= 15 ? combined : main;
}

export function greeting(language: Language): string {
  if (language === 'ta') {
    return 'வணக்கம்! நான் சேவாபோல். பில் பார்க்கலாம், கட்டலாம், சான்றிதழ் பார்க்கலாம். என்ன வேண்டும்?';
  }
  if (language === 'hi') {
    return 'नमस्ते! मैं सेवाबोल हूँ। बिल देखें, बिल भरें, या प्रमाणपत्र देखें। क्या चाहिए?';
  }
  return "Vanakkam! I'm SevaBol. You can check your bill, pay it, or check a certificate. What do you need?";
}

export function optionsPrompt(language: Language): string {
  if (language === 'ta') return 'பில், கட்டணம், அல்லது சான்றிதழ்?';
  if (language === 'hi') return 'बिल, भुगतान, या प्रमाणपत्र?';
  return 'Bill, payment, or certificate?';
}

export function askBillNumber(language: Language): string {
  if (language === 'ta') return '12 இலக்க நுகர்வோர் எண்ணைச் சொல்லுங்கள்.';
  if (language === 'hi') return '12 अंकों का उपभोक्ता नंबर बोलिए.';
  return 'Say your 12-digit consumer number.';
}

export function askCertNumber(language: Language): string {
  if (language === 'ta') return 'விண்ணப்ப எண் அல்லது மொபைல் சொல்லுங்கள்.';
  if (language === 'hi') return 'आवेदन नंबर या मोबाइल बोलिए.';
  return 'Say the application number or mobile.';
}

export function numberConfirm(language: Language, digits: string): { caption: string; speech: string } {
  const question = CONFIRM[language];
  return {
    caption: `${groupDigits(digits)}. ${question}`,
    speech: `${speakDigits(digits, language)} ${question}`,
  };
}

export function retryBill(language: Language): string {
  if (language === 'ta') return '12 இலக்கங்களை மீண்டும் சொல்லுங்கள்.';
  if (language === 'hi') return '12 अंक फिर से बोलिए.';
  return 'Say all 12 digits again.';
}

export function heardPartialBill(language: Language, heard: number): string {
  if (language === 'ta') return `${heard} இலக்கம் கேட்டேன். 12 சொல்லுங்கள்.`;
  if (language === 'hi') return `${heard} अंक सुने. 12 बोलिए.`;
  return `I heard ${heard} digits. Say all 12.`;
}

export function retryCert(language: Language): string {
  if (language === 'ta') return 'விண்ணப்ப எண் அல்லது மொபைல் மீண்டும் சொல்லுங்கள்.';
  if (language === 'hi') return 'आवेदन नंबर या मोबाइल फिर बोलिए.';
  return 'Say the application or mobile number.';
}

export function keypadPrompt(language: Language): string {
  if (language === 'ta') return 'விசைப்பலகையில் எண்ணைத் தட்டவும்.';
  if (language === 'hi') return 'कीपैड पर नंबर दबाएँ.';
  return 'Tap the number on the keypad.';
}

export function notFoundBill(language: Language): string {
  if (language === 'ta') return 'அந்த எண்ணுக்கு பில் இல்லை. மீண்டும் சொல்லுங்கள்.';
  if (language === 'hi') return 'इस नंबर पर बिल नहीं. फिर बोलिए.';
  return 'No bill for that number. Say it again.';
}

export function notFoundCert(language: Language): string {
  if (language === 'ta') return 'அந்த எண்ணுக்கு சான்றிதழ் இல்லை. மீண்டும் சொல்லுங்கள்.';
  if (language === 'hi') return 'इस नंबर पर प्रमाणपत्र नहीं. फिर बोलिए.';
  return 'No certificate for that number. Say it again.';
}

export function billStatus(language: Language, amount: number, dueIso: string, paid: boolean): string {
  const { day, month } = dueParts(dueIso, language);
  if (language === 'ta') {
    const tail = paid ? 'செலுத்தியாச்சு.' : 'பாக்கி.';
    return `பில் ₹${amount}. கடைசி ${day} ${month}. ${tail}`;
  }
  if (language === 'hi') {
    const tail = paid ? 'भरा हुआ.' : 'बकाया.';
    return `बिल ₹${amount}. अंतिम ${day} ${month}. ${tail}`;
  }
  const tail = paid ? 'Already paid.' : 'Unpaid.';
  return `Bill is ₹${amount}, due ${day} ${month}. ${tail}`;
}

/** English matches the hackathon line. Amount and date are filled from the account. */
export function payAsk(language: Language, amount: number, dueIso: string): string {
  const { day, month } = dueParts(dueIso, language);
  if (language === 'ta') return `பில் ₹${amount}. கடைசி ${day} ${month}. யூபிஐயில் கட்டட்டுமா?`;
  if (language === 'hi') return `बिल ₹${amount}, ${day} ${month} तक. क्या यूपीआई से भरूँ?`;
  return `Your bill is ₹${amount}, due on ${day} ${month}. Shall I pay it with UPI?`;
}

export function payClarify(language: Language): string {
  if (language === 'ta') return 'கட்ட ஆமா அல்லது இல்லை.';
  if (language === 'hi') return 'हाँ बोलिए, या नहीं.';
  return 'Say yes to pay, or no.';
}

export function openingUpi(language: Language): string {
  if (language === 'ta') return 'யூபிஐ திறக்கிறது.';
  if (language === 'hi') return 'यूपीआई खुल रहा है.';
  return 'Opening UPI.';
}

export function paidLine(language: Language, amount: number): string {
  if (language === 'ta') return `செலுத்தியாச்சு. ₹${amount}. எஸ்எம்எஸ் ரசீது அனுப்பினேன்.`;
  if (language === 'hi') return `भर दिया. ₹${amount}. एसएमएस रसीद भेज दी.`;
  return `Paid. ₹${amount}. I've sent you an SMS receipt.`;
}

export function cancelled(language: Language): string {
  if (language === 'ta') return 'கட்டணம் நிறுத்தப்பட்டது.';
  if (language === 'hi') return 'भुगतान रद्द.';
  return 'Payment cancelled.';
}

export function alreadyPaid(language: Language): string {
  if (language === 'ta') return 'இந்த பில் ஏற்கெனவே செலுத்தப்பட்டது.';
  if (language === 'hi') return 'यह बिल पहले से भरा है.';
  return 'This bill is already paid.';
}

export function certSentence(language: Language, type: CertificateType, status: CertificateStatus): string {
  const name = CERT_TYPE[language][type];
  const tail = CERT_STATUS_SENTENCE[language][status];
  if (language === 'en') return `${name} ${tail}.`;
  return `${name} ${tail}.`;
}

export function certTitle(language: Language, type: CertificateType): string {
  return CERT_TYPE[language][type];
}

export function historyBill(language: Language, amount: number, paid: boolean): string {
  if (language === 'ta') return paid ? `பில் ₹${amount} செலுத்தியது` : `பில் ₹${amount} பாக்கி`;
  if (language === 'hi') return paid ? `बिल ₹${amount} भरा` : `बिल ₹${amount} बकाया`;
  return paid ? `Bill ₹${amount} paid` : `Bill ₹${amount} unpaid`;
}

export function historyPayment(language: Language, amount: number): string {
  if (language === 'ta') return `₹${amount} செலுத்தியது`;
  if (language === 'hi') return `₹${amount} भुगतान`;
  return `Paid ₹${amount}`;
}

export function historyCert(language: Language, type: CertificateType, status: CertificateStatus): string {
  return `${certTitle(language, type)} ${CERT_STATUS_SHORT[language][status]}`;
}
