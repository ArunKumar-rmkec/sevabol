import type { CertificateRecord, HistoryItem, Lang, MicErrorCode } from './types';

export const MIC_ERROR_CODES: readonly MicErrorCode[] = [
  'denied',
  'no-speech',
  'no-mic',
  'network',
  'unsupported',
];

export function mapRecognitionError(rawError: string): MicErrorCode {
  switch (rawError) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'denied';
    case 'no-speech':
    case 'aborted':
      return 'no-speech';
    case 'audio-capture':
      return 'no-mic';
    case 'network':
      return 'network';
    case 'not-supported':
    case 'start-failed':
      return 'unsupported';
    default:
      return 'no-mic';
  }
}

export interface MicErrorCopy {
  title: string;
  message: string;
  speech: string;
}

export interface LanguageStrings {
  nativeName: string;
  bcp47: string;
  greeting: string;
  askConsumerNumber: string;
  repromptConsumerNumber: (heardCount: number) => string;
  showKeypadConsumer: string;
  confirmNumber: (groupedDigits: string) => string;
  consumerNotFound: string;
  consumerNotFoundHint: string;
  billStatusUnpaid: (name: string, amount: number, dueDate: string) => string;
  billStatusPaid: (name: string, amount: number) => string;
  confirmPayment: (amount: number, dueDate: string) => string;
  paymentSuccess: (amount: number) => string;
  paymentCancelled: string;
  paymentUnclearFallback: string;
  alreadyPaid: (amount: number) => string;
  askCertId: string;
  repromptCertId: (heardCount: number) => string;
  showKeypadCert: string;
  certNotFound: string;
  certNotFoundHint: string;
  certStatusResult: (cert: CertificateRecord) => string;
  askComplaintArea: string;
  repromptComplaintArea: string;
  showAreaPicker: string;
  confirmComplaintArea: (area: string) => string;
  complaintRegistered: (groupedTicketDigits: string, eta: string) => string;
  unclearIntent: string;
  anythingElsePrompt: string;
  goodbye: string;
  micErrors: Record<MicErrorCode, MicErrorCopy>;
  ui: {
    subtitle: string;
    tapToSpeak: string;
    listening: string;
    youSaid: string;
    sevaBol: string;
    replay: string;
    voiceUnavailable: string;
    changeLang: string;
    billCardTitle: string;
    consumerLabel: string;
    amountLabel: string;
    dueLabel: string;
    statusLabel: string;
    paidLabel: string;
    unpaidLabel: string;
    historyTitle: string;
    keypadTitle: string;
    keypadSubmit: string;
    keypadClear: string;
    keypadBackspace: string;
    demoPlaceholder: string;
    demoSend: string;
    upiTitle: string;
    upiProcessing: string;
    upiConfirmBtn: string;
    receiptTitle: string;
    txnIdLabel: string;
    smsReceiptSent: string;
    certCardTitle: string;
    appNumberLabel: string;
    mobileLabel: string;
    complaintCardTitle: string;
    ticketLabel: string;
    areaLabel: string;
    etaLabel: string;
    registeredLabel: string;
    smsComplaintSent: string;
    clearHistory: string;
    howItWorksTitle: string;
    stepSpeechLabel: string;
    stepEngineLabel: string;
    stepReplyLabel: string;
    samplesLabel: string;
    largeTextOn: string;
    largeTextOff: string;
    handsFreeLabel: string;
    handsFreeOn: string;
    handsFreeOff: string;
    speaking: string;
    pickerButton: string;
    micErrorRetry: string;
    chromeLabel: string;
    resetDemo: string;
    areaPickerTitle: string;
    demoSampleHint: string;
    tapToStart: string;
  };
}

const MONTH_MAP: Record<string, { ta: string; hi: string }> = {
  January: { ta: 'ஜனவரி', hi: 'जनवरी' },
  February: { ta: 'பிப்ரவரி', hi: 'फ़रवरी' },
  March: { ta: 'மார்ச்', hi: 'मार्च' },
  April: { ta: 'ஏப்ரல்', hi: 'अप्रैल' },
  May: { ta: 'மே', hi: 'मई' },
  June: { ta: 'ஜூன்', hi: 'जून' },
  July: { ta: 'ஜூலை', hi: 'जुलाई' },
  August: { ta: 'ஆகஸ்ட்', hi: 'अगस्त' },
  September: { ta: 'செப்டம்பர்', hi: 'सितंबर' },
  October: { ta: 'அக்டோபர்', hi: 'अक्टूबर' },
  November: { ta: 'நவம்பர்', hi: 'नवंबर' },
  December: { ta: 'டிசம்பர்', hi: 'दिसंबर' },
  Today: { ta: 'இன்று', hi: 'आज' },
};

