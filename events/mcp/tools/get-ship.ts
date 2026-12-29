import { Tool, z } from '@frontmcp/sdk';

import { HarbourTool } from '../harbour-tool';
import { findShip } from '../ships';

@Tool({
  name: 'get_ship',
  description: 'Look up one ship: where it comes from, what it brings, and since when it is at its pier.',
  inputSchema: { ship: z.string().max(40).describe('The name of the ship').meta({ examples: ['Aurora', 'Old Betty'] }) },
  outputSchema: {
    ship: z.string(),
    from: z.string(),
    cargo: z.string(),
    pier: z.number(),
    isIn: z.boolean(),
    arrivedAt: z.string().optional().describe('When it came in. Missing while it is still outside'),
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
})
export class GetShipTool extends HarbourTool {
  async execute({ ship: name }: { ship: string }) {
    const ship = findShip(name) ?? this.fail(`There is no ship ${name}. Call list_ships to see the ones there are.`);
    const arrival = (await this.harbour.arrivals()).find((candidate) => candidate.ship === ship.name);
    const { from, cargo, pier } = ship;
    return { ship: ship.name, from, cargo, pier, isIn: Boolean(arrival), ...(arrival && { arrivedAt: new Date(arrival.at).toISOString() }) };
  }
}
