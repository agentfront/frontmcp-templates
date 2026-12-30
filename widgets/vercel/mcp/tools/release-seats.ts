import { Tool, z } from '@frontmcp/sdk';

import { drawRows, heldSeats, showId } from '@/theater/seat-map';
import { nameSeats } from '@/theater/seats';
import { findShow, type ShowId } from '@/theater/shows';

import { TheaterTool } from '../theater-tool';

@Tool({
  name: 'release_seats',
  title: 'Give seats back',
  description: 'Give held seats back before their time is over. Only the seat map calls this.',
  inputSchema: { showId, code: z.string().max(20).describe('The code that hold_seats answered with') },
  outputSchema: heldSeats.omit({ hold: true }).shape,
  annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
  _meta: { ui: { visibility: ['app'] } },
})
export class ReleaseSeatsTool extends TheaterTool {
  async execute({ showId: id, code }: { showId: ShowId; code: string }) {
    const show = findShow(id);
    const seats = await this.boxOffice.release(show, code);
    if (seats.length === 0) this.fail('Nothing was given back. No seats of this show are held with this code.');
    return { summary: `${nameSeats(seats)} ${seats.length > 1 ? 'are' : 'is'} free again.`, rows: drawRows(await this.boxOffice.freeSeats(show)) };
  }
}
