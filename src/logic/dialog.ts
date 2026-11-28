import { findCertificate, findConsumer } from '../data/mock';
import type { CertificateStatus, Consumer, Language } from '../types';
import { detectIntent, detectLanguage, isClearNo, isClearYes } from './intent';
import { extractDigits, groupDigits } from './numbers';
import {
  alreadyPaid,
  askBillNumber,
  askCertNumber,
  billStatus,
  cancelled,
  certSentence,
  certTitle,
  CERT_STATUS_SHORT,
  greeting,
  heardPartialBill,
  historyBill,
  historyCert,
  historyPayment,
  keypadPrompt,
  notFoundBill,
  notFoundCert,
  numberConfirm,
  openingUpi,
  optionsPrompt,
  paidLine,
  payAsk,
  payClarify,
  retryBill,
  retryCert,
  withMore,
} from './replies';

export type Step =
  | 'pick'
  | 'intent'
  | 'bill_number'
  | 'bill_confirm'
  | 'pay_confirm'
  | 'upi'
  | 'cert_number'
  | 'cert_confirm'
  | 'more';

export interface HistoryEntry {
  id: number;
  kind: 'bill' | 'payment' | 'certificate';
  text: string;
}

export interface Receipt {
  consumerNumber: string;
  name: string;
  amount: number;
  reference: string;
  at: string;
}

export interface PendingPay {
  number: string;
  name: string;
  amount: number;
}

export interface CertView {
  title: string;
  status: string;
  tone: CertificateStatus;
  id: string;
  holder: string;
}

export interface DialogState {
  language: Language;
  step: Step;
  billGoal: 'status' | 'pay' | null;
  candidate: string | null;
  consumerNumber: string | null;
  misses: number;
  silenceCount: number;
  showKeypad: boolean;
  showUpi: boolean;
  showReceipt: boolean;
  showCert: boolean;
  receipt: Receipt | null;
  certView: CertView | null;
  history: HistoryEntry[];
  caption: string;
  speech: string;
  userSaid: string;
  turn: number;
  paidNumbers: string[];
  seq: number;
  pendingPay: PendingPay | null;
}

export type DialogEvent =
  | { type: 'language'; language: Language }
  | { type: 'open_picker' }
  | { type: 'utterance'; text: string; asrConfidence?: number }
  | { type: 'silence' }
  | { type: 'keypad'; digits: string }
  | { type: 'upi_finished' };

const AWAITING: ReadonlySet<Step> = new Set([
  'intent',
  'bill_number',
  'bill_confirm',
  'pay_confirm',
  'cert_number',
  'cert_confirm',
  'more',
]);

export function initialState(): DialogState {
  return {
    language: 'en',
    step: 'pick',
    billGoal: null,
    candidate: null,
    consumerNumber: null,
    misses: 0,
    silenceCount: 0,
    showKeypad: false,
    showUpi: false,
    showReceipt: false,
    showCert: false,
    receipt: null,
    certView: null,
    history: [],
    caption: '',
    speech: '',
    userSaid: '',
    turn: 0,
    paidNumbers: [],
    seq: 1,
    pendingPay: null,
  };
}

export function isAwaitingSpeech(state: DialogState): boolean {
  return AWAITING.has(state.step);
}

export function transition(state: DialogState, event: DialogEvent, now?: string): DialogState {
  const at = now ?? new Date().toISOString();

  if (event.type === 'open_picker') {
    return { ...state, step: 'pick', turn: state.turn + 1 };
  }

  if (event.type === 'language') {
    const line = greeting(event.language);
    return speak(state, {
      language: event.language,
      step: 'intent',
      billGoal: null,
      candidate: null,
      misses: 0,
      caption: line,
      speech: line,
      userSaid: '',
    });
  }

  if (event.type === 'silence') {
    if (!isAwaitingSpeech(state)) return state;
    if (state.silenceCount >= 1) {
      if (state.step === 'pay_confirm') return cancelPay(state);
      return state;
    }
    return { ...state, silenceCount: 1, turn: state.turn + 1 };
  }

  if (event.type === 'upi_finished') {
    if (state.step !== 'upi' || !state.pendingPay) return state;
    return finishPay(state, at);
  }

  if (event.type === 'keypad') {
    return applyKeypad(state, event.digits);
  }

  return applyUtterance(state, event.text, event.asrConfidence);
}

function speak(state: DialogState, patch: Partial<DialogState>): DialogState {
  return {
    ...state,
    showReceipt: false,
    showCert: false,
    showUpi: false,
    showKeypad: false,
    pendingPay: null,
    ...patch,
    turn: state.turn + 1,
    silenceCount: patch.silenceCount ?? 0,
  };
}

