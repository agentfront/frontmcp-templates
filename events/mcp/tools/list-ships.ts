import { Tool, z } from '@frontmcp/sdk';

import { HarbourTool } from '../harbour-tool';
import { ships } from '../ships';

@Tool({
  name: 'list_ships',
  description: 'List the ships this harbour knows: which are at a pier, and which are still outside. To hear when one comes in, subscribe to the event ship.arrived.',
  inputSchema: {},
  outputSchema: {
    ships: z.array(z.object({ ship: z.string(), from: z.string(), isIn: z.boolean().describe('True when it is at its pier'), pier: z.number() })),
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
})
export class ListShipsTool extends HarbourTool {
  async execute() {
    const arrivals = await this.harbour.arrivals();
    return { ships: ships.map(({ name, from, pier }) => ({ ship: name, from, isIn: arrivals.some(({ ship }) => ship === name), pier })) };
  }
}
