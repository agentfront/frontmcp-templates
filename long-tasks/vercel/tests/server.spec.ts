import { createMCPClient } from '@ai-sdk/mcp';
import { afterEach, expect, it } from 'vitest';

import { connectInProcess, describeTools } from '@/lib/server-tools';
import { handleMcpRequest } from '@/mcp/server';

import { cancelEverything } from './helpers/people';

afterEach(cancelEverything);

it('gives the model four tools, in the order a person needs them', async () => {
  expect((await describeTools()).map(({ name }) => name)).toEqual(['take_picture', 'get_picture', 'answer_question', 'cancel_picture']);
});

it('answers AI apps on an older MCP version too', async () => {
  const client = await createMCPClient({ protocolVersionDiscovery: false, transport: { type: 'http', url: 'http://localhost/mcp', fetch: (input, init) => handleMcpRequest(new Request(input, init)) } });
  const { structuredContent } = await client.callTool({ name: 'take_picture', arguments: { target: 'ring' } });
  expect(structuredContent).toMatchObject({ secondsLeft: 120, summary: 'The telescope takes a picture of the Ring Nebula. It needs about 120 seconds.' });
});

it('sends a widget with everything in it, that asks no other address', async () => {
  const tool = (await describeTools()).find(({ name }) => name === 'get_picture')!;
  const { contents } = await (await connectInProcess()).readResource({ uri: tool.widgetUri! });
  const page = contents[0] as { mimeType: string; text: string };
  expect(page.mimeType).toBe('text/html;profile=mcp-app');
  expect(page.text).toContain('It gets clearer by itself.');
  expect(page.text.length).toBeLessThan(400_000);
  const withoutPolicy = page.text.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '');
  expect(withoutPolicy).not.toMatch(/(src|href)="https?:/);
  expect(withoutPolicy).not.toMatch(/esm\.sh|unpkg|jsdelivr|cdnjs/);
});

it('names every tool that the widget calls as one for pages, or a chat refuses the call', async () => {
  const { tools } = await (await connectInProcess({ showsWidgets: true })).listTools();
  const forPages = tools.filter(({ _meta }) => (_meta?.ui as { visibility?: string[] } | undefined)?.visibility?.includes('app')).map(({ name }) => name);
  expect(forPages.sort()).toEqual(['answer_question', 'cancel_picture', 'watch_picture']);
});