function repeat(state: DialogState): DialogState {
  return { ...state, turn: state.turn + 1, silenceCount: 0 };
}

function isLow(asr: number | undefined, parserConfidence: number): boolean {
  const asrLow = asr !== undefined && asr > 0 && asr < 0.4;
  if (parserConfidence === 0) return true;
  return asrLow && parserConfidence < 0.9;
}

function miss(state: DialogState, caption: string, speechText: string, keypad: 'bill' | 'cert'): DialogState {
  const misses = state.misses + 1;
  if (misses > 2) {
    const prompt = keypadPrompt(state.language);
    const step: Step = keypad === 'cert' ? 'cert_number' : 'bill_number';
    return speak(state, {
      misses,
      showKeypad: true,
      caption: prompt,
      speech: prompt,
      step,
      candidate: null,
    });
  }
  return speak(state, { misses, caption, speech: speechText });
}

function remember(state: DialogState, kind: HistoryEntry['kind'], text: string): Pick<DialogState, 'history' | 'seq'> {
  const last = state.history[state.history.length - 1];
  if (last && last.kind === kind && last.text === text) {
    return { history: state.history, seq: state.seq };
  }
  return {
    history: [...state.history, { id: state.seq, kind, text }],
    seq: state.seq + 1,
  };
}

function isPaid(record: Consumer, state: DialogState): boolean {
  return record.paid || state.paidNumbers.includes(record.number);
}

function applyUtterance(state: DialogState, text: string, asr: number | undefined): DialogState {
  const trimmed = text.trim();
  if (!trimmed || state.step === 'pick' || state.step === 'upi') return state;
  const heard = detectLanguage(trimmed);
  const nextState: DialogState = { ...state, language: heard ?? state.language, userSaid: trimmed };

  switch (nextState.step) {
    case 'intent':
    case 'more':
      return handleTask(nextState, trimmed);
    case 'bill_number':
      return handleBillNumber(nextState, trimmed, asr);
    case 'bill_confirm':
      return handleBillConfirm(nextState, trimmed, asr);
    case 'pay_confirm':
      return handlePayConfirm(nextState, trimmed);
    case 'cert_number':
      return handleCertNumber(nextState, trimmed, asr);
    case 'cert_confirm':
      return handleCertConfirm(nextState, trimmed, asr);
    default:
      return state;
  }
}

function handleTask(state: DialogState, text: string): DialogState {
  const { intent } = detectIntent(text);
  const parsed = extractDigits(text);
  if (intent === 'repeat') return repeat(state);

  if (intent === 'bill_pay' || intent === 'bill_status') {
    const goal = intent === 'bill_pay' ? 'pay' : 'status';
    if (parsed.digits.length === 12 && !isLow(undefined, parsed.confidence)) {
      return readBack({ ...state, billGoal: goal }, parsed.digits, 'bill');
    }
    if (parsed.digits.length === 0 && state.consumerNumber) {
      const record = findConsumer(state.consumerNumber);
      if (record) return speakBill(state, record, goal);
    }
    return askBill({ ...state, billGoal: goal });
  }

  if (intent === 'certificate') {
    if ((parsed.digits.length === 9 || parsed.digits.length === 10) && !isLow(undefined, parsed.confidence)) {
      return readBack(state, parsed.digits, 'cert');
    }
    return askCert(state);
  }

  const line = optionsPrompt(state.language);
  return speak(state, {
    step: state.step === 'more' ? 'more' : 'intent',
    caption: line,
    speech: line,
    misses: 0,
  });
}

function askBill(state: DialogState): DialogState {
  const line = askBillNumber(state.language);
  return speak(state, {
    step: 'bill_number',
    candidate: null,
    misses: 0,
    caption: line,
    speech: line,
    billGoal: state.billGoal ?? 'status',
  });
}

function askCert(state: DialogState): DialogState {
  const line = askCertNumber(state.language);
  return speak(state, {
    step: 'cert_number',
    candidate: null,
    misses: 0,
    billGoal: null,
    caption: line,
    speech: line,
  });
}

function readBack(state: DialogState, digits: string, kind: 'bill' | 'cert'): DialogState {
  const spoken = numberConfirm(state.language, digits);
  return speak(state, {
    step: kind === 'bill' ? 'bill_confirm' : 'cert_confirm',
    candidate: digits,
    misses: 0,
    caption: spoken.caption,
    speech: spoken.speech,
    billGoal: kind === 'bill' ? (state.billGoal ?? 'status') : null,
  });
}

