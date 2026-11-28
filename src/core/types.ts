export type Lang = 'ta' | 'hi' | 'en';

export type MicErrorCode =
  | 'denied'
  | 'no-speech'
  | 'no-mic'
  | 'network'
  | 'unsupported';

export type Intent =
  | 'bill_status'
  | 'bill_pay'
  | 'certificate_status'
  | 'yes'
  | 'no'
  | 'unknown';

export type DialogStep =
  | 'greeting'
  | 'ask_consumer_number'
  | 'confirm_consumer_number'
  | 'confirm_payment'
  | 'ask_cert_id'
  | 'confirm_cert_id'
  | 'anything_else';

export interface ConsumerRecord {
  consumerNumber: string;
  name: string;
  nameTa?: string;
  nameHi?: string;
  amount: number;
  dueDate: string;
  paid: boolean;
}

export interface CertificateTranslations {
  certificateType: string;
  statusDetail: string;
}

export interface CertificateRecord {
  applicationNumber: string;
  mobile: string;
  applicantName: string;
  applicantNameTa?: string;
  applicantNameHi?: string;
  certificateType: string;
  status: 'approved' | 'pending' | 'ready';
  statusDetail: string;
  translations?: Partial<Record<Exclude<Lang, 'en'>, CertificateTranslations>>;
}

export interface HistoryItem {
  id: string;
  type: 'bill_status' | 'bill_pay' | 'certificate_status';
  timestamp: string;
  name?: string;
  nameTa?: string;
  nameHi?: string;
  amount?: number;
  paid?: boolean;
  certificateType?: string;
  certStatus?: CertificateRecord['status'];
  summary?: string;
}

export interface ReceiptInfo {
  consumerNumber: string;
  name: string;
  nameTa?: string;
  nameHi?: string;
  amount: number;
  transactionId: string;
  date: string;
}

export interface DialogUI {
  showKeypad: boolean;
  keypadLength?: number;
  billCard?: ConsumerRecord;
  receiptCard?: ReceiptInfo;
  certificateCard?: CertificateRecord;
  showUpiModal?: boolean;
}

export interface DialogState {
  step: DialogStep;
  lang: Lang;
  pendingFlow: 'bill_status' | 'bill_pay' | 'certificate_status' | null;
  pendingDigits: string | null;
  previousDigits?: string | null;
  lastConsumerNumber: string | null;
  attempts: number;
  silenceCount: number;
  lastPrompt: string;
  paidConsumerNumbers: string[];
  history: HistoryItem[];
}

export interface DialogResult {
  state: DialogState;
  reply: string;
  ui: DialogUI;
  expectsAnswer?: boolean;
}
