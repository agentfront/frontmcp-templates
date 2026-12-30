import { afterAll, beforeAll, expect, it } from 'vitest';

import { startServer, type RunningServer } from './start-server';

let server: RunningServer;

beforeAll(async () => {
  server = await startServer();
}, 20_000);

afterAll(() => server.stop());

const run = (script: string) => server.client.callTool({ name: 'codecall.execute', arguments: { script } });

it('says that it is healthy', async () => {
  const response = await fetch(`${server.url}/healthz`);
  expect(await response.json()).toMatchObject({ status: 'ok' });
});

it('lists Code Mode instead of the tools behind it', async () => {
  const { tools } = await server.client.listTools();
  const names = tools.map(({ name }) => name);
  expect(names).toEqual(expect.arrayContaining(['codecall.search', 'codecall.describe', 'codecall.execute']));
  expect(names).not.toContain('list_fields');
});

it('runs a script that calls tools', async () => {
  const result = await run("const { fields } = await callTool('list_fields', {});\nreturn fields.length;");
  expect(result.structuredContent).toMatchObject({ status: 'ok', result: 12 });
});

it('stops a script that calls a tool it may not use', async () => {
  const result = await run("return await callTool('start_watering', { fieldId: 'F-1' });");
  expect(result.structuredContent).toMatchObject({ status: 'tool_error', error: { message: expect.stringContaining('Access denied') } });
});
