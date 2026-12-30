import type { MCPClient } from '@ai-sdk/mcp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { listOperations } from '@/lib/api-operations';
import { connectInProcess, describeTools } from '@/lib/server-tools';

import { serveSampleApi } from './api';

const api = serveSampleApi();
let client: MCPClient;

beforeAll(async () => {
  client = await connectInProcess();
});

afterAll(async () => {
  await client.close();
  api.stop();
});

const call = (name: string, input: Record<string, unknown>) => client.callTool({ name, arguments: input });

describe('the MCP server', () => {
  it('has a tool for each operation in mcp/operations.ts, and for no other', async () => {
    const { tools } = await client.listTools();
    const served = listOperations().filter(({ isServed }) => isServed);
    expect(tools.map(({ name }) => name).sort()).toEqual(served.map(({ toolName }) => toolName).sort());
    expect(tools.every(({ annotations }) => annotations?.readOnlyHint)).toBe(true);
    expect(served.length).toBeLessThan(listOperations().length);
  });

  it('calls the API, and answers with what it said', async () => {
    const result = await call('find_free_rooms', { night: 'Friday', guests: 3 });
    expect(result.structuredContent).toMatchObject({ status: 200, data: { night: 'Friday', rooms: [{ id: 'garden' }, { id: 'tower' }] } });
    const request = api.received.at(-1)!;
    expect([request.method, new URL(request.url).pathname + new URL(request.url).search]).toEqual(['GET', '/api/hotel/rooms/free?night=Friday&guests=3']);
  });

  it('does not know an operation that is not on the list', async () => {
    const requests = api.received.length;
    await expect(call('cancelBooking', { bookingId: 'B-204' })).rejects.toThrow('not found');
    await expect(call('list_guests', {})).rejects.toThrow('not found');
    expect(api.received).toHaveLength(requests);
  });

  it('refuses what the OpenAPI file does not allow, before the API is asked', async () => {
    const requests = api.received.length;
    expect((await call('get_booking', { bookingId: '../guests' })).isError).toBe(true);
    expect((await call('find_free_rooms', { night: 'Someday' })).isError).toBe(true);
    expect(api.received).toHaveLength(requests);
  });

  it("passes on the API's own error", async () => {
    const result = await call('get_booking', { bookingId: 'B-999' });
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result.content)).toContain('Not found');
  });

  it('serves the widget of find_free_rooms as a page', async () => {
    const [tool] = await describeTools();
    expect(tool?.name).toBe('find_free_rooms');
    const { contents } = await client.readResource({ uri: tool!.widgetUri! });
    expect(contents[0]).toMatchObject({ mimeType: 'text/html;profile=mcp-app', text: expect.stringContaining('data-lit') });
  });
});
