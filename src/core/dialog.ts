import consumersData from '../data/consumers.json';
import certificatesData from '../data/certificates.json';
import {
  createComplaintRecord,
  localizeArea,
  matchKnownArea,
  resolveAreaInput,
} from './complaint';
import {
  detectExplicitLanguageRequest,
  detectIntent,
  isClosingPhrase,
  isMenuCommand,
} from './intent';
import {
  applyPartialCorrection,
  extractDigits,
  formatDigitsInGroupsOfThree,
} from './numbers';
import { localizeName, STRINGS } from './strings';
import type {
  CertificateRecord,
  ConsumerRecord,
  DialogResult,
  DialogState,
  DialogUI,
  Intent,
  Lang,
} from './types';

const CONSUMERS: ConsumerRecord[] = consumersData as ConsumerRecord[];
const CERTIFICATES: CertificateRecord[] = certificatesData as CertificateRecord[];

const EMPTY_UI: DialogUI = { showKeypad: false };

function findConsumer(consumerNumber: string | null): ConsumerRecord | undefined {
  if (!consumerNumber) return undefined;
  return CONSUMERS.find((c) => c.consumerNumber === consumerNumber);
}

function findCertificate(idOrMobile: string | null): CertificateRecord | undefined {
  if (!idOrMobile) return undefined;
  return CERTIFICATES.find(
    (c) => c.applicationNumber === idOrMobile || c.mobile === idOrMobile,
  );
}

function withReply(
  nextState: DialogState,
  reply: string,
  ui: DialogUI = EMPTY_UI,
  expectsAnswer = true,
): DialogResult {
  return {
    state: {
      ...nextState,
      lastPrompt: reply,
      silenceCount: 0,
    },
    reply,
    ui,
    expectsAnswer,
  };
}

function tryPartialCorrection(
  baseState: DialogState,
  targetStep: 'confirm_consumer_number' | 'confirm_cert_id',
  previousDigits: string | null | undefined,
  utterance: string,
  expectedLengths: readonly number[],
  lang: Lang,
): DialogResult | null {
  if (!previousDigits) return null;
  const corrected = applyPartialCorrection(previousDigits, utterance);
  if (!corrected || !expectedLengths.includes(corrected.length)) return null;
  return withReply(
    {
      ...baseState,
      step: targetStep,
      pendingDigits: corrected,
      previousDigits: corrected,
      attempts: 0,
    },
    STRINGS[lang].confirmNumber(formatDigitsInGroupsOfThree(corrected)),
  );
}

const CLEARED_FLOW_FIELDS = {
  pendingFlow: null,
  pendingDigits: null,
  previousDigits: null,
  pendingArea: null,
  attempts: 0,
  notFoundCount: 0,
} as const;

export function createInitialState(lang: Lang = 'en'): DialogState {
  return {
    step: 'greeting',
    lang,
    ...CLEARED_FLOW_FIELDS,
    lastConsumerNumber: null,
    silenceCount: 0,
    lastPrompt: STRINGS[lang].greeting,
    paidConsumerNumbers: [],
    history: [],
  };
}

type FlowIntent = 'bill_status' | 'bill_pay' | 'certificate_status' | 'complaint';

function isFlowIntent(intent: Intent): intent is FlowIntent {
  return (
    intent === 'bill_status' ||
    intent === 'bill_pay' ||
    intent === 'certificate_status' ||
    intent === 'complaint'
  );
}

const AREA_HINT_RE =
  /\b(?:nagar|colony|road|street|puram|palayam|pakkam|pet|layout|sector|phase|ward|town|village|cross|avenue|salai|theru|area is|locality is|my area)\b|நகர்|காலனி|ரோடு|சாலை|தெரு|பகுதி|नगर|कॉलोनी|रोड|सड़क|गली|इलाका/iu;

function isLikelyAreaPhrase(utterance: string): boolean {
  return matchKnownArea(utterance) !== null || AREA_HINT_RE.test(utterance);
}

