import { createMCPClient } from '@ai-sdk/mcp';
import { CodeCallPlugin } from '@frontmcp/plugin-codecall';
import { App, FrontMcpInstance } from '@frontmcp/sdk';
import { expect, it } from 'vitest';

import { CountHivesTool } from '@/guide/count-hives';
import { sourceOfGuide, sourceOfServer } from '@/lib/source';
import { scriptLimits } from '@/mcp/script-limits';
import { fieldsTools } from '@/mcp/tools/fields';
import { harvestTools } from '@/mcp/tools/harvest';
import { marketTools } from '@/mcp/tools/market';

@App({ id: 'guide', name: 'Guide', tools: [CountHivesTool, ...fieldsTools, ...harvestTools, ...marketTools], plugins: [CodeCallPlugin.init(scriptLimits)] })
class GuideApp {}

it('the tool the page teaches is found by searching, and a script can call it', async () => {
  const handler = await FrontMcpInstance.createFetchHandler({
    info: { name: 'guide', version: '1.0.0' },
    apps: [GuideApp],
    auth: { mode: 'public' },
    http: { entryPath: '/mcp' },
  });
  const client = await createMCPClient({
    transport: { type: 'http', url: 'http://localhost/mcp', fetch: (input, init) => handler(new Request(input, init)) },
  });
  const found = await client.callTool({ name: 'codecall.search', arguments: { queries: ['honey'] } });
  const run = await client.callTool({ name: 'codecall.execute', arguments: { script: "return await callTool('count_hives', {});" } });
  const listed = await client.listTools();
  await client.close();

  expect(JSON.stringify(found.structuredContent)).toContain('count_hives');
  expect(run.structuredContent).toMatchObject({ status: 'ok', result: { hives: 7, honeyKilograms: 96 } });
  expect(listed.tools.map(({ name }) => name)).not.toContain('count_hives');
});

it('shows the code of the server as it is', () => {
  expect(sourceOfServer('script-limits.ts')).toMatchObject({ path: 'mcp/script-limits.ts', code: expect.stringContaining("runtime: 'interpreter'") });
  expect(sourceOfGuide('count-hives.ts')).toMatchObject({ path: 'mcp/tools/count-hives.ts', code: expect.stringContaining('CountHivesTool') });
});
