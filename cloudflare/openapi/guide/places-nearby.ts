import { Tool, ToolContext, z } from '@frontmcp/sdk';

const PLACES = {
  food: ['Fish bar on the pier, 3 minutes', 'Bakery on Mill Street, 5 minutes'],
  walks: ['Lighthouse path, 40 minutes', 'Old harbor wall, 15 minutes'],
};

@Tool({
  name: 'places_nearby',
  description: 'Places to eat or walk near the hotel. Use it when a guest asks what to do.',
  inputSchema: { kind: z.enum(['food', 'walks']).describe('What the guest is after') },
  annotations: { readOnlyHint: true },
})
export class PlacesNearbyTool extends ToolContext {
  async execute({ kind }: { kind: keyof typeof PLACES }) {
    return { places: PLACES[kind] };
  }
}