function resetToMenu(baseState: DialogState, effectiveLang: Lang): DialogResult {
  return withReply(
    {
      ...baseState,
      step: 'greeting',
      ...CLEARED_FLOW_FIELDS,
    },
    STRINGS[effectiveLang].greeting,
  );
}

function startFlowFromIntent(
  baseState: DialogState,
  intent: Intent,
  trimmed: string,
  digits: string,
  effectiveLang: Lang,
  options: { allowImplicit12Digits: boolean; allowLastConsumerShortcut: boolean },
): DialogResult | null {
  const s = STRINGS[effectiveLang];

  if (
    intent === 'bill_status' ||
    (options.allowImplicit12Digits && intent === 'unknown' && digits.length === 12)
  ) {
    if (digits.length === 12) {
      const grouped = formatDigitsInGroupsOfThree(digits);
      return withReply(
        {
          ...baseState,
          ...CLEARED_FLOW_FIELDS,
          step: 'confirm_consumer_number',
          pendingFlow: 'bill_status',
          pendingDigits: digits,
          previousDigits: digits,
        },
        s.confirmNumber(grouped),
      );
    }
    return withReply(
      {
        ...baseState,
        ...CLEARED_FLOW_FIELDS,
        step: 'ask_consumer_number',
        pendingFlow: 'bill_status',
      },
      s.askConsumerNumber,
    );
  }

  if (intent === 'bill_pay') {
    if (digits.length === 12) {
      const grouped = formatDigitsInGroupsOfThree(digits);
      return withReply(
        {
          ...baseState,
          ...CLEARED_FLOW_FIELDS,
          step: 'confirm_consumer_number',
          pendingFlow: 'bill_pay',
          pendingDigits: digits,
          previousDigits: digits,
        },
        s.confirmNumber(grouped),
      );
    }

    if (
      digits.length === 0 &&
      options.allowLastConsumerShortcut &&
      baseState.lastConsumerNumber
    ) {
      const consumer = findConsumer(baseState.lastConsumerNumber);
      if (consumer) {
        const isPaid =
          consumer.paid ||
          baseState.paidConsumerNumbers.includes(consumer.consumerNumber);
        const effectiveConsumer = { ...consumer, paid: isPaid };
        if (isPaid) {
          return withReply(
            {
              ...baseState,
              step: 'anything_else',
              ...CLEARED_FLOW_FIELDS,
            },
            s.alreadyPaid(consumer.amount),
            { showKeypad: false, billCard: effectiveConsumer },
          );
        }
        return withReply(
          {
            ...baseState,
            ...CLEARED_FLOW_FIELDS,
            step: 'confirm_payment',
            pendingFlow: 'bill_pay',
            pendingDigits: consumer.consumerNumber,
          },
          s.confirmPayment(consumer.amount, consumer.dueDate),
          { showKeypad: false, billCard: effectiveConsumer },
        );
      }
    }

    return withReply(
      {
        ...baseState,
        ...CLEARED_FLOW_FIELDS,
        step: 'ask_consumer_number',
        pendingFlow: 'bill_pay',
      },
      s.askConsumerNumber,
    );
  }

  if (intent === 'complaint') {
    const matchedArea = matchKnownArea(trimmed);
    if (matchedArea) {
      return withReply(
        {
          ...baseState,
          ...CLEARED_FLOW_FIELDS,
          step: 'confirm_complaint_area',
          pendingFlow: 'complaint',
          pendingArea: matchedArea.area,
        },
        s.confirmComplaintArea(localizeArea(matchedArea, effectiveLang)),
      );
    }
    return withReply(
      {
        ...baseState,
        ...CLEARED_FLOW_FIELDS,
        step: 'ask_complaint_area',
        pendingFlow: 'complaint',
      },
      s.askComplaintArea,
    );
  }

  if (intent === 'certificate_status') {
    if (digits.length === 8 || digits.length === 10) {
      const grouped = formatDigitsInGroupsOfThree(digits);
      return withReply(
        {
          ...baseState,
          ...CLEARED_FLOW_FIELDS,
          step: 'confirm_cert_id',
          pendingFlow: 'certificate_status',
          pendingDigits: digits,
          previousDigits: digits,
        },
        s.confirmNumber(grouped),
      );
    }
    return withReply(
      {
        ...baseState,
        ...CLEARED_FLOW_FIELDS,
        step: 'ask_cert_id',
        pendingFlow: 'certificate_status',
      },
      s.askCertId,
    );
  }

  return null;
}