export function localizeDate(dateStr: string, lang: Lang): string {
  if (lang === 'en') return dateStr;
  let result = dateStr;
  for (const [enWord, localized] of Object.entries(MONTH_MAP)) {
    result = result.replace(new RegExp(`\\b${enWord}\\b`, 'gi'), localized[lang]);
  }
  return result;
}

const CERT_TYPE_MAP: Record<string, { ta: string; hi: string }> = {
  'Income Certificate': { ta: 'வருமானச் சான்றிதழ்', hi: 'आय प्रमाणपत्र' },
  'Community Certificate': { ta: 'சாதிச் சான்றிதழ்', hi: 'जाति प्रमाणपत्र' },
  'Nativity Certificate': { ta: 'இருப்பிடச் சான்றிதழ்', hi: 'निवास प्रमाणपत्र' },
  'Senior Citizen Certificate': { ta: 'மூத்த குடிமக்கள் சான்றிதழ்', hi: 'वरिष्ठ नागरिक प्रमाणपत्र' },
  'First Graduate Certificate': { ta: 'முதல் பட்டதாரி சான்றிதழ்', hi: 'प्रथम स्नातक प्रमाणपत्र' },
};

const CERT_STATUS_MAP: Record<CertificateRecord['status'], { en: string; ta: string; hi: string }> = {
  approved: {
    en: 'approved and ready to download',
    ta: 'ஒப்புதல் அளிக்கப்பட்டு தயாராக உள்ளது',
    hi: 'स्वीकृत और डाउनलोड के लिए तैयार',
  },
  pending: {
    en: 'pending officer verification',
    ta: 'அதிகாரி சரிபார்ப்பில் உள்ளது',
    hi: 'अधिकारी जांच के लिए लंबित',
  },
  ready: {
    en: 'ready for collection at e-Sevai',
    ta: 'இ-சேவை மையத்தில் தயாராக உள்ளது',
    hi: 'ई-सेवा केंद्र पर तैयार',
  },
};

export const CERT_STATUS_BADGE: Record<Lang, Record<CertificateRecord['status'], string>> = {
  en: { approved: 'Approved', pending: 'Pending', ready: 'Ready' },
  ta: { approved: 'ஒப்புதல்', pending: 'நிலுவையில்', ready: 'தயார்' },
  hi: { approved: 'स्वीकृत', pending: 'लंबित', ready: 'तैयार' },
};

export function localizeCertificateType(certificateType: string, lang: Lang): string {
  if (lang === 'en') return certificateType;
  return CERT_TYPE_MAP[certificateType]?.[lang] ?? certificateType;
}

export function localizeCertificate(
  cert: CertificateRecord,
  lang: Lang,
): { certificateType: string; statusDetail: string } {
  if (lang === 'en') {
    return {
      certificateType: cert.certificateType,
      statusDetail: cert.statusDetail,
    };
  }
  const translated = cert.translations?.[lang];
  return {
    certificateType:
      translated?.certificateType ?? localizeCertificateType(cert.certificateType, lang),
    statusDetail: translated?.statusDetail ?? CERT_STATUS_MAP[cert.status][lang],
  };
}

export function localizeName(
  record: { name?: string; nameTa?: string; nameHi?: string },
  lang: Lang,
): string {
  if (lang === 'ta') return record.nameTa || record.name || '';
  if (lang === 'hi') return record.nameHi || record.name || '';
  return record.name || '';
}

export function localizeApplicantName(cert: CertificateRecord, lang: Lang): string {
  return localizeName(
    {
      name: cert.applicantName,
      nameTa: cert.applicantNameTa,
      nameHi: cert.applicantNameHi,
    },
    lang,
  );
}

const DURATION_MAP: Record<string, { ta: string; hi: string }> = {
  '2 hours': { ta: '2 மணி நேரம்', hi: '2 घंटे' },
  '3 hours': { ta: '3 மணி நேரம்', hi: '3 घंटे' },
  '90 minutes': { ta: '90 நிமிடம்', hi: '90 मिनट' },
};

const DURATION_SUFFIX_MAP: Record<string, { ta: string; hi: string }> = {
  '2 hours': { ta: '2 மணி நேரத்தில்', hi: '2 घंटे में' },
  '3 hours': { ta: '3 மணி நேரத்தில்', hi: '3 घंटे में' },
  '90 minutes': { ta: '90 நிமிடத்தில்', hi: '90 मिनट में' },
};

export function localizeDuration(duration: string, lang: Lang): string {
  if (lang === 'en') return duration;
  return DURATION_MAP[duration]?.[lang] ?? duration;
}

export function localizeDurationWithSuffix(duration: string, lang: Lang): string {
  if (lang === 'en') return duration;
  return DURATION_SUFFIX_MAP[duration]?.[lang] ?? localizeDuration(duration, lang);
}

