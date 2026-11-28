import type { Certificate, Consumer } from '../types';

/**
 * Fictional records standing in for TANGEDCO and e-Sevai.
 * Replace this module when those APIs are available. No network calls.
 */
export const CONSUMERS: Consumer[] = [
  {
    number: '042118903456',
    name: 'Murugan S.',
    amount: 640,
    due: '2026-12-05',
    paid: false,
  },
  {
    number: '110293847561',
    name: 'Lakshmi Ammal',
    amount: 1280,
    due: '2026-11-20',
    paid: true,
  },
  {
    number: '330156778902',
    name: 'Abdul Rahman',
    amount: 415,
    due: '2026-12-12',
    paid: false,
  },
  {
    number: '778201934455',
    name: 'Selvi R.',
    amount: 890,
    due: '2026-12-01',
    paid: false,
  },
  {
    number: '556012348879',
    name: 'Kannan P.',
    amount: 210,
    due: '2026-11-28',
    paid: true,
  },
];

export const CERTIFICATES: Certificate[] = [
  {
    applicationNumber: '482910334',
    mobile: '9841012345',
    type: 'income',
    status: 'approved',
    holder: 'Murugan S.',
  },
  {
    applicationNumber: '193847221',
    mobile: '9443322110',
    type: 'community',
    status: 'pending',
    holder: 'Lakshmi Ammal',
  },
  {
    applicationNumber: '550192883',
    mobile: '9003123456',
    type: 'nativity',
    status: 'rejected',
    holder: 'Abdul Rahman',
  },
  {
    applicationNumber: '672001194',
    mobile: '6382119076',
    type: 'income',
    status: 'processing',
    holder: 'Selvi R.',
  },
  {
    applicationNumber: '301558720',
    mobile: '9786543210',
    type: 'first_graduate',
    status: 'approved',
    holder: 'Kannan P.',
  },
];

export function findConsumer(number: string): Consumer | undefined {
  return CONSUMERS.find((row) => row.number === number);
}

export function findCertificate(id: string): Certificate | undefined {
  return CERTIFICATES.find((row) => row.applicationNumber === id || row.mobile === id);
}
