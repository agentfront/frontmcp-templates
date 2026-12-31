import { event, z } from '@frontmcp/sdk';

import { SHIP_NAMES } from '../ships';

export const shipArrived = event({
  name: 'ship.arrived',
  description:
    'A ship came in and is at its pier. Subscribe when somebody wants to know that a ship is there: you are told as soon as it happens, also when the chat is closed.',
  // What a subscriber may ask for
  inputSchema: { ship: z.enum(SHIP_NAMES).optional().describe('Only this ship. Leave it out for every ship') },
  // What a letter says
  payloadSchema: { ship: z.string(), cargo: z.string(), pier: z.number().int() },
  // Polling reads the memory of one copy of the Worker, and the next request may come to another one
  delivery: ['webhook'],
  /** Asked for every subscriber the arrival is meant for. False: this one hears nothing. */
  match(arrival, wanted) {
    return wanted.ship === undefined || wanted.ship === arrival.data.ship;
  },
});
