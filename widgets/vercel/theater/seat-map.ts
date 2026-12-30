import { z } from 'zod';

import { ROWS, SEATS_IN_ROW, ZONES } from './seats';
import { SHOW_IDS, type Show } from './shows';

export const showId = z.enum(SHOW_IDS).describe('The id of a show, from find_shows');

export const rows = z.array(z.string()).describe('Row by row from the front. A dot is a free seat, an x is taken');

/** The data of the seat map. It is short, because a model may read it too. */
export const seatMap = z.object({
  summary: z.string(),
  nextStep: z.string(),
  showId,
  title: z.string(),
  when: z.string(),
  rows,
  aisleAfter: z.number(),
  zones: z.array(z.object({ name: z.string(), rows: z.array(z.string()), price: z.number().describe('In euros, for one seat') })),
  picked: z.array(z.string()).describe('Seats that are marked for the person. Nobody holds them yet'),
  mostSeats: z.number(),
});

export type SeatMap = z.infer<typeof seatMap>;

export const heldSeats = z.object({
  summary: z.string(),
  hold: z
    .object({ code: z.string(), seats: z.array(z.string()), price: z.number().describe('In euros, for all of them'), until: z.string() })
    .optional()
    .describe('Missing when somebody else was faster'),
  rows: rows.describe('Row by row from the front. A dot is free or your own, an x is taken'),
});

export type HeldSeats = z.infer<typeof heldSeats>;

export const drawRows = (free: ReadonlySet<string>) => ROWS.map((row) => Array.from({ length: SEATS_IN_ROW }, (_, index) => (free.has(`${row}${index + 1}`) ? '.' : 'x')).join(''));

export const whenOf = ({ day, starts }: Pick<Show, 'day' | 'starts'>) => `${day}, ${starts}`;

export const zonesForPage = ZONES.map(({ name, rows: names, cents }) => ({ name, rows: names, price: cents / 100 }));

