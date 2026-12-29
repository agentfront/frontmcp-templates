import { Tool, z } from '@frontmcp/sdk';

import { HouseTool } from '@/mcp/house-tool';

/** Read your own system here. */
const parcels = [
  { apartment: 2, shelf: 'B', from: 'Lisbon' },
  { apartment: 4, shelf: 'A', from: 'Detroit' },
];

@Tool({
  name: 'get_my_parcels',
  description: 'Look up the parcels that wait for the person who asks, and the shelf they are on.',
  inputSchema: {},
  outputSchema: { parcels: z.array(z.object({ shelf: z.string(), from: z.string() })) },
  annotations: { readOnlyHint: true, openWorldHint: false },
})
export class GetMyParcelsTool extends HouseTool {
  async execute() {
    const { apartment } = this.resident;
    const mine = parcels.filter((parcel) => parcel.apartment === apartment);
    return { parcels: mine.map(({ shelf, from }) => ({ shelf, from })) };
  }
}
