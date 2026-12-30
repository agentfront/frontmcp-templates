import { createMCPClient, type MCPClient } from '@ai-sdk/mcp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { connectInProcess, describeTools } from '@/lib/server-tools';
import { handleMcpRequest } from '@/mcp/server';

let client: MCPClient;

beforeAll(async () => {
  client = await connectInProcess();
});

afterAll(() => client.close());

describe('the MCP server', () => {
  it('tracks an order', async () => {
    const result = await client.callTool({ name: 'track_order', arguments: { id: '1042' } });
    expect(result.structuredContent).toMatchObject({ id: '1042', step: 'Shipped', arrives: 'Friday' });
  });

  it('tells the model what to do about an unknown order', async () => {
    const result = await client.callTool({ name: 'track_order', arguments: { id: '9999' } });
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result.content)).toContain('Call find_orders');
  });

  it('refuses an order number that is not four digits', async () => {
    const result = await client.callTool({ name: 'track_order', arguments: { id: 'DROP TABLE' } });
    expect(result.isError).toBe(true);
  });

  it('finds orders by every filter at once', async () => {
    const result = await client.callTool({ name: 'find_orders', arguments: { customer: 'maya', step: 'Shipped', late: false } });
    expect(result.structuredContent).toEqual({
      orders: [{ id: '1042', customer: 'Maya', item: 'Walnut desk lamp', step: 'Shipped' }],
    });
  });

  it('serves the widget of track_order as a page', async () => {
    const [tool] = await describeTools();
    expect(tool?.name).toBe('track_order');
    const { contents } = await client.readResource({ uri: tool!.widgetUri! });
    expect(contents[0]).toMatchObject({ mimeType: 'text/html;profile=mcp-app', text: expect.stringContaining('Delivered') });
  });

  it('offers a resource and a prompt', async () => {
    const resource = await client.readResource({ uri: 'shop://delivery-times' });
    const prompt = await client.getPrompt({ name: 'order-update', arguments: { id: '1042' } });
    expect(JSON.stringify(resource.contents)).toContain('Packed within 1 working day');
    expect(JSON.stringify(prompt.messages)).toContain('Track order 1042');
  });

  it('answers AI apps on an older MCP version too', async () => {
    const olderClient = await createMCPClient({
      protocolVersionDiscovery: false,
      transport: {
        type: 'http',
        url: 'http://localhost/mcp',
        fetch: (input, init) => handleMcpRequest(new Request(input, init)),
      },
    });
    const { tools } = await olderClient.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual(['find_orders', 'track_order']);
    await olderClient.close();
  });
});
