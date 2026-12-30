import { createMCPClient, type MCPClient } from '@ai-sdk/mcp';
import { afterAll, beforeAll, expect, it } from 'vitest';

import { listTools } from '@/lib/mcp-client';
import { connectInProcess, listFarmTools } from '@/lib/server-tools';
import { handleMcpRequest } from '@/mcp/server';
import { tools as farmTools } from '@/mcp/tools';

let code: MCPClient;
let plain: MCPClient;

beforeAll(async () => {
  [code, plain] = await Promise.all([connectInProcess('code'), connectInProcess('plain')]);
});

afterAll(() => Promise.all([code.close(), plain.close()]));

const EXAMPLES: Record<string, unknown> = { fieldId: 'F-6', crop: 'potatoes', nights: 2, day: 'Thursday' };
const IDS: Record<string, string> = { Pump: 'P-1', Machine: 'M-3', Silo: 'S-1', Buyer: 'B-2', Person: 'E-3', Task: 'T-2' };

it('every tool answers', async () => {
  const tools = await listTools(plain);
  expect(tools).toHaveLength(farmTools.length);
  for (const { name, inputSchema } of tools) {
    const inputs = Object.entries(inputSchema.properties ?? {}) as [string, { description?: string }][];
    const input = Object.fromEntries(inputs.map(([key, { description = '' }]) => [key, EXAMPLES[key] ?? IDS[description.split(' ')[0]!]]));
    const result = await plain.callTool({ name, arguments: input });
    expect(result.isError, `${name} ${JSON.stringify(result.content)}`).toBeFalsy();
    expect(result.structuredContent).toBeDefined();
  }
});

it('a tool says which tool to call for an id that does not exist', async () => {
  const result = await plain.callTool({ name: 'get_soil_moisture', arguments: { fieldId: 'F-99' } });
  expect(result.isError).toBe(true);
  expect(JSON.stringify(result.content)).toContain('Call list_fields');
});

it('a model reads seven tools, and finds the others by searching', async () => {
  const names = (await listTools(code)).map(({ name }) => name);
  expect(names).toHaveLength(7);
  expect(names).toContain('start_watering');
  expect(names.filter((name) => name.startsWith('codecall.'))).toHaveLength(6);

  const found = await code.callTool({ name: 'codecall.search', arguments: { queries: ['fuel in the tractor'] } });
  expect(JSON.stringify(found.structuredContent)).toContain('get_fuel_level');
});

it('a person can still have the model start the water', async () => {
  const result = await code.callTool({ name: 'start_watering', arguments: { fieldId: 'F-1' } });
  expect(result.structuredContent).toEqual({ message: 'Hilltop would get water now, on a real farm.' });
});

it('a hidden tool cannot be called around Code Mode', async () => {
  await expect(code.callTool({ name: 'list_fields', arguments: {} })).rejects.toThrow('not found');
});

it('the page lists every tool, also those past the first page', async () => {
  expect(farmTools.length).toBeGreaterThan(40);
  expect(await listFarmTools()).toHaveLength(farmTools.length);
});

it('answers AI apps on an older MCP version too', async () => {
  const olderClient = await createMCPClient({
    protocolVersionDiscovery: false,
    transport: { type: 'http', url: 'http://localhost/mcp', fetch: (input, init) => handleMcpRequest(new Request(input, init)) },
  });
  const result = await olderClient.callTool({ name: 'codecall.execute', arguments: { script: "return await callTool('get_water_tank', {});" } });
  expect(result.structuredContent).toMatchObject({ status: 'ok', result: { percent: 62 } });
  await olderClient.close();
});
