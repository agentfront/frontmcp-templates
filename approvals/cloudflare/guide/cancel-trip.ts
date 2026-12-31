import { Tool, z } from '@frontmcp/sdk';

import { describeRefund, refundAnswer } from '@/mcp/refund-answer';
import { RefundTool } from '@/mcp/refund-tool';
import { findTicket } from '@/mcp/tickets';

async function giveSeatsBack(ticketId: string) {
  // Ask your own system here
  console.log('seats given back', ticketId);
}

@Tool({
  name: 'cancel_trip',
  description: 'Cancel a trip that did not start yet, and pay back 90% of the ticket. A large amount waits for a person first.',
  inputSchema: { ticketId: z.string() },
  outputSchema: refundAnswer.shape,
  annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
})
export class CancelTripTool extends RefundTool {
  async execute({ ticketId }: { ticketId: string }) {
    const ticket = findTicket(ticketId) ?? this.fail('There is no such ticket. Call find_tickets.');
    const outcome = await this.desk.refund(ticket, Math.round(ticket.priceCents * 0.9));
    if (!('request' in outcome)) this.fail('This ticket can not be paid back any more.');
    if (outcome.kind === 'paid') await giveSeatsBack(ticket.id);
    return describeRefund(outcome.request, this.caller.origin, outcome.kind === 'already-paid');
  }
}
