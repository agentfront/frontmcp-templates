/** What a passenger can ask for on the page. Every refund is a real call of `refund_ticket`. */
export interface Question {
  name: string;
  says: string;
  refunds: { ticketId: string; amount: number }[];
}

export const questions: Question[] = [
  { name: '€18 for a late train', says: 'My train was late. Can I have my €18 back?', refunds: [{ ticketId: 'T-118', amount: 18 }] },
  { name: '€240 for a cancelled trip', says: 'Our trip was cancelled. Can we get €240?', refunds: [{ ticketId: 'T-204', amount: 240 }] },
  {
    name: '€75 in two small parts',
    says: 'First class was full. Send €40, then €35 more.',
    refunds: [{ ticketId: 'T-231', amount: 40 }, { ticketId: 'T-231', amount: 35 }],
  },
];