function trySwitchFlow(
  baseState: DialogState,
  trimmed: string,
  effectiveLang: Lang,
  expectedDigitLengths: readonly number[],
): DialogResult | null {
  const digits = extractDigits(trimmed, effectiveLang);
  if (expectedDigitLengths.includes(digits.length)) {
    return null;
  }

  const intent = detectIntent(trimmed);
  if (!isFlowIntent(intent) || intent === baseState.pendingFlow) {
    return null;
  }

  return startFlowFromIntent(baseState, intent, trimmed, digits, effectiveLang, {
    allowImplicit12Digits: false,
    allowLastConsumerShortcut: false,
  });
}

function resolveTurnLang(
  state: DialogState,
  trimmed: string,
  lang: Lang,
): { effectiveLang: Lang; pureLangSwitch: boolean } {
  const explicit = detectExplicitLanguageRequest(trimmed);
  if (explicit) {
    return { effectiveLang: explicit.lang, pureLangSwitch: explicit.pure };
  }

  if (state.step === 'greeting' || state.step === 'anything_else') {
    const hasTamilScript = /[\u0B80-\u0BFF]/.test(trimmed);
    const hasDevanagariScript = /[\u0900-\u097F]/.test(trimmed);
    if (hasTamilScript || hasDevanagariScript) {
      const intent = detectIntent(trimmed);
      const isFlowUtterance =
        intent === 'bill_status' ||
        intent === 'bill_pay' ||
        intent === 'certificate_status' ||
        intent === 'complaint';
      if (isFlowUtterance && !isClosingPhrase(trimmed)) {
        return {
          effectiveLang: hasTamilScript ? 'ta' : 'hi',
          pureLangSwitch: false,
        };
      }
    }
  }

  return { effectiveLang: lang, pureLangSwitch: false };
}

