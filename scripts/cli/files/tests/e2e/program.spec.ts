import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createMCPClient } from '@ai-sdk/mcp';
import { StdioMCPTransport } from '@ai-sdk/mcp/mcp-stdio';
import { afterAll, expect, it } from 'vitest';

import { bin } from '../../package.json';

const program = bin['frontmcp-starter'];
const home = mkdtempSync(join(tmpdir(), 'frontmcp-starter-'));
const env = { ...process.env, NODE_ENV: 'production', FRONTMCP_HOME: home } as Record<string, string>;

afterAll(() => rmSync(home, { recursive: true, force: true }));

const run = (...args: string[]) => spawnSync(process.execPath, [program, ...args], { env, encoding: 'utf8' });

it('has a command for each tool', () => {
  const { status, stdout } = run('--help');
  expect(status).toBe(0);
  expect(stdout).toContain('track-order');
  expect(stdout).toContain('find-orders');
});

it('tracks an order', () => {
  const { status, stdout } = run('track-order', '--id', '1042');
  expect(status).toBe(0);
  expect(JSON.parse(stdout)).toMatchObject({ summary: 'Arrives Friday', item: 'Walnut desk lamp' });
});

it('answers with the whole result for a script', () => {
  const { stdout } = run('find-orders', '--late', '--output', 'json');
  const { structuredContent } = JSON.parse(stdout);
  expect(structuredContent.orders.map(({ id }: { id: string }) => id)).toEqual(['1043', '1046']);
});

it('says what went wrong, and ends with an error', () => {
  const unknownOrder = run('track-order', '--id', '9999');
  expect(unknownOrder.status).toBe(1);
  expect(unknownOrder.stdout + unknownOrder.stderr).toContain('There is no order 9999');

  const noOrder = run('track-order');
  expect(noOrder.status).toBe(2);
  expect(noOrder.stderr).toContain("'--id <value>' not specified");
});

it('is an MCP server too', async () => {
  const transport = new StdioMCPTransport({ command: process.execPath, args: [program, 'serve', '--stdio'], env, stderr: 'ignore' });
  const client = await createMCPClient({ transport });
  const result = await client.callTool({ name: 'track_order', arguments: { id: '1042' } });
  await client.close();
  expect(result.structuredContent).toMatchObject({ item: 'Walnut desk lamp', step: 'Shipped' });
});
