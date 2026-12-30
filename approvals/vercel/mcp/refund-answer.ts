import { z } from '@frontmcp/sdk';

import { RULES, type RefundRequest } from '@/desk/rules';

import { formatEuros, toEuros } from './money';

/** What both refund tools answer. `status` is for programs, the two sentences are for the model. */
export const refundAnswer = z.object({
  status: z.enum(['waiting', 'approved', 'refused', 'paid', 'already_paid', 'expired']),
  summary: z.string(),
  nextStep: z.string(),
  requestId: z.string(),
  ticketId: z.string(),
  amount: z.number().describe('In euros'),
  reason: z.string().optional().describe('What the person wrote who said no'),
  approvalPage: z.string().optional().describe('Where the person says yes or no'),
});

export type RefundAnswer = z.infer<typeof refundAnswer>;

const MINUTES = RULES.waitMilliseconds / 60_000;

export function describeRefund(request: RefundRequest, origin: string, wasPaidBefore = false): RefundAnswer {
  const { id, ticketId, cents, status, reason } = request;
  const what = `${formatEuros(cents)} for ${ticketId}`;
  const base = { requestId: id, ticketId, amount: toEuros(cents) };
  const nothingToDo = 'Nothing more to do. Tell the person.';

  switch (status) {
    case 'paid':
      return wasPaidBefore
        ? { ...base, status: 'already_paid', summary: `${what} was already paid. Nothing was paid again.`, nextStep: nothingToDo }
        : { ...base, status, summary: `${what} is paid.`, nextStep: nothingToDo };
    case 'waiting':
      return {
        ...base,
        status,
        summary: `${what} waits for a person.`,
        nextStep: `Show the person the approval page. After they answered, call the same tool again with the same input. It expires after ${MINUTES} minutes.`,
        approvalPage: `${origin}/approvals/${id}`,
      };
    case 'approved':
      return { ...base, status, summary: `A person said yes to ${what}.`, nextStep: `Call the same tool again with the same input to pay it, within ${MINUTES} minutes.` };
    case 'refused':
      return {
        ...base,
        status,
        summary: `A person said no to ${what}. Nothing was paid.`,
        nextStep: 'Tell the person, and do not ask again. The same call gets the same no for an hour.',
        ...(reason && { reason }),
      };
    case 'expired':
      return { ...base, status, summary: `${what} expired. Nothing was paid.`, nextStep: 'If the refund is still wanted, call the same tool again to ask once more.' };
  }
}