export function stepDialog(
  state: DialogState,
  utterance: string,
  lang: Lang,
): DialogResult {
  const trimmed = utterance.trim();
  const { effectiveLang, pureLangSwitch } = resolveTurnLang(state, trimmed, lang);
  const s = STRINGS[effectiveLang];

  const baseState: DialogState = {
    ...state,
    lang: effectiveLang,
  };

  if (pureLangSwitch) {
    return repromptForStep(baseState, effectiveLang);
  }

  if (
    baseState.step !== 'greeting' &&
    isMenuCommand(trimmed, { allowPodhum: baseState.step !== 'anything_else' })
  ) {
    return resetToMenu(baseState, effectiveLang);
  }

  if (baseState.step === 'greeting' || baseState.step === 'anything_else') {
    const intent = detectIntent(trimmed);
    const digits = extractDigits(trimmed, effectiveLang);

    const flowResult = startFlowFromIntent(baseState, intent, trimmed, digits, effectiveLang, {
      allowImplicit12Digits: true,
      allowLastConsumerShortcut: baseState.step === 'anything_else',
    });
    if (flowResult) return flowResult;

    if (
      isClosingPhrase(trimmed) ||
      (baseState.step === 'anything_else' && intent === 'no')
    ) {
      return withReply(
        {
          ...baseState,
          step: 'greeting',
          ...CLEARED_FLOW_FIELDS,
        },
        s.goodbye,
        EMPTY_UI,
        false,
      );
    }

    if (baseState.step === 'anything_else' && intent === 'yes') {
      return withReply(baseState, s.anythingElsePrompt);
    }

    return withReply(baseState, s.unclearIntent);
  }

  if (baseState.step === 'ask_consumer_number') {
    const digits = extractDigits(trimmed, effectiveLang);
    if (digits.length === 12) {
      const grouped = formatDigitsInGroupsOfThree(digits);
      return withReply(
        {
          ...baseState,
          step: 'confirm_consumer_number',
          pendingDigits: digits,
          previousDigits: digits,
          attempts: 0,
        },
        s.confirmNumber(grouped),
      );
    }

    const partial = tryPartialCorrection(
      baseState,
      'confirm_consumer_number',
      baseState.previousDigits,
      trimmed,
      [12],
      effectiveLang,
    );
    if (partial) return partial;

    const switched = trySwitchFlow(baseState, trimmed, effectiveLang, [12]);
    if (switched) return switched;

    if (digits.length === 0 && detectIntent(trimmed, { expectingYesNo: true }) === 'no') {
      return withReply(
        {
          ...baseState,
          step: 'anything_else',
          ...CLEARED_FLOW_FIELDS,
        },
        baseState.pendingFlow === 'bill_pay' ? s.paymentCancelled : s.anythingElsePrompt,
      );
    }

    const nextAttempts = baseState.attempts + 1;
    if (nextAttempts >= 3) {
      return withReply(
        {
          ...baseState,
          attempts: nextAttempts,
        },
        s.showKeypadConsumer,
        { showKeypad: true, keypadLength: 12 },
      );
    }

    return withReply(
      {
        ...baseState,
        attempts: nextAttempts,
      },
      s.repromptConsumerNumber(digits.length),
    );
  }

  if (baseState.step === 'confirm_consumer_number') {
    const digits = extractDigits(trimmed, effectiveLang);
    if (digits.length === 12 && digits !== baseState.pendingDigits) {
      const grouped = formatDigitsInGroupsOfThree(digits);
      return withReply(
        {
          ...baseState,
          pendingDigits: digits,
          previousDigits: digits,
          attempts: 0,
        },
        s.confirmNumber(grouped),
      );
    }

    const partial = tryPartialCorrection(
      baseState,
      'confirm_consumer_number',
      baseState.pendingDigits,
      trimmed,
      [12],
      effectiveLang,
    );
    if (partial) return partial;

    const switched = trySwitchFlow(baseState, trimmed, effectiveLang, [12]);
    if (switched) return switched;

    const intent = detectIntent(trimmed, { expectingYesNo: true });
    if (intent === 'yes') {
      const consumer = findConsumer(baseState.pendingDigits);
      if (!consumer) {
        const nextNotFound = (baseState.notFoundCount ?? 0) + 1;
        if (nextNotFound >= 4) {
          return resetToMenu(baseState, effectiveLang);
        }
        if (nextNotFound >= 3) {
          return withReply(
            {
              ...baseState,
              step: 'ask_consumer_number',
              pendingDigits: null,
              previousDigits: null,
              attempts: nextNotFound,
              notFoundCount: nextNotFound,
            },
            s.consumerNotFoundHint,
            { showKeypad: true, keypadLength: 12, showNotFoundHint: true },
          );
        }
        return withReply(
          {
            ...baseState,
            step: 'ask_consumer_number',
            pendingDigits: null,
            previousDigits: null,
            attempts: nextNotFound,
            notFoundCount: nextNotFound,
          },
          s.consumerNotFound,
          { showKeypad: false },
        );
      }

      const isPaid =
        consumer.paid ||
        baseState.paidConsumerNumbers.includes(consumer.consumerNumber);
      const effectiveConsumer = { ...consumer, paid: isPaid };

      if (baseState.pendingFlow === 'bill_pay') {
        if (isPaid) {
          return withReply(
            {
              ...baseState,
              step: 'anything_else',
              lastConsumerNumber: consumer.consumerNumber,
              ...CLEARED_FLOW_FIELDS,
            },
            s.alreadyPaid(consumer.amount),
            { showKeypad: false, billCard: effectiveConsumer },
          );
        }

        return withReply(
          {
            ...baseState,
            step: 'confirm_payment',
            lastConsumerNumber: consumer.consumerNumber,
            previousDigits: null,
            pendingArea: null,
            attempts: 0,
            notFoundCount: 0,
          },
          s.confirmPayment(consumer.amount, consumer.dueDate),
          { showKeypad: false, billCard: effectiveConsumer },
        );
      }

      const displayName = localizeName(consumer, effectiveLang);
      const reply = isPaid
        ? s.billStatusPaid(displayName, consumer.amount)
        : s.billStatusUnpaid(displayName, consumer.amount, consumer.dueDate);

      const historyItem = {
        id: `bill-${consumer.consumerNumber}-${baseState.history.length + 1}`,
        type: 'bill_status' as const,
        name: consumer.name,
        nameTa: consumer.nameTa,
        nameHi: consumer.nameHi,
        amount: consumer.amount,
        paid: isPaid,
        timestamp: `#${baseState.history.length + 1}`,
      };

      if (isPaid) {
        return withReply(
          {
            ...baseState,
            step: 'anything_else',
            lastConsumerNumber: consumer.consumerNumber,
            ...CLEARED_FLOW_FIELDS,
            history: [historyItem, ...baseState.history],
          },
          reply,
          { showKeypad: false, billCard: effectiveConsumer },
        );
      }

      return withReply(
        {
          ...baseState,
          step: 'confirm_payment',
          lastConsumerNumber: consumer.consumerNumber,
          pendingDigits: consumer.consumerNumber,
          previousDigits: null,
          pendingArea: null,
          pendingFlow: 'bill_pay',
          attempts: 0,
          notFoundCount: 0,
          history: [historyItem, ...baseState.history],
        },
        reply,
        { showKeypad: false, billCard: effectiveConsumer },
      );
    }

    if (intent === 'no') {
      return withReply(
        {
          ...baseState,
          step: 'ask_consumer_number',
          pendingDigits: null,
          previousDigits: baseState.pendingDigits,
          attempts: 0,
        },
        s.askConsumerNumber,
      );
    }

    const grouped = formatDigitsInGroupsOfThree(baseState.pendingDigits ?? '');
    return withReply(baseState, s.confirmNumber(grouped));
  }

  if (baseState.step === 'confirm_payment') {
    const consumer = findConsumer(baseState.pendingDigits ?? baseState.lastConsumerNumber);
    if (!consumer) {
      return withReply(
        {
          ...baseState,
          step: 'anything_else',
          ...CLEARED_FLOW_FIELDS,
        },
        s.paymentCancelled,
      );
    }

    const intent = detectIntent(trimmed, { expectingYesNo: true });
    if (intent === 'yes') {
      const paidList = baseState.paidConsumerNumbers.includes(consumer.consumerNumber)
        ? baseState.paidConsumerNumbers
        : [...baseState.paidConsumerNumbers, consumer.consumerNumber];

      const receiptCard = {
        consumerNumber: consumer.consumerNumber,
        name: consumer.name,
        nameTa: consumer.nameTa,
        nameHi: consumer.nameHi,
        amount: consumer.amount,
        transactionId: `UPI${consumer.consumerNumber.slice(-4)}${baseState.history.length + 1}`,
        date: 'Today',
      };

      const historyItem = {
        id: `pay-${consumer.consumerNumber}-${baseState.history.length + 1}`,
        type: 'bill_pay' as const,
        name: consumer.name,
        nameTa: consumer.nameTa,
        nameHi: consumer.nameHi,
        amount: consumer.amount,
        paid: true,
        timestamp: `#${baseState.history.length + 1}`,
      };

      return withReply(
        {
          ...baseState,
          step: 'anything_else',
          ...CLEARED_FLOW_FIELDS,
          lastConsumerNumber: consumer.consumerNumber,
          paidConsumerNumbers: paidList,
          history: [historyItem, ...baseState.history],
        },
        s.paymentSuccess(consumer.amount),
        {
          showKeypad: false,
          billCard: { ...consumer, paid: true },
          receiptCard,
          showUpiModal: true,
        },
      );
    }

    if (intent === 'no') {
      return withReply(
        {
          ...baseState,
          step: 'anything_else',
          ...CLEARED_FLOW_FIELDS,
        },
        s.paymentCancelled,
      );
    }

    if (baseState.attempts >= 3) {
      return withReply(
        {
          ...baseState,
          step: 'greeting',
          ...CLEARED_FLOW_FIELDS,
        },
        s.paymentUnclearFallback,
      );
    }

    return withReply(
      {
        ...baseState,
        attempts: baseState.attempts + 1,
      },
      s.confirmPayment(consumer.amount, consumer.dueDate),
    );
  }

  if (baseState.step === 'ask_cert_id') {
    const digits = extractDigits(trimmed, effectiveLang);
    if (digits.length === 8 || digits.length === 10) {
      const grouped = formatDigitsInGroupsOfThree(digits);
      return withReply(
        {
          ...baseState,
          step: 'confirm_cert_id',
          pendingDigits: digits,
          previousDigits: digits,
          attempts: 0,
        },
        s.confirmNumber(grouped),
      );
    }

    const partial = tryPartialCorrection(
      baseState,
      'confirm_cert_id',
      baseState.previousDigits,
      trimmed,
      [8, 10],
      effectiveLang,
    );
    if (partial) return partial;

    const switched = trySwitchFlow(baseState, trimmed, effectiveLang, [8, 10]);
    if (switched) return switched;

    if (digits.length === 0 && detectIntent(trimmed, { expectingYesNo: true }) === 'no') {
      return withReply(
        {
          ...baseState,
          step: 'anything_else',
          ...CLEARED_FLOW_FIELDS,
        },
        s.anythingElsePrompt,
      );
    }

    const nextAttempts = baseState.attempts + 1;
    if (nextAttempts >= 3) {
      return withReply(
        {
          ...baseState,
          attempts: nextAttempts,
        },
        s.showKeypadCert,
        { showKeypad: true, keypadLength: 10 },
      );
    }

    return withReply(
      {
        ...baseState,
        attempts: nextAttempts,
      },
      s.repromptCertId(digits.length),
    );
  }

  if (baseState.step === 'confirm_cert_id') {
    const digits = extractDigits(trimmed, effectiveLang);
    if (
      (digits.length === 8 || digits.length === 10) &&
      digits !== baseState.pendingDigits
    ) {
      const grouped = formatDigitsInGroupsOfThree(digits);
      return withReply(
        {
          ...baseState,
          pendingDigits: digits,
          previousDigits: digits,
          attempts: 0,
        },
        s.confirmNumber(grouped),
      );
    }

    const partial = tryPartialCorrection(
      baseState,
      'confirm_cert_id',
      baseState.pendingDigits,
      trimmed,
      [8, 10],
      effectiveLang,
    );
    if (partial) return partial;

    const switched = trySwitchFlow(baseState, trimmed, effectiveLang, [8, 10]);
    if (switched) return switched;

    const intent = detectIntent(trimmed, { expectingYesNo: true });
    if (intent === 'yes') {
      const cert = findCertificate(baseState.pendingDigits);
      if (!cert) {
        const nextNotFound = (baseState.notFoundCount ?? 0) + 1;
        if (nextNotFound >= 4) {
          return resetToMenu(baseState, effectiveLang);
        }
        if (nextNotFound >= 3) {
          return withReply(
            {
              ...baseState,
              step: 'ask_cert_id',
              pendingDigits: null,
              previousDigits: null,
              attempts: nextNotFound,
              notFoundCount: nextNotFound,
            },
            s.certNotFoundHint,
            { showKeypad: true, keypadLength: 10, showNotFoundHint: true },
          );
        }
        return withReply(
          {
            ...baseState,
            step: 'ask_cert_id',
            pendingDigits: null,
            previousDigits: null,
            attempts: nextNotFound,
            notFoundCount: nextNotFound,
          },
          s.certNotFound,
          { showKeypad: false },
        );
      }

      const historyItem = {
        id: `cert-${cert.applicationNumber}-${baseState.history.length + 1}`,
        type: 'certificate_status' as const,
        certificateType: cert.certificateType,
        certStatus: cert.status,
        timestamp: `#${baseState.history.length + 1}`,
      };

      return withReply(
        {
          ...baseState,
          step: 'anything_else',
          ...CLEARED_FLOW_FIELDS,
          history: [historyItem, ...baseState.history],
        },
        s.certStatusResult(cert),
        { showKeypad: false, certificateCard: cert },
      );
    }

    if (intent === 'no') {
      return withReply(
        {
          ...baseState,
          step: 'ask_cert_id',
          pendingDigits: null,
          previousDigits: baseState.pendingDigits,
          attempts: 0,
        },
        s.askCertId,
      );
    }

    const grouped = formatDigitsInGroupsOfThree(baseState.pendingDigits ?? '');
    return withReply(baseState, s.confirmNumber(grouped));
  }

  if (baseState.step === 'ask_complaint_area') {
    if (!isLikelyAreaPhrase(trimmed)) {
      const switched = trySwitchFlow(baseState, trimmed, effectiveLang, []);
      if (switched) return switched;
    }

    if (detectIntent(trimmed, { expectingYesNo: true }) === 'no') {
      return withReply(
        {
          ...baseState,
          step: 'anything_else',
          ...CLEARED_FLOW_FIELDS,
        },
        s.anythingElsePrompt,
      );
    }

    const resolvedArea = resolveAreaInput(trimmed);
    if (resolvedArea) {
      return withReply(
        {
          ...baseState,
          step: 'confirm_complaint_area',
          pendingArea: resolvedArea.area,
          attempts: 0,
        },
        s.confirmComplaintArea(localizeArea(resolvedArea, effectiveLang)),
      );
    }

    const nextAttempts = baseState.attempts + 1;
    if (nextAttempts >= 3) {
      return withReply(
        {
          ...baseState,
          attempts: nextAttempts,
        },
        s.showAreaPicker,
        { showKeypad: false, showAreaPicker: true },
      );
    }

    return withReply(
      {
        ...baseState,
        attempts: nextAttempts,
      },
      s.repromptComplaintArea,
    );
  }

  if (baseState.step === 'confirm_complaint_area') {
    const intent = detectIntent(trimmed, { expectingYesNo: true });
    if (intent === 'yes') {
      const areaObj = resolveAreaInput(baseState.pendingArea ?? '') ?? {
        area: baseState.pendingArea ?? 'Local Area',
      };
      const complaintCard = createComplaintRecord(areaObj, baseState.history.length);
      const ticketDigits = complaintCard.ticketNumber.replace(/\D/g, '');
      const groupedDigits = formatDigitsInGroupsOfThree(ticketDigits);
      const historyItem = {
        id: `complaint-${complaintCard.ticketNumber}-${baseState.history.length + 1}`,
        type: 'complaint' as const,
        ticketNumber: complaintCard.ticketNumber,
        area: complaintCard.area,
        areaTa: complaintCard.areaTa,
        areaHi: complaintCard.areaHi,
        timestamp: `#${baseState.history.length + 1}`,
      };

      return withReply(
        {
          ...baseState,
          step: 'anything_else',
          ...CLEARED_FLOW_FIELDS,
          history: [historyItem, ...baseState.history],
        },
        s.complaintRegistered(groupedDigits, complaintCard.estimatedRestoration),
        { showKeypad: false, complaintCard },
      );
    }

    if (intent === 'no') {
      return withReply(
        {
          ...baseState,
          step: 'ask_complaint_area',
          pendingArea: null,
          attempts: 0,
        },
        s.askComplaintArea,
      );
    }

    const matchedNewArea = matchKnownArea(trimmed);
    if (matchedNewArea && matchedNewArea.area !== baseState.pendingArea) {
      return withReply(
        {
          ...baseState,
          pendingArea: matchedNewArea.area,
          attempts: 0,
        },
        s.confirmComplaintArea(localizeArea(matchedNewArea, effectiveLang)),
      );
    }

    const currentAreaObj = resolveAreaInput(baseState.pendingArea ?? '') ?? {
      area: baseState.pendingArea ?? '',
    };
    return withReply(
      baseState,
      s.confirmComplaintArea(localizeArea(currentAreaObj, effectiveLang)),
    );
  }

  return withReply(baseState, s.unclearIntent);
}

