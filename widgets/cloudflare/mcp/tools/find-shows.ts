import { Tool, z } from '@frontmcp/sdk';

import { SHOW_IDS, shows } from '@/theater/shows';
import { SEATS } from '@/theater/seats';

import { TheaterTool } from '../theater-tool';

const outputSchema = {
  shows: z.array(z.object({ showId: z.enum(SHOW_IDS), title: z.string(), day: z.string(), starts: z.string(), about: z.string(), freeSeats: z.number() })),
  seatsInHall: z.number(),
};

@Tool({
  name: 'find_shows',
  title: 'What is on',
  description: 'List the shows of the theater: the day, the time, and how many seats are free.',
  inputSchema: {},
  outputSchema,
  annotations: { readOnlyHint: true, openWorldHint: false },
})
export class FindShowsTool extends TheaterTool {
  async execute() {
    const free = await Promise.all(shows.map((show) => this.boxOffice.freeSeats(show)));
    return {
      shows: shows.map(({ id, title, day, starts, about }, index) => ({ showId: id, title, day, starts, about, freeSeats: free[index]!.size })),
      seatsInHall: SEATS.length,
    };
  }
}
