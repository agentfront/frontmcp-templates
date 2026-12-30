import { join } from 'node:path';

import { Tool, z } from '@frontmcp/sdk';

import { RULES } from '@/theater/box-office';
import { drawRows, seatMap, showId, whenOf, zonesForPage } from '@/theater/seat-map';
import { AISLE_AFTER, findTogether, WISHES, type Wish } from '@/theater/seats';
import { findShow, type ShowId } from '@/theater/shows';

import { describeSeats } from '../describe-seats';
import { TheaterTool } from '../theater-tool';

const inputSchema = {
  showId: showId.meta({ examples: ['tempest', 'dream', 'hamlet'] }),
  people: z.number().int().min(1).max(RULES.mostSeats).default(2).describe('How many seats next to each other'),
  mark: z.enum(WISHES).optional().describe('Mark the best free seats there, for the person to look at. Leave it out when they only want to see the map'),
};

@Tool({
  name: 'show_seats',
  title: 'Show the seats',
  description: 'Show the seat map of one show, where the person picks and holds seats. Call it again to mark seats closer to the aisle, the middle or the stage.',
  inputSchema,
  outputSchema: seatMap.shape,
  annotations: { readOnlyHint: true, openWorldHint: false },
  ui: {
    template: { file: join(process.cwd(), 'mcp/widgets/seat-map.widget.tsx') },
    // The page is built once, and has everything in it. Each answer only carries its data
    servingMode: 'static',
    resourceMode: 'inline',
    widgetAccessible: true,
    autoResize: true,
    widgetDescription: 'The seat map of the hall. The person picks seats on it, and holds them for a few minutes',
  },
})
export class ShowSeatsTool extends TheaterTool {
  async execute({ showId: id, people, mark }: { showId: ShowId; people: number; mark?: Wish }) {
    const show = findShow(id);
    const free = await this.boxOffice.freeSeats(show);
    const marked = mark ? (findTogether(free, people, mark)[0] ?? []) : [];
    return {
      summary: describeSeats(show, free, people, marked),
      nextStep: this.appShowsWidgets
        ? 'The person sees the seat map now, and picks and holds seats on it. You can not hold seats. Do not list the seats again.'
        : 'Nothing is held. Seats are held on the seat map, and this app does not show it.',
      showId: show.id,
      title: show.title,
      when: whenOf(show),
      rows: drawRows(free),
      aisleAfter: AISLE_AFTER,
      zones: zonesForPage,
      picked: marked.map((seat) => seat.id),
      mostSeats: RULES.mostSeats,
    };
  }
}
