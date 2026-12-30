import type { MCPClient } from '@ai-sdk/mcp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { operations } from '@/mcp/operations';

import { serveSampleApi } from './api';
import { readWidget } from './client';
import { connectInProcess } from './in-process';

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
    const served = Object.values(operations).map(({ name }) => name);
    expect(tools.map(({ name }) => name).sort()).toEqual(served.sort());
    expect(tools.every(({ annotations }) => annotations?.readOnlyHint)).toBe(true);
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
    const { contents } = await readWidget(client, 'find_free_rooms');
    expect(contents[0]).toMatchObject({ mimeType: 'text/html;profile=mcp-app', text: expect.stringContaining('data-lit') });
  });
});