export function formatHistoryTimestamp(timestamp: string, lang: Lang): string {
  const parsed = new Date(timestamp);
  if (Number.isNaN(parsed.getTime())) {
    return timestamp;
  }
  return parsed.toLocaleTimeString(STRINGS[lang].bcp47, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatHistoryItem(item: HistoryItem, lang: Lang): string {
  if (
    (item.type === 'bill_status' || item.type === 'bill_pay') &&
    item.name !== undefined &&
    item.amount !== undefined
  ) {
    const statusLabel = item.paid
      ? STRINGS[lang].ui.paidLabel
      : STRINGS[lang].ui.unpaidLabel;
    const displayName = localizeName(item, lang);
    return `${displayName} • ₹${item.amount} (${statusLabel})`;
  }
  if (item.type === 'certificate_status' && item.certificateType && item.certStatus) {
    const certLabel = localizeCertificateType(item.certificateType, lang);
    const statusLabel = CERT_STATUS_BADGE[lang][item.certStatus];
    return `${certLabel} • ${statusLabel}`;
  }
  if (item.type === 'complaint' && item.ticketNumber) {
    const displayArea = localizeName(
      { name: item.area, nameTa: item.areaTa, nameHi: item.areaHi },
      lang,
    );
    return `${item.ticketNumber} • ${displayArea} (${STRINGS[lang].ui.registeredLabel})`;
  }
  return item.summary ?? '';
}

export const STRINGS: Record<Lang, LanguageStrings> = {
  en: {
    nativeName: 'English',
    bcp47: 'en-IN',
    greeting:
      "Vanakkam! I'm SevaBol. Check or pay bill, check certificate, or report power cut?",
    askConsumerNumber: 'Please say your 12-digit consumer number.',
    repromptConsumerNumber: (count) =>
      count > 0
        ? `I heard ${count} digits. Say all 12 digits.`
        : "Sorry, didn't catch that. Say your 12-digit number.",
    showKeypadConsumer: 'Please enter your 12-digit number on the keypad.',
    confirmNumber: (grouped) => `Your number is ${grouped}. Is that right?`,
    consumerNotFound: 'Number not found. Please say another 12-digit number.',
    consumerNotFoundHint:
      'Number not found. Please check the number on your bill, use the keypad, or say menu.',
    billStatusUnpaid: (name, amount, dueDate) =>
      `${name}'s bill is ₹${amount}, due ${dueDate}, unpaid. Shall I pay it with UPI?`,
    billStatusPaid: (name, amount) =>
      `${name}'s bill of ₹${amount} is paid. Anything else?`,
    confirmPayment: (amount, dueDate) =>
      `Your bill is ₹${amount}, due on ${dueDate}. Shall I pay it with UPI?`,
    paymentSuccess: (amount) =>
      `Paid. ₹${amount}. I've sent you an SMS receipt. Anything else?`,
    paymentCancelled: 'Payment cancelled. Anything else?',
    paymentUnclearFallback:
      "Sorry, I didn't understand. Check or pay bill, check certificate, or report power cut?",
    alreadyPaid: (amount) =>
      `Bill of ₹${amount} is already paid. Anything else?`,
    askCertId: 'Say your 8-digit application or 10-digit mobile number.',
    repromptCertId: (count) =>
      count > 0
        ? `I heard ${count} digits. Say 8 or 10 digits.`
        : "Sorry, didn't catch that. Say application or mobile number.",
    showKeypadCert: 'Please enter your application or mobile number on keypad.',
    certNotFound: 'Certificate not found. Please say another number.',
    certNotFoundHint:
      'Certificate not found. Please check your application or mobile number, use the keypad, or say menu.',
    certStatusResult: (cert) =>
      `Your ${cert.certificateType} is ${CERT_STATUS_MAP[cert.status].en}. Anything else?`,
    askComplaintArea: 'Which area or locality has the power cut?',
    repromptComplaintArea: 'Sorry, please say your area or locality name.',
    showAreaPicker: 'Please tap your area below or type your locality.',
    confirmComplaintArea: (area) => `Your area is ${area}. Is that right?`,
    complaintRegistered: (groupedDigits, eta) =>
      `Complaint TN-PC ${groupedDigits} registered. ETA ${eta}. SMS sent. Anything else?`,
    unclearIntent:
      'You can check bill, pay it, check certificate, or report power cut.',
    anythingElsePrompt:
      'What else: check bill, pay bill, certificate, or power cut?',
    goodbye: 'Thank you for using SevaBol. Vanakkam!',
    micErrors: {
      denied: {
        title: 'Microphone blocked',
        message: 'Tap the lock icon in the address bar to allow the microphone, or type below.',
        speech: 'Microphone is blocked. Tap the lock icon to allow it, or type below.',
      },
      'no-speech': {
        title: "Didn't hear you",
        message: "I didn't hear you. Please speak clearly, or type below.",
        speech: "I didn't hear you.",
      },
      'no-mic': {
        title: 'No microphone found',
        message: 'No microphone detected. Check your mic and retry, or type below.',
        speech: 'No microphone found. Please check your microphone, or type below.',
      },
      network: {
        title: 'Network error',
        message: 'Check your internet connection and retry, or type below.',
        speech: 'Network error. Please check your internet connection, or type below.',
      },
      unsupported: {
        title: 'Browser not supported',
        message: 'Voice works best in Chrome. Please open in Chrome, or type below.',
        speech: 'This browser does not support voice. Please open in Chrome, or type below.',
      },
    },
    ui: {
      subtitle: 'Voice Public Services',
      tapToSpeak: 'Tap mic & speak',
      listening: 'Listening… speak clearly',
      youSaid: 'You said',
      sevaBol: 'SevaBol',
      replay: 'Replay voice',
      voiceUnavailable: 'Voice unavailable on device — showing captions',
      changeLang: 'Language',
      billCardTitle: 'Electricity Bill (TANGEDCO)',
      consumerLabel: 'Consumer No',
      amountLabel: 'Amount',
      dueLabel: 'Due Date',
      statusLabel: 'Status',
      paidLabel: 'Paid',
      unpaidLabel: 'Unpaid',
      historyTitle: 'Recent Activity',
      keypadTitle: 'Enter Number',
      keypadSubmit: 'Submit',
      keypadClear: 'Clear',
      keypadBackspace: 'Backspace',
      demoPlaceholder: 'Type what you would say…',
      demoSend: 'Send',
      upiTitle: 'UPI Payment',
      upiProcessing: 'Completing UPI payment…',
      upiConfirmBtn: 'Confirm UPI Pay',
      receiptTitle: 'Payment Receipt',
      txnIdLabel: 'Txn ID',
      smsReceiptSent: 'SMS receipt sent',
      certCardTitle: 'Certificate Status (e-Sevai)',
      appNumberLabel: 'Application No',
      mobileLabel: 'Mobile',
      complaintCardTitle: 'Power Cut Complaint (TANGEDCO)',
      ticketLabel: 'Ticket No',
      areaLabel: 'Area',
      etaLabel: 'Est. Restoration',
      registeredLabel: 'Registered',
      smsComplaintSent: 'SMS sent',
      clearHistory: 'Clear',
      howItWorksTitle: 'How SevaBol Works (On-Device)',
      stepSpeechLabel: 'Voice / Text',
      stepEngineLabel: 'Intent & Number Engine',
      stepReplyLabel: 'Spoken Reply',
      samplesLabel: 'Try sample phrases',
      largeTextOn: 'Large text on',
      largeTextOff: 'Large text off',
      handsFreeLabel: 'Hands-free',
      handsFreeOn: 'Hands-free on',
      handsFreeOff: 'Hands-free off',
      speaking: 'Speaking…',
      pickerButton: 'Change language',
      micErrorRetry: 'Retry mic',
      chromeLabel: 'Chrome',
      resetDemo: 'Reset demo',
      areaPickerTitle: 'Select your area',
      demoSampleHint: 'Demo bills: 041234567890, 012233445566 • Cert: 20260101 / 9840123456',
      tapToStart: 'Tap to start',
    },
  },
  ta: {
    nativeName: 'தமிழ்',
    bcp47: 'ta-IN',
    greeting:
      'வணக்கம்! நான் சேவாபோல். பில் பார்க்க, கட்ட, சான்றிதழ், அல்லது மின்தடை புகார். என்ன வேண்டும்?',
    askConsumerNumber: 'உங்கள் 12 இலக்க மின் நுகர்வோர் எண்ணைச் சொல்லுங்கள்.',
    repromptConsumerNumber: (count) =>
      count > 0
        ? `${count} எண்கள் கேட்டன. 12 எண்களும் சொல்லுங்கள்.`
        : 'புரியவில்லை. 12 இலக்க எண்ணைச் சொல்லுங்கள்.',
    showKeypadConsumer: 'கீழே உள்ள எண் பலகையில் 12 இலக்க எண்ணை அழுத்துங்கள்.',
    confirmNumber: (grouped) => `உங்கள் எண் ${grouped}. இது சரியா?`,
    consumerNotFound: 'இந்த எண் கிடைக்கவில்லை. வேறு 12 இலக்க எண் சொல்லுங்கள்.',
    consumerNotFoundHint:
      'எண் கிடைக்கவில்லை. பில் எண்ணைச் சரிபார்க்கவும், எண் பலகை பயன்படுத்தவும், அல்லது மெனு சொல்லவும்.',
    billStatusUnpaid: (name, amount, dueDate) =>
      `${name} பில் ₹${amount}, கடைசி தேதி ${localizeDate(dueDate, 'ta')}, கட்டவில்லை. UPI மூலம் கட்டலாமா?`,
    billStatusPaid: (name, amount) =>
      `${name} பில் ₹${amount} ஏற்கனவே கட்டப்பட்டது. வேறு உதவி?`,
    confirmPayment: (amount, dueDate) =>
      `உங்கள் பில் ₹${amount}, கடைசி தேதி ${localizeDate(dueDate, 'ta')}. UPI மூலம் கட்டலாமா?`,
    paymentSuccess: (amount) =>
      `கட்டப்பட்டது. ₹${amount}. SMS ரசீது அனுப்பப்பட்டது. வேறு உதவி?`,
    paymentCancelled: 'பணம் கட்டுவது ரத்து செய்யப்பட்டது. வேறு உதவி?',
    paymentUnclearFallback:
      'புரியவில்லை. பில் பார்க்க, கட்ட, சான்றிதழ், அல்லது மின்தடை புகார். என்ன வேண்டும்?',
    alreadyPaid: (amount) =>
      `₹${amount} பில் ஏற்கனவே கட்டப்பட்டுவிட்டது. வேறு உதவி?`,
    askCertId: 'உங்கள் 8 இலக்க விண்ணப்ப எண் அல்லது 10 இலக்க மொபைல் எண்ணைச் சொல்லுங்கள்.',
    repromptCertId: (count) =>
      count > 0
        ? `${count} எண்கள் கேட்டன. 8 அல்லது 10 எண் சொல்லுங்கள்.`
        : 'புரியவில்லை. விண்ணப்ப அல்லது மொபைல் எண் சொல்லுங்கள்.',
    showKeypadCert: 'கீழே உள்ள எண் பலகையில் விண்ணப்ப அல்லது மொபைல் எண்ணை அழுத்துங்கள்.',
    certNotFound: 'சான்றிதழ் விவரம் கிடைக்கவில்லை. வேறு எண் சொல்லுங்கள்.',
    certNotFoundHint:
      'சான்றிதழ் கிடைக்கவில்லை. விண்ணப்ப அல்லது மொபைல் எண்ணைச் சரிபார்க்கவும், எண் பலகை பயன்படுத்தவும், அல்லது மெனு சொல்லவும்.',
    certStatusResult: (cert) => {
      const taType = CERT_TYPE_MAP[cert.certificateType]?.ta ?? cert.certificateType;
      return `உங்கள் ${taType} ${CERT_STATUS_MAP[cert.status].ta}. வேறு உதவி?`;
    },
    askComplaintArea: 'எந்த பகுதியில் மின்தடை? பகுதி பெயரைச் சொல்லுங்கள்.',
    repromptComplaintArea: 'புரியவில்லை. உங்கள் பகுதி பெயரைச் சொல்லுங்கள்.',
    showAreaPicker: 'கீழே உள்ள பகுதியைத் தட்டவும் அல்லது தட்டச்சு செய்யவும்.',
    confirmComplaintArea: (area) => `உங்கள் பகுதி ${area}. இது சரியா?`,
    complaintRegistered: (groupedDigits, eta) =>
      `புகார் TN-PC ${groupedDigits} பதிவு. ${localizeDurationWithSuffix(eta, 'ta')} சரிசெய்யப்படும். SMS அனுப்பப்பட்டது. வேறு உதவி?`,
    unclearIntent:
      'பில் பார்க்கலாம், கட்டலாம், சான்றிதழ் அறியலாம், அல்லது மின்தடை புகார் அளிக்கலாம்.',
    anythingElsePrompt:
      'வேறு என்ன வேண்டும்: பில், சான்றிதழ், அல்லது மின்தடை புகார்?',
    goodbye: 'சேவாபோல் பயன்படுத்தியதற்கு நன்றி. வணக்கம்!',
    micErrors: {
      denied: {
        title: 'மைக் அனுமதி இல்லை',
        message: 'முகவரிப் பட்டியில் உள்ள பூட்டு படத்தைத் தட்டி மைக்கை அனுமதிக்கவும், அல்லது கீழே தட்டச்சு செய்யவும்.',
        speech: 'மைக் அனுமதி இல்லை. பூட்டு படத்தைத் தட்டி மைக்கை அனுமதிக்கவும்.',
      },
      'no-speech': {
        title: 'குரல் கேட்கவில்லை',
        message: 'உங்கள் குரல் கேட்கவில்லை. தெளிவாகப் பேசுங்கள், அல்லது கீழே தட்டச்சு செய்யவும்.',
        speech: 'உங்கள் குரல் கேட்கவில்லை.',
      },
      'no-mic': {
        title: 'மைக் கிடைக்கவில்லை',
        message: 'மைக்ரோஃபோன் கிடைக்கவில்லை. சரிபார்த்து மீண்டும் முயலவும், அல்லது கீழே தட்டச்சு செய்யவும்.',
        speech: 'மைக்ரோஃபோன் கிடைக்கவில்லை. சரிபார்க்கவும்.',
      },
      network: {
        title: 'இணையத் தொடர்பு இல்லை',
        message: 'இணையத்தைச் சரிபார்த்து மீண்டும் முயலவும், அல்லது கீழே தட்டச்சு செய்யவும்.',
        speech: 'இணையத் தொடர்பைச் சரிபார்த்து மீண்டும் முயலவும்.',
      },
      unsupported: {
        title: 'உலாவி ஆதரிக்கவில்லை',
        message: 'குரல் வசதிக்கு Chrome உலாவியைத் திறக்கவும், அல்லது கீழே தட்டச்சு செய்யவும்.',
        speech: 'இந்த உலாவியில் குரல் வசதி இல்லை. Chrome உலாவியைப் பயன்படுத்தவும்.',
      },
    },
    ui: {
      subtitle: 'குரல் வழி பொதுச் சேவைகள்',
      tapToSpeak: 'மைக்கைத் தட்டிப் பேசுங்கள்',
      listening: 'கேட்கிறேன்… தெளிவாகப் பேசுங்கள்',
      youSaid: 'நீங்கள் சொன்னது',
      sevaBol: 'சேவாபோல்',
      replay: 'மீண்டும் கேட்க',
      voiceUnavailable: 'தமிழ் குரல் இல்லை — எழுத்து வடிவில் பார்க்கவும்',
      changeLang: 'மொழி',
      billCardTitle: 'மின்சார பில் (TANGEDCO)',
      consumerLabel: 'நுகர்வோர் எண்',
      amountLabel: 'தொகை',
      dueLabel: 'கடைசி தேதி',
      statusLabel: 'நிலை',
      paidLabel: 'கட்டப்பட்டது',
      unpaidLabel: 'கட்டவில்லை',
      historyTitle: 'சமீபத்திய செயல்பாடுகள்',
      keypadTitle: 'எண்ணை உள்ளிடவும்',
      keypadSubmit: 'சமர்ப்பி',
      keypadClear: 'அழி',
      keypadBackspace: 'பின் அழி',
      demoPlaceholder: 'நீங்கள் பேசுவதை இங்கே தட்டச்சு செய்யுங்கள்…',
      demoSend: 'அனுப்பு',
      upiTitle: 'UPI பணம் செலுத்தல்',
      upiProcessing: 'UPI பணம் செலுத்தப்படுகிறது…',
      upiConfirmBtn: 'UPI உறுதி செய்',
      receiptTitle: 'பணம் செலுத்திய ரசீது',
      txnIdLabel: 'பரிவர்த்தனை எண்',
      smsReceiptSent: 'SMS ரசீது அனுப்பப்பட்டது',
      certCardTitle: 'சான்றிதழ் நிலை (இ-சேவை)',
      appNumberLabel: 'விண்ணப்ப எண்',
      mobileLabel: 'மொபைல்',
      complaintCardTitle: 'மின்தடை புகார் (TANGEDCO)',
      ticketLabel: 'புகார் எண்',
      areaLabel: 'பகுதி',
      etaLabel: 'சரிசெய்யும் நேரம்',
      registeredLabel: 'பதிவு செய்யப்பட்டது',
      smsComplaintSent: 'SMS அனுப்பப்பட்டது',
      clearHistory: 'அழி',
      howItWorksTitle: 'சேவாபோல் இயங்கும் விதம்',
      stepSpeechLabel: 'குரல் / எழுத்து',
      stepEngineLabel: 'சொல் & எண் பகுப்பாய்வு',
      stepReplyLabel: 'குரல் பதில்',
      samplesLabel: 'மாதிரி வாக்கியங்கள்',
      largeTextOn: 'பெரிய எழுத்து: இயக்கம்',
      largeTextOff: 'பெரிய எழுத்து: நிறுத்தம்',
      handsFreeLabel: 'தானியங்கி',
      handsFreeOn: 'தானியங்கி: இயக்கம்',
      handsFreeOff: 'தானியங்கி: நிறுத்தம்',
      speaking: 'பேசுகிறேன்…',
      pickerButton: 'மொழி மாற்று',
      micErrorRetry: 'மைக் மீண்டும் முயல்க',
      chromeLabel: 'Chrome',
      resetDemo: 'டெமோ மீட்டமை',
      areaPickerTitle: 'பகுதியைத் தேர்ந்தெடுக்கவும்',
      demoSampleHint: 'மாதிரி பில்: 041234567890, 012233445566 • சான்றிதழ்: 20260101 / 9840123456',
      tapToStart: 'தொடங்க தட்டவும்',
    },
  },
  hi: {
    nativeName: 'हिन्दी',
    bcp47: 'hi-IN',
    greeting:
      'नमस्ते! मैं सेवाबोल हूँ। बिल देखें, भरें, प्रमाणपत्र जांचें, या बिजली शिकायत करें। क्या चाहिए?',
    askConsumerNumber: 'कृपया अपना 12 अंकों का बिजली नंबर बताएं।',
    repromptConsumerNumber: (count) =>
      count > 0
        ? `${count} अंक सुने। पूरे 12 अंक बताएं।`
        : 'समझ नहीं आया। कृपया 12 अंक बताएं।',
    showKeypadConsumer: 'कृपया नीचे कीपैड पर 12 अंकों का नंबर दबाएं।',
    confirmNumber: (grouped) => `आपका नंबर ${grouped} है। क्या यह सही है?`,
    consumerNotFound: 'यह नंबर नहीं मिला। कृपया दूसरा 12 अंकों का नंबर बताएं।',
    consumerNotFoundHint:
      'यह नंबर नहीं मिला। बिल पर नंबर जांचें, कीपैड इस्तेमाल करें, या मेनू बोलें।',
    billStatusUnpaid: (name, amount, dueDate) =>
      `${name} का बिल ₹${amount} बाकी, अंतिम तिथि ${localizeDate(dueDate, 'hi')}। UPI से भर दूँ?`,
    billStatusPaid: (name, amount) =>
      `${name} का ₹${amount} बिल जमा हो चुका है। और कुछ?`,
    confirmPayment: (amount, dueDate) =>
      `आपका बिल ₹${amount} है, अंतिम तिथि ${localizeDate(dueDate, 'hi')}। UPI से भर दूँ?`,
    paymentSuccess: (amount) =>
      `₹${amount} जमा हो गया। SMS रसीद भेज दी है। और कुछ?`,
    paymentCancelled: 'भुगतान रद्द कर दिया गया। और कुछ?',
    paymentUnclearFallback:
      'समझ नहीं आया। बिल देखें, भरें, प्रमाणपत्र जांचें, या बिजली शिकायत करें?',
    alreadyPaid: (amount) =>
      `₹${amount} का बिल पहले से जमा है। और कुछ?`,
    askCertId: 'अपना 8 अंकों का आवेदन नंबर या 10 अंकों का मोबाइल नंबर बताएं।',
    repromptCertId: (count) =>
      count > 0
        ? `${count} अंक सुने। 8 या 10 अंक बताएं।`
        : 'समझ नहीं आया। आवेदन या मोबाइल नंबर बताएं।',
    showKeypadCert: 'कृपया कीपैड पर आवेदन या मोबाइल नंबर दर्ज करें।',
    certNotFound: 'प्रमाणपत्र नहीं मिला। कृपया दूसरा नंबर बताएं।',
    certNotFoundHint:
      'प्रमाणपत्र नहीं मिला। आवेदन या मोबाइल नंबर जांचें, कीपैड इस्तेमाल करें, या मेनू बोलें।',
    certStatusResult: (cert) => {
      const hiType = CERT_TYPE_MAP[cert.certificateType]?.hi ?? cert.certificateType;
      return `आपका ${hiType} ${CERT_STATUS_MAP[cert.status].hi} है। और कुछ?`;
    },
    askComplaintArea: 'किस इलाके में बिजली गई है? नाम बताएं।',
    repromptComplaintArea: 'समझ नहीं आया। अपने इलाके का नाम बताएं।',
    showAreaPicker: 'कृपया नीचे अपना इलाका चुनें या लिखें।',
    confirmComplaintArea: (area) => `आपका इलाका ${area} है। क्या यह सही है?`,
    complaintRegistered: (groupedDigits, eta) =>
      `शिकायत TN-PC ${groupedDigits} दर्ज हुई। ${localizeDurationWithSuffix(eta, 'hi')} ठीक होगी। SMS भेजा। और कुछ?`,
    unclearIntent:
      'आप बिल देखें, भरें, प्रमाणपत्र जांचें, या बिजली कटौती शिकायत करें।',
    anythingElsePrompt:
      'और क्या चाहिए: बिल, प्रमाणपत्र, या बिजली कटौती शिकायत?',
    goodbye: 'सेवाबोल उपयोग करने के लिए धन्यवाद। नमस्ते!',
    micErrors: {
      denied: {
        title: 'माइक बंद है',
        message: 'एड्रेस बार में लॉक (ताला) आइकन दबाकर माइक चालू करें, या नीचे लिखें।',
        speech: 'माइक की अनुमति नहीं है। लॉक आइकन दबाकर माइक चालू करें।',
      },
      'no-speech': {
        title: 'आवाज़ नहीं आई',
        message: 'आपकी आवाज़ सुनाई नहीं दी। साफ़ बोलें, या नीचे लिखें।',
        speech: 'आपकी आवाज़ सुनाई नहीं दी।',
      },
      'no-mic': {
        title: 'माइक नहीं मिला',
        message: 'माइक नहीं मिला। कृपया माइक जांचें और फिर कोशिश करें, या नीचे लिखें।',
        speech: 'माइक नहीं मिला। कृपया माइक जांचें।',
      },
      network: {
        title: 'नेटवर्क की समस्या',
        message: 'अपना इंटरनेट जांचें और फिर कोशिश करें, या नीचे लिखें।',
        speech: 'इंटरनेट कनेक्शन जांचें और फिर कोशिश करें।',
      },
      unsupported: {
        title: 'ब्राउज़र समर्थित नहीं',
        message: 'आवाज़ के लिए Chrome खोलें, या नीचे लिखें।',
        speech: 'यह ब्राउज़र आवाज़ सपोर्ट नहीं करता। कृपया Chrome खोलें।',
      },
    },
    ui: {
      subtitle: 'आवाज़ से सरकारी सेवाएँ',
      tapToSpeak: 'माइक दबाकर बोलें',
      listening: 'सुन रहा हूँ… साफ़ बोलें',
      youSaid: 'आपने कहा',
      sevaBol: 'सेवाबोल',
      replay: 'फिर से सुनें',
      voiceUnavailable: 'हिन्दी आवाज़ उपलब्ध नहीं — कैप्शन देखें',
      changeLang: 'भाषा',
      billCardTitle: 'बिजली बिल (TANGEDCO)',
      consumerLabel: 'उपभोक्ता नंबर',
      amountLabel: 'राशि',
      dueLabel: 'अंतिम तिथि',
      statusLabel: 'स्थिति',
      paidLabel: 'जमा हो चुका',
      unpaidLabel: 'बाकी है',
      historyTitle: 'हाल की गतिविधि',
      keypadTitle: 'नंबर दर्ज करें',
      keypadSubmit: 'भेजें',
      keypadClear: 'मिटाएं',
      keypadBackspace: 'पीछे मिटाएं',
      demoPlaceholder: 'जो बोलना है यहाँ लिखें…',
      demoSend: 'भेजें',
      upiTitle: 'UPI भुगतान',
      upiProcessing: 'UPI भुगतान पूरा हो रहा है…',
      upiConfirmBtn: 'UPI भुगतान पक्का करें',
      receiptTitle: 'भुगतान रसीद',
      txnIdLabel: 'लेनदेन आईडी',
      smsReceiptSent: 'SMS रसीद भेजी गई',
      certCardTitle: 'प्रमाणपत्र स्थिति (ई-सेवा)',
      appNumberLabel: 'आवेदन संख्या',
      mobileLabel: 'मोबाइल',
      complaintCardTitle: 'बिजली कटौती शिकायत (TANGEDCO)',
      ticketLabel: 'शिकायत नं',
      areaLabel: 'इलाका',
      etaLabel: 'अनुमानित समय',
      registeredLabel: 'दर्ज',
      smsComplaintSent: 'SMS भेजा गया',
      clearHistory: 'साफ़ करें',
      howItWorksTitle: 'सेवाबोल कैसे काम करता है',
      stepSpeechLabel: 'आवाज़ / टेक्स्ट',
      stepEngineLabel: 'इरादा और अंक इंजन',
      stepReplyLabel: 'आवाज़ में जवाब',
      samplesLabel: 'नमूना वाक्य आज़माएँ',
      largeTextOn: 'बड़ा टेक्स्ट चालू',
      largeTextOff: 'बड़ा टेक्स्ट बंद',
      handsFreeLabel: 'हैंड्स-फ़्री',
      handsFreeOn: 'हैंड्स-फ़्री चालू',
      handsFreeOff: 'हैंड्स-फ़्री बंद',
      speaking: 'बोल रहा हूँ…',
      pickerButton: 'भाषा बदलें',
      micErrorRetry: 'माइक फिर से आज़माएँ',
      chromeLabel: 'Chrome',
      resetDemo: 'डेमो रीसेट',
      areaPickerTitle: 'अपना इलाका चुनें',
      demoSampleHint: 'डेमो बिल: 041234567890, 012233445566 • प्रमाणपत्र: 20260101 / 9840123456',
      tapToStart: 'शुरू करने के लिए छुएं',
    },
  },
};
