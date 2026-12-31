import { Tool, z } from '@frontmcp/sdk';

import { RULES } from '@/desk/rules';

import { formatEuros, toCents } from '../money';
import { describeRefund, refundAnswer } from '../refund-answer';
import { RefundTool } from '../refund-tool';
import { findTicket } from '../tickets';

const DESCRIPTION = `Refund a train ticket, all of it or a part.
Up to ${formatEuros(RULES.aloneCents)} for one ticket is paid at once. Above that, a person has to say yes first:
show them the approval page, wait until they answered, then call this tool again with the same input.`;

@Tool({
  name: 'refund_ticket',
  description: DESCRIPTION,
  inputSchema: {
    ticketId: z.string().max(20).describe('Ticket number, like T-204').meta({ examples: ['T-204', 'T-118'] }),
    amount: z.number().describe('Euros to refund, like 18 or 42.5').meta({ examples: [240] }),
  },
  outputSchema: refundAnswer.shape,
  // The same call never pays twice, so a client may send it again
  annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
})
export class RefundTicketTool extends RefundTool {
  async execute({ ticketId, amount }: { ticketId: string; amount: number }) {
    const ticket = findTicket(ticketId) ?? this.fail(`There is no ticket ${ticketId}. Call find_tickets to see the ones there are.`);
    const cents = toCents(amount);
    if (!cents || cents < 0) this.fail('The amount must be more than zero, in euros, with at most two decimals.');

    const outcome = await this.desk.refund(ticket, cents);
    if (outcome.kind === 'too-much') {
      const left = outcome.leftCents ? `Only ${formatEuros(outcome.leftCents)} is left to refund.` : 'All of it was refunded already.';
      this.fail(`Nothing was paid. ${ticket.id} cost ${formatEuros(ticket.priceCents)}. ${left}`);
    }
    if (outcome.kind === 'asked-too-often') {
      this.fail(`Nothing was paid. A person was asked about ${ticket.id} ${RULES.questionsAnHour} times in the last hour. Stop here, and tell the person you talk to.`);
    }
    // For a new payment, send the money in your own system here. Give it `outcome.request.id`, so it can't pay twice either
    return describeRefund(outcome.request, this.caller.origin, outcome.kind === 'already-paid');
  }
}
