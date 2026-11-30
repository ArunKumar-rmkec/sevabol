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
  | 'complaint'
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
  | 'ask_complaint_area'
  | 'confirm_complaint_area'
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

export interface ComplaintInfo {
  ticketNumber: string;
  area: string;
  areaTa?: string;
  areaHi?: string;
  status: 'registered';
  estimatedRestoration: string;
}

export interface HistoryItem {
  id: string;
  type: 'bill_status' | 'bill_pay' | 'certificate_status' | 'complaint';
  timestamp: string;
  name?: string;
  nameTa?: string;
  nameHi?: string;
  amount?: number;
  paid?: boolean;
  certificateType?: string;
  certStatus?: CertificateRecord['status'];
  ticketNumber?: string;
  area?: string;
  areaTa?: string;
  areaHi?: string;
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
  showAreaPicker?: boolean;
  showNotFoundHint?: boolean;
  billCard?: ConsumerRecord;
  receiptCard?: ReceiptInfo;
  certificateCard?: CertificateRecord;
  complaintCard?: ComplaintInfo;
  showUpiModal?: boolean;
}

export interface DialogState {
  step: DialogStep;
  lang: Lang;
  pendingFlow: 'bill_status' | 'bill_pay' | 'certificate_status' | 'complaint' | null;
  pendingDigits: string | null;
  previousDigits?: string | null;
  pendingArea?: string | null;
  lastConsumerNumber: string | null;
  attempts: number;
  notFoundCount?: number;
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
