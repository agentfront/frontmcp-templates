import { afterAll, beforeAll, expect, it } from 'vitest';

import { readWidget } from '../client';
import { startServer, type RunningServer } from './start-server';

let server: RunningServer;

beforeAll(async () => {
  server = await startServer();
}, 20_000);

afterAll(() => server.stop());

it('says that it is healthy', async () => {
  const response = await fetch(`${server.url}/healthz`);
  expect(await response.json()).toMatchObject({ status: 'ok' });
});

it('lists a tool for each operation on the list', async () => {
  const { tools } = await server.client.listTools();
  expect(tools.map(({ name }) => name).sort()).toEqual(['find_free_rooms', 'get_booking', 'get_room']);
});

it('answers with what the API said', async () => {
  const result = await server.client.callTool({ name: 'find_free_rooms', arguments: { night: 'Friday', guests: 3 } });
  expect(result.structuredContent).toMatchObject({ status: 200, data: { rooms: [{ id: 'garden' }, { id: 'tower' }] } });
});

it('refuses what the OpenAPI file does not allow', async () => {
  const result = await server.client.callTool({ name: 'find_free_rooms', arguments: { night: 'Someday' } });
  expect(result.isError).toBe(true);
});

it('serves the widget as a page', async () => {
  const { contents } = await readWidget(server.client, 'find_free_rooms');
  expect(contents[0]).toMatchObject({ mimeType: 'text/html;profile=mcp-app', text: expect.stringContaining('data-lit') });
});
