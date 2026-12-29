import { simulateReadableStream } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { NextRequest } from 'next/server';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';

import { POST } from '@/app/api/chat/route';

import { openSite } from './helpers/site';

const USAGE = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};

/** A made-up model: it looks the Juniper up, follows her, and answers. */
const steps = [
  { type: 'tool-call', toolCallId: '1', toolName: 'get_ship', input: '{"ship":"Juniper"}' },
  { type: 'tool-call', toolCallId: '2', toolName: 'follow_ship', input: '{"ship":"Juniper"}' },
  { type: 'text-delta', id: 'text', delta: 'I will tell you.' },
] as const;
const model = vi.hoisted(() => ({ current: undefined as unknown }));

vi.mock('@/lib/chat-limits', async (original) => ({ ...(await original<object>()), isSharedChatOn: () => true, takeMessage: async () => undefined }));
vi.mock('@/lib/assistant', async (original) => {
  const real = await original<typeof import('@/lib/assistant')>();
  return { ...real, createAssistant: (_model: string, ...rest: [never, never]) => real.createAssistant(model.current as never, ...rest) };
});

let site: Awaited<ReturnType<typeof openSite>>;
beforeAll(async () => {
  site = await openSite(5);
});
afterAll(() => site.close());

it('the shared chat uses the tools and subscribes as the person who asks', async () => {
  let turn = 0;
  model.current = new MockLanguageModelV4({
    doStream: async () => {
      const step = steps[turn++]!;
      const isText = step.type === 'text-delta';
      const content = isText ? [{ type: 'text-start' as const, id: 'text' }, step, { type: 'text-end' as const, id: 'text' }] : [step];
      return { stream: simulateReadableStream({ chunks: [...content, { type: 'finish', finishReason: { unified: isText ? 'stop' : 'tool-calls', raw: undefined }, usage: USAGE }] }) };
    },
  });
  const [person, stranger] = [site.openBrowser(), site.openBrowser()];
  await person.open();
  await stranger.open();
  const { accessToken } = await person.signIn();
  const headers = { host: new URL(site.origin).host, cookie: `harbour=${person.cookies.get('harbour')}`, authorization: `Bearer ${accessToken}` };
  const body = JSON.stringify({ messages: [{ id: '1', role: 'user', parts: [{ type: 'text', text: 'Tell me when the Juniper comes in.' }] }] });
  const answer = await (await POST(new NextRequest(`${site.origin}/api/chat`, { method: 'POST', headers, body }))).text();
  expect(answer).toContain('I will tell you.');
  expect(answer).toContain('"isIn":false');

  expect((await person.letIn('Juniper')).arrivals).toMatchObject([{ letters: 1 }]);
  expect(await person.letters()).toMatchObject([{ data: { ship: 'Juniper' } }]);
  expect((await stranger.letIn('Juniper')).arrivals).toMatchObject([{ letters: 0 }]);
});
