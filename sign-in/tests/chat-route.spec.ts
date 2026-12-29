import { simulateReadableStream } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { NextRequest } from 'next/server';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';

import { POST } from '@/app/api/chat/route';

import { openSite, type Browser } from './helpers/site';

const evaluate = vi.hoisted(() => vi.fn());
const model = vi.hoisted(() => ({ current: undefined as unknown }));
vi.mock('@upstash/redis', () => ({ Redis: { fromEnv: () => ({ eval: evaluate }) } }));
vi.mock('@/lib/assistant', async (original) => {
  const real = await original<typeof import('@/lib/assistant')>();
  return { ...real, createAssistant: (_model: string, tools: never) => real.createAssistant(model.current as never, tools) };
});

const USAGE = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};

/** A made-up model that asks for the mail, and then answers. */
function answerOnce() {
  let turn = 0;
  const steps = [{ type: 'tool-call', toolCallId: '1', toolName: 'get_my_mail', input: '{}' }, { type: 'text-delta', id: 'text', delta: 'You have mail.' }] as const;
  model.current = new MockLanguageModelV4({
    doStream: async () => {
      const step = steps[turn++]!;
      const isText = step.type === 'text-delta';
      const content = isText ? [{ type: 'text-start' as const, id: 'text' }, step, { type: 'text-end' as const, id: 'text' }] : [step];
      return { stream: simulateReadableStream({ chunks: [...content, { type: 'finish', finishReason: { unified: isText ? 'stop' : 'tool-calls', raw: undefined }, usage: USAGE }] }) };
    },
  });
}

let site: Awaited<ReturnType<typeof openSite>>;
let browser: Browser;

beforeAll(async () => {
  site = await openSite(7);
  browser = site.openBrowser();
  await browser.signInAs('mia');
});
afterAll(() => site.close());

beforeEach(() => {
  vi.stubEnv('SHARED_CHAT', 'on');
  vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://example.com');
  evaluate.mockReset().mockResolvedValue(-1);
});
afterEach(() => vi.unstubAllEnvs());

function ask(person = 'mia', { origin = site.origin, cookies = browser.cookiesOf() }: { origin?: string; cookies?: Map<string, string> } = {}) {
  const cookie = [...cookies].map((pair) => pair.join('=')).join('; ');
  const body = JSON.stringify({ messages: [{ id: '1', role: 'user', parts: [{ type: 'text', text: 'Any mail?' }] }] });
  return POST(new NextRequest(`${site.origin}/api/chat`, { method: 'POST', headers: { cookie, origin, 'x-ask-as': person }, body }));
}

it('answers as the person whose key this browser holds', async () => {
  answerOnce();
  const answer = await (await ask()).text();
  expect(answer).toContain('You have mail.');
  expect(answer).toContain('Aunt Rosa');
});

it('answers for nobody else, whatever the request says', async () => {
  expect((await ask('olive')).status).toBe(401);
  expect((await ask('me')).status).toBe(401);
  expect((await ask('mia', { cookies: new Map([['house-key-mia', 'made-up']]) })).status).toBe(401);
  expect((await ask('mia', { origin: 'https://evil.example' })).status).toBe(403);
  expect(evaluate).not.toHaveBeenCalled();
});

it('is off until it is switched on', async () => {
  vi.stubEnv('SHARED_CHAT', '');
  expect((await ask()).status).toBe(403);
});

it('answers nobody while it cannot count, and says what to do', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  evaluate.mockRejectedValueOnce(new Error('the store is gone'));
  const response = await ask();
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ message: 'The shared chat is not available right now. Use your own key.' });
  log.mockRestore();
});

it('says when a visitor who reached a limit can come back', async () => {
  evaluate.mockResolvedValueOnce(0);
  const response = await ask();
  expect(response.status).toBe(429);
  expect(Number(response.headers.get('Retry-After'))).toBeGreaterThan(0);
  expect((await response.json()).message).toContain('4 messages a minute');
});
