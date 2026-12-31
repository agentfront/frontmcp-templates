import { Tool, z } from '@frontmcp/sdk';

import { formatEuros, toEuros } from '@/lib/money';
import { RULES } from '@/theater/box-office';
import { drawRows, heldSeats, showId } from '@/theater/seat-map';
import { nameSeats } from '@/theater/seats';
import { findShow, type ShowId } from '@/theater/shows';

import { TheaterTool } from '../theater-tool';

@Tool({
  name: 'hold_seats',
  title: 'Hold seats',
  description: `Hold up to ${RULES.mostSeats} seats for ${RULES.holdMinutes} minutes. Only the seat map calls this, after the person pressed its button.`,
  inputSchema: { showId, seats: z.array(z.string().max(4)).describe('Seat numbers, like D6') },
  outputSchema: heldSeats.shape,
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  // Only a page may call it: a model does not get it in its list
  _meta: { ui: { visibility: ['app'] } },
})
export class HoldSeatsTool extends TheaterTool {
  async execute({ showId: id, seats }: { showId: ShowId; seats: string[] }) {
    const show = findShow(id);
    const outcome = await this.boxOffice.hold(show, seats);
    switch (outcome.kind) {
      case 'wrong-number':
        return this.fail(`Nothing is held. Pick 1 to ${RULES.mostSeats} seats, not ${seats.length}.`);
      case 'unknown-seats':
        return this.fail('Nothing is held. At least one of these seats is not in this hall.');
      case 'no-store':
        return this.fail('Nothing is held. This server has no store for its seats. The person who runs it has to put the Durable Object back into wrangler.jsonc, and deploy again.');
      case 'taken':
        return {
          summary: `Nothing is held. ${nameSeats(outcome.seats)} ${outcome.seats.length > 1 ? 'are' : 'is'} taken.`,
          rows: drawRows(await this.boxOffice.freeSeats(show)),
        };
      case 'held': {
        const { cents, ...hold } = outcome.hold;
        return {
          summary: `${nameSeats(hold.seats)} for ${show.title}, ${formatEuros(cents)}. Held for ${RULES.holdMinutes} minutes, code ${hold.code}.`,
          hold: { ...hold, price: toEuros(cents) },
          rows: drawRows(new Set([...(await this.boxOffice.freeSeats(show)), ...hold.seats])),
        };
      }
    }
  }
}