function handleBillNumber(state: DialogState, text: string, asr: number | undefined): DialogState {
  const parsed = extractDigits(text);
  const low = isLow(asr, parsed.confidence);
  if (parsed.digits.length === 12 && !low) return readBack(state, parsed.digits, 'bill');

  const { intent } = detectIntent(text);
  if (intent === 'repeat') return repeat(state);
  if (intent === 'certificate') {
    if ((parsed.digits.length === 9 || parsed.digits.length === 10) && !low) {
      return readBack(state, parsed.digits, 'cert');
    }
    if (parsed.digits.length === 0) return askCert(state);
  }
  if ((intent === 'bill_pay' || intent === 'bill_status') && parsed.digits.length === 0) {
    return askBill({ ...state, billGoal: intent === 'bill_pay' ? 'pay' : 'status', misses: 0 });
  }

  const caption =
    parsed.digits.length > 0 && parsed.digits.length !== 12
      ? heardPartialBill(state.language, parsed.digits.length)
      : retryBill(state.language);
  return miss(state, caption, caption, 'bill');
}

function handleBillConfirm(state: DialogState, text: string, asr: number | undefined): DialogState {
  const parsed = extractDigits(text);
  const low = isLow(asr, parsed.confidence);
  if (parsed.digits.length === 12 && !low) {
    if (parsed.digits !== state.candidate) return readBack(state, parsed.digits, 'bill');
    return acceptBill(state);
  }
  if (isClearNo(text)) return askBill(state);
  if (isClearYes(text)) return acceptBill(state);
  if (detectIntent(text).intent === 'repeat') return repeat(state);
  const again = state.candidate ? numberConfirm(state.language, state.candidate) : null;
  const caption = again?.caption ?? askBillNumber(state.language);
  const speechText = again?.speech ?? caption;
  return miss(state, caption, speechText, 'bill');
}

function acceptBill(state: DialogState): DialogState {
  const number = state.candidate;
  if (!number) return askBill(state);
  const record = findConsumer(number);
  if (!record) {
    const line = notFoundBill(state.language);
    return miss({ ...state, candidate: null, step: 'bill_number' }, line, line, 'bill');
  }
  return speakBill(state, record, state.billGoal ?? 'status');
}

function speakBill(state: DialogState, record: Consumer, goal: 'status' | 'pay'): DialogState {
  const paid = isPaid(record, state);
  const noted = remember(state, 'bill', historyBill(state.language, record.amount, paid));
  if (goal === 'pay' && !paid) {
    const line = payAsk(state.language, record.amount, record.due);
    return speak(state, {
      ...noted,
      step: 'pay_confirm',
      billGoal: 'pay',
      consumerNumber: record.number,
      candidate: null,
      misses: 0,
      caption: line,
      speech: line,
    });
  }
  const line = withMore(billStatus(state.language, record.amount, record.due, paid), state.language);
  return speak(state, {
    ...noted,
    step: 'more',
    billGoal: null,
    consumerNumber: record.number,
    candidate: null,
    misses: 0,
    caption: line,
    speech: line,
  });
}

function handlePayConfirm(state: DialogState, text: string): DialogState {
  if (isClearYes(text)) return startUpi(state);
  if (isClearNo(text)) return cancelPay(state);
  const { intent } = detectIntent(text);
  if (intent === 'repeat') return repeat(state);
  if (intent === 'certificate') return askCert(state);
  if (intent === 'bill_status') return askBill({ ...state, billGoal: 'status' });
  if (state.misses >= 1) return cancelPay(state);
  const line = payClarify(state.language);
  return speak(state, {
    step: 'pay_confirm',
    billGoal: 'pay',
    misses: state.misses + 1,
    caption: line,
    speech: line,
    consumerNumber: state.consumerNumber,
  });
}

function startUpi(state: DialogState): DialogState {
  const number = state.consumerNumber;
  const record = number ? findConsumer(number) : undefined;
  if (!record) return cancelPay(state);
  if (isPaid(record, state)) {
    const line = withMore(alreadyPaid(state.language), state.language);
    return speak(state, {
      step: 'more',
      billGoal: null,
      caption: line,
      speech: line,
      consumerNumber: record.number,
      misses: 0,
    });
  }
  const line = openingUpi(state.language);
  return speak(state, {
    step: 'upi',
    showUpi: true,
    pendingPay: { number: record.number, name: record.name, amount: record.amount },
    caption: line,
    speech: line,
    misses: 0,
    consumerNumber: record.number,
    billGoal: 'pay',
  });
}

