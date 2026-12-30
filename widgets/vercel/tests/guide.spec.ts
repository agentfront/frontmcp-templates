import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { createMCPClient } from '@ai-sdk/mcp';
import { App, FrontMcpInstance } from '@frontmcp/sdk';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';

const project = process.cwd();
const copy = mkdtempSync(join(project, '.guide-'));

/** The steps on the page say where the files go. So they are put there, in a copy, and the tool runs from it. */
beforeAll(async () => {
  await mkdir(join(copy, 'mcp/widgets'), { recursive: true });
  await cp(join(project, 'guide/poster.widget.tsx'), join(copy, 'mcp/widgets/poster.widget.tsx'));
  await writeFile(join(copy, 'package.json'), await readFile(join(project, 'package.json')));
  symlinkSync(join(project, 'node_modules'), join(copy, 'node_modules'));
  vi.spyOn(process, 'cwd').mockReturnValue(copy);
});
afterAll(() => {
  vi.restoreAllMocks();
  rmSync(copy, { recursive: true, force: true });
});

it('the widget the page teaches answers and draws what the page says', async () => {
  const { ShowPosterTool } = await import('@/guide/show-poster');

  @App({ id: 'guide', name: 'Guide', tools: [ShowPosterTool] })
  class GuideApp {}

  const handler = await FrontMcpInstance.createFetchHandler({
    info: { name: 'guide', version: '1.0.0' },
    apps: [GuideApp],
    auth: { mode: 'public' },
    http: { entryPath: '/mcp' },
  });
  const client = await createMCPClient({
    transport: { type: 'http', url: 'http://localhost/mcp', fetch: (input, init) => handler(new Request(input, init)) },
  });
  const { structuredContent } = await client.callTool({ name: 'show_poster', arguments: { showId: 'dream' } });
  expect(structuredContent).toEqual({ title: 'A Midsummer Night’s Dream', day: 'Saturday', starts: '7:30 pm', about: expect.any(String) });

  const { contents } = await client.readResource({ uri: 'ui://widget/show_poster.html' });
  expect((contents[0] as { text: string }).text).toContain('Looking for the poster');
  await client.close();
});
