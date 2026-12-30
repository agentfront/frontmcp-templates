import { Tool, z } from '@frontmcp/sdk';

import { openDesk } from '@/desk/refunds';

import { toEuros } from '../money';
import { RefundTool } from '../refund-tool';
import { tickets } from '../tickets';

@Tool({
  name: 'find_tickets',
  description: 'Find train tickets by number, passenger or station. Shows the price, what happened, and how much was refunded already.',
  inputSchema: { text: z.string().max(80).optional().describe('A word to look for. Leave it out for all tickets').meta({ examples: ['Harbour'] }) },
  outputSchema: {
    tickets: z.array(
      z.object({
        ticketId: z.string(),
        passenger: z.string(),
        trip: z.string(),
        day: z.string(),
        whatHappened: z.string(),
        price: z.number().describe('In euros'),
        refunded: z.number().describe('In euros'),
      }),
    ),
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
})
export class FindTicketsTool extends RefundTool {
  async execute({ text = '' }: { text?: string }) {
    const desk = openDesk(this.caller.desk);
    const found = tickets.filter((ticket) => `${ticket.id} ${ticket.passenger} ${ticket.trip}`.toLowerCase().includes(text.trim().toLowerCase()));
    return {
      tickets: await Promise.all(
        found.map(async ({ id, passenger, trip, day, whatHappened, priceCents }) => {
          const refunded = toEuros((await desk?.refundedCents(id)) ?? 0);
          return { ticketId: id, passenger, trip, day, whatHappened, price: toEuros(priceCents), refunded };
        }),
      ),
    };
  }
}