function cancelPay(state: DialogState): DialogState {
  const line = withMore(cancelled(state.language), state.language);
  return speak(state, {
    step: 'more',
    billGoal: null,
    misses: 0,
    caption: line,
    speech: line,
    pendingPay: null,
  });
}

function finishPay(state: DialogState, now: string): DialogState {
  const pending = state.pendingPay;
  if (!pending) return state;
  const receipt: Receipt = {
    consumerNumber: pending.number,
    name: pending.name,
    amount: pending.amount,
    reference: `SVB${pending.number.slice(-6)}${pending.amount}`,
    at: now,
  };
  const line = withMore(paidLine(state.language, pending.amount), state.language);
  const noted = remember(state, 'payment', historyPayment(state.language, pending.amount));
  return speak(state, {
    ...noted,
    step: 'more',
    showReceipt: true,
    receipt,
    pendingPay: null,
    showUpi: false,
    billGoal: null,
    misses: 0,
    paidNumbers: state.paidNumbers.includes(pending.number)
      ? state.paidNumbers
      : [...state.paidNumbers, pending.number],
    consumerNumber: pending.number,
    caption: line,
    speech: line,
  });
}

function handleCertNumber(state: DialogState, text: string, asr: number | undefined): DialogState {
  const parsed = extractDigits(text);
  const low = isLow(asr, parsed.confidence);
  const certLength = parsed.digits.length === 9 || parsed.digits.length === 10;
  if (certLength && !low) return readBack(state, parsed.digits, 'cert');

  const { intent } = detectIntent(text);
  if (intent === 'repeat') return repeat(state);
  if (intent === 'bill_pay' || intent === 'bill_status') {
    if (parsed.digits.length === 12 && !low) {
      return readBack({ ...state, billGoal: intent === 'bill_pay' ? 'pay' : 'status' }, parsed.digits, 'bill');
    }
    if (parsed.digits.length === 0) return askBill({ ...state, billGoal: intent === 'bill_pay' ? 'pay' : 'status' });
  }
  if (intent === 'certificate' && parsed.digits.length === 0) return askCert(state);

  const caption = retryCert(state.language);
  return miss(state, caption, caption, 'cert');
}

function handleCertConfirm(state: DialogState, text: string, asr: number | undefined): DialogState {
  const parsed = extractDigits(text);
  const low = isLow(asr, parsed.confidence);
  const certLength = parsed.digits.length === 9 || parsed.digits.length === 10;
  if (certLength && !low) {
    if (parsed.digits !== state.candidate) return readBack(state, parsed.digits, 'cert');
    return acceptCert(state);
  }
  if (isClearNo(text)) return askCert(state);
  if (isClearYes(text)) return acceptCert(state);
  if (detectIntent(text).intent === 'repeat') return repeat(state);
  const again = state.candidate ? numberConfirm(state.language, state.candidate) : null;
  const caption = again?.caption ?? askCertNumber(state.language);
  const speechText = again?.speech ?? caption;
  return miss(state, caption, speechText, 'cert');
}

function acceptCert(state: DialogState): DialogState {
  const id = state.candidate;
  if (!id) return askCert(state);
  const record = findCertificate(id);
  if (!record) {
    const line = notFoundCert(state.language);
    return miss({ ...state, candidate: null, step: 'cert_number' }, line, line, 'cert');
  }
  const line = withMore(certSentence(state.language, record.type, record.status), state.language);
  const noted = remember(state, 'certificate', historyCert(state.language, record.type, record.status));
  const view: CertView = {
    title: certTitle(state.language, record.type),
    status: CERT_STATUS_SHORT[state.language][record.status],
    tone: record.status,
    id: groupDigits(record.applicationNumber),
    holder: record.holder,
  };
  return speak(state, {
    ...noted,
    step: 'more',
    showCert: true,
    certView: view,
    candidate: null,
    misses: 0,
    caption: line,
    speech: line,
  });
}

function applyKeypad(state: DialogState, raw: string): DialogState {
  const digits = raw.replace(/\D/g, '');
  const kind: 'bill' | 'cert' =
    state.step === 'cert_number' || state.step === 'cert_confirm' ? 'cert' : 'bill';
  const ok = kind === 'bill' ? digits.length === 12 : digits.length === 9 || digits.length === 10;
  if (!ok) {
    const line = kind === 'bill' ? retryBill(state.language) : retryCert(state.language);
    return speak(state, {
      step: kind === 'bill' ? 'bill_number' : 'cert_number',
      showKeypad: true,
      caption: line,
      speech: line,
      userSaid: groupDigits(digits),
    });
  }
  return readBack({ ...state, userSaid: groupDigits(digits) }, digits, kind);
}
