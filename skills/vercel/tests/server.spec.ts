import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { createMCPClient } from '@ai-sdk/mcp';
import { expect, it } from 'vitest';

import type { ListedSkill } from '@/lib/skills';
import { connectInProcess, describeTools } from '@/lib/server-tools';
import { handleMcpRequest } from '@/mcp/server';

import { openApp, RECIPE, send } from './helpers/app';

const fileOf = (uri: string) => readFileSync(`skills/${uri.slice('skill://'.length)}`);

it('gives the model five tools, the recipe first', async () => {
  const tools = await describeTools();
  expect(tools.map(({ name }) => name)).toEqual(['open_recipe', 'mix_dough', 'fold_dough', 'rest_dough', 'bake']);
  expect(tools[0]!.description).toContain('- bake-croissants: How this bakery makes croissants');
});

it('lists every file of every recipe with its digest and size', async () => {
  const { skills } = (await send('skills/list')).answer.result as unknown as { skills: ListedSkill[] };
  const files = skills.flatMap(({ resources }) => resources);
  expect(files.map(({ uri }) => uri).sort()).toEqual(['skill://bake-croissants/SKILL.md', 'skill://bake-croissants/references/oven.md', 'skill://bake-rye-bread/SKILL.md']);
  for (const { uri, digest, size } of files) {
    expect(digest).toBe(`sha256:${createHash('sha256').update(fileOf(uri)).digest('hex')}`);
    expect(size).toBe(fileOf(uri).length);
  }
});

it('gives the same recipe at its address and through the tool', async () => {
  const { client, call } = await openApp();
  expect(client.instructions).toContain('2 skills');
  for (const page of ['SKILL.md', 'references/oven.md']) {
    const { contents } = await client.readResource({ uri: `skill://bake-croissants/${page}` });
    const { data } = await call('open_recipe', { recipe: 'bake-croissants', page });
    expect(data!.text).toBe((contents[0] as { text: string }).text);
    expect(data!.text).toBe(fileOf(`skill://bake-croissants/${page}`).toString());
  }
  expect((await call('open_recipe', { recipe: 'bake-rye-bread' })).data!.text).toContain('# Rye bread');
});

it('bakes over many calls, and keeps nothing in between', async () => {
  const { call, make } = await openApp();
  const { data } = await call('bake', { dough: await make(RECIPE), dialCelsius: 170, minutes: 18 });
  expect(data).toMatchObject({ summary: 'Out of the oven: golden croissants, light and high, 27 layers.' });
});

it('answers AI apps on an older MCP version too', async () => {
  const client = await createMCPClient({ protocolVersionDiscovery: false, transport: { type: 'http', url: 'http://localhost/mcp', fetch: (input, init) => handleMcpRequest(new Request(input, init)) } });
  const { structuredContent } = await client.callTool({ name: 'mix_dough', arguments: { flour: 'rye', waterGrams: 780 } });
  expect(structuredContent).toMatchObject({ summary: 'The dough: no layers yet, the butter is soft, 0 minutes risen.' });
});

it('shows the bread as a page that loads nothing from another address', async () => {
  const { client, make } = await openApp();
  const uri = (await describeTools()).find(({ name }) => name === 'bake')!.widgetUri!;
  const { contents } = await (await connectInProcess()).readResource({ uri });
  const outer = contents[0] as { mimeType: string; text: string };
  expect(outer.mimeType).toBe('text/html;profile=mcp-app');
  const result = await client.callTool({ name: 'bake', arguments: { dough: await make(RECIPE), dialCelsius: 170, minutes: 18 } });
  const page = (result._meta as Record<string, string>)['ui/html']!;
  expect(page).toContain('<p>Out of the oven: golden croissants, light and high, 27 layers.</p>');
  for (const html of [outer.text, page]) expect(html).not.toMatch(/(src|href)="https?:/);
  // The model reads the answer without the page
  expect(JSON.stringify(result.content)).not.toContain('<svg');
});
