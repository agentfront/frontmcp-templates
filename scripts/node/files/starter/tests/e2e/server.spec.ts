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

it('lists its tools', async () => {
  const { tools } = await server.client.listTools();
  expect(tools.map(({ name }) => name).sort()).toEqual(['find_orders', 'track_order']);
});

it('tracks an order', async () => {
  const result = await server.client.callTool({ name: 'track_order', arguments: { id: '1042' } });
  expect(result.structuredContent).toMatchObject({ item: 'Walnut desk lamp', step: 'Shipped' });
});

it('says what to do about an unknown order', async () => {
  const result = await server.client.callTool({ name: 'track_order', arguments: { id: '9999' } });
  expect(result.isError).toBe(true);
  expect(JSON.stringify(result.content)).toContain('Call find_orders');
});

it('serves the widget as a page', async () => {
  const { contents } = await readWidget(server.client, 'track_order');
  expect(contents[0]).toMatchObject({ mimeType: 'text/html;profile=mcp-app', text: expect.stringContaining('Delivered') });
});
