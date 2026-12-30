import { randomUUID } from 'node:crypto';

import { expect, type APIRequestContext } from '@playwright/test';

import { HALL_HEADER } from '../../theater/hall';
import { test } from '../helpers/theater-page';

const META = {
  'io.modelcontextprotocol/protocolVersion': '2026-07-28',
  'io.modelcontextprotocol/clientInfo': { name: 'test', version: '1.0.0' },
  'io.modelcontextprotocol/clientCapabilities': { extensions: { 'io.modelcontextprotocol/ui': { mimeTypes: ['text/html;profile=mcp-app'] } } },
};

async function call(request: APIRequestContext, server: string, hall: string, name: string, input: object) {
  const headers = { accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2026-07-28', 'mcp-method': 'tools/call', 'mcp-name': name, [HALL_HEADER]: hall };
  const response = await request.post(`${server}/mcp`, { headers, data: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: { showId: 'tempest', ...input }, _meta: META } } });
  return response.text();
}

test('two servers never give one seat to two people', async ({ request, baseURL }, { project }) => {
  const servers = [baseURL!, project.metadata.otherUrl as string];
  for (let round = 0; round < 5; round++) {
    const hall = randomUUID();
    const answers = await Promise.all(Array.from({ length: 20 }, (_, person) => call(request, servers[person % 2]!, hall, 'hold_seats', { seats: person % 3 ? ['D6', 'D7'] : ['D7', 'D3'] })));
    expect(answers.filter((answer) => answer.includes('Held for 5 minutes'))).toHaveLength(1);
    expect(answers.filter((answer) => answer.includes('Nothing is held.'))).toHaveLength(19);
  }
});

test('seats held on one server are taken on the other, and given back there', async ({ request, baseURL }, { project }) => {
  const [one, other] = [baseURL!, project.metadata.otherUrl as string];
  const hall = randomUUID();
  const code = /code ([\w-]{9})/.exec(await call(request, one, hall, 'hold_seats', { seats: ['D6'] }))![1]!;
  expect(await call(request, other, hall, 'show_seats', {})).toContain('28 of 80 seats are free');
  expect(await call(request, other, hall, 'release_seats', { code })).toContain('D6 is free again.');
  expect(await call(request, one, hall, 'show_seats', {})).toContain('29 of 80 seats are free');
});
