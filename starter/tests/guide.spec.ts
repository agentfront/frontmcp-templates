import { createMCPClient } from '@ai-sdk/mcp';
import { App, FrontMcpInstance } from '@frontmcp/sdk';
import { expect, it } from 'vitest';

import { CancelOrderTool } from '@/guide/cancel-order';
import { CountOrdersTool } from '@/guide/count-orders';
import { sourceOfTool } from '@/lib/source';

@App({ id: 'guide', name: 'Guide', tools: [CancelOrderTool, CountOrdersTool] })
class GuideApp {}

async function connect() {
  const handler = await FrontMcpInstance.createFetchHandler({
    info: { name: 'guide', version: '1.0.0' },
    apps: [GuideApp],
    auth: { mode: 'public' },
    http: { entryPath: '/mcp' },
  });
  return createMCPClient({
    transport: { type: 'http', url: 'http://localhost/mcp', fetch: (input, init) => handler(new Request(input, init)) },
  });
}

it('the tools the page teaches answer what the page says they do', async () => {
  const client = await connect();
  const cancelled = await client.callTool({ name: 'cancel_order', arguments: { id: '1044' } });
  const unknown = await client.callTool({ name: 'cancel_order', arguments: { id: '9999' } });
  const counted = await client.callTool({ name: 'count_orders', arguments: {} });
  await client.close();

  expect(JSON.stringify(cancelled.content)).toContain('Order 1044 is cancelled. Maya gets the money back.');
  expect(unknown.isError).toBe(true);
  expect(counted.structuredContent).toEqual({
    steps: [
      { step: 'Ordered', count: 1 },
      { step: 'Packed', count: 1 },
      { step: 'Shipped', count: 2 },
      { step: 'Delivered', count: 1 },
    ],
  });
});

it('shows the code of the tools on the list, and of no other', () => {
  expect(sourceOfTool('track_order')).toMatchObject({ path: 'mcp/tools/track-order.ts', code: expect.stringContaining("name: 'track_order'") });
  expect(sourceOfTool('find_orders')?.path).toBe('mcp/tools/find-orders.ts');
  expect(sourceOfTool('a_tool_of_yours')).toBeUndefined();
});
