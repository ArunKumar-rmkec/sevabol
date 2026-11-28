export type Language = 'ta' | 'hi' | 'en';

export type CertificateType = 'income' | 'community' | 'nativity' | 'first_graduate';

export type CertificateStatus = 'approved' | 'pending' | 'rejected' | 'processing';

export interface Consumer {
  number: string;
  name: string;
  amount: number;
  due: string;
  paid: boolean;
}

export interface Certificate {
  applicationNumber: string;
  mobile: string;
  type: CertificateType;
  status: CertificateStatus;
  holder: string;
}
