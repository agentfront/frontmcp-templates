import { createMCPClient } from '@ai-sdk/mcp';
import { App, FrontMcpInstance } from '@frontmcp/sdk';
import { expect, it } from 'vitest';

import { PlacesNearbyTool } from '@/guide/places-nearby';
import { sourceOfTool } from '@/lib/source';

@App({ id: 'guide', name: 'Guide', tools: [PlacesNearbyTool] })
class GuideApp {}

it('the tool the page teaches answers what the page says it does', async () => {
  const handler = await FrontMcpInstance.createFetchHandler({
    info: { name: 'guide', version: '1.0.0' },
    apps: [GuideApp],
    auth: { mode: 'public' },
    http: { entryPath: '/mcp' },
  });
  const client = await createMCPClient({
    transport: { type: 'http', url: 'http://localhost/mcp', fetch: (input, init) => handler(new Request(input, init)) },
  });
  const result = await client.callTool({ name: 'places_nearby', arguments: { kind: 'food' } });
  await client.close();
  expect(JSON.stringify(result.content)).toContain('Fish bar on the pier, 3 minutes');
});

it('shows the part of openapi.json behind a tool, and nothing for a tool of your own', () => {
  expect(sourceOfTool('get_booking')).toMatchObject({ path: 'openapi.json', code: expect.stringContaining('"/bookings/{bookingId}"') });
  expect(sourceOfTool('get_booking')?.code).not.toContain('delete');
  expect(sourceOfTool('places_nearby')).toBeUndefined();
});