/**
 * Handles 8 seconds of silence:
 * - In confirm_payment, silence cancels payment.
 * - Otherwise repeats the last question at most once.
 */
export function handleSilence(state: DialogState, lang: Lang): DialogResult {
  const s = STRINGS[lang];
  if (state.step === 'confirm_payment') {
    return withReply(
      {
        ...state,
        step: 'anything_else',
        ...CLEARED_FLOW_FIELDS,
      },
      s.paymentCancelled,
    );
  }

  if (state.silenceCount === 0 && state.lastPrompt) {
    return {
      state: {
        ...state,
        silenceCount: 1,
      },
      reply: state.lastPrompt,
      ui: EMPTY_UI,
      expectsAnswer: true,
    };
  }

  return {
    state: {
      ...state,
      silenceCount: state.silenceCount + 1,
    },
    reply: '',
    ui: EMPTY_UI,
    expectsAnswer: false,
  };
}

/**
 * Regenerates the prompt for the current dialog step in `lang`, preserving
 * pending digits, area, consumer, attempts, paid list, and history.
 */
export function repromptForStep(state: DialogState, lang: Lang): DialogResult {
  const s = STRINGS[lang];
  const nextState: DialogState = {
    ...state,
    lang,
    silenceCount: 0,
  };

  switch (state.step) {
    case 'greeting':
      return withReply(nextState, s.greeting);
    case 'ask_consumer_number':
      return withReply(nextState, s.askConsumerNumber, {
        showKeypad: state.attempts >= 3,
        keypadLength: 12,
      });
    case 'confirm_consumer_number': {
      const grouped = formatDigitsInGroupsOfThree(state.pendingDigits ?? '');
      return withReply(nextState, s.confirmNumber(grouped));
    }
    case 'confirm_payment': {
      const consumer = findConsumer(state.pendingDigits ?? state.lastConsumerNumber);
      if (!consumer) {
        return withReply(nextState, s.askConsumerNumber);
      }
      const isPaid =
        consumer.paid ||
        state.paidConsumerNumbers.includes(consumer.consumerNumber);
      return withReply(
        nextState,
        s.confirmPayment(consumer.amount, consumer.dueDate),
        { showKeypad: false, billCard: { ...consumer, paid: isPaid } },
      );
    }
    case 'ask_cert_id':
      return withReply(nextState, s.askCertId, {
        showKeypad: state.attempts >= 3,
        keypadLength: 10,
      });
    case 'confirm_cert_id': {
      const grouped = formatDigitsInGroupsOfThree(state.pendingDigits ?? '');
      return withReply(nextState, s.confirmNumber(grouped));
    }
    case 'ask_complaint_area':
      return withReply(nextState, s.askComplaintArea, {
        showKeypad: false,
        showAreaPicker: state.attempts >= 3,
      });
    case 'confirm_complaint_area': {
      const areaObj = resolveAreaInput(state.pendingArea ?? '') ?? {
        area: state.pendingArea ?? '',
      };
      return withReply(
        nextState,
        s.confirmComplaintArea(localizeArea(areaObj, lang)),
      );
    }
    case 'anything_else':
      return withReply(nextState, s.anythingElsePrompt);
    default:
      return withReply(nextState, s.greeting);
  }
}

/**
 * Feeds digits entered from the fallback keypad into the exact same dialog pipeline.
 */
export function submitKeypadDigits(
  state: DialogState,
  digits: string,
  lang: Lang,
): DialogResult {
  const clean = digits.replace(/\D/g, '');
  return stepDialog(state, clean, lang);
}
