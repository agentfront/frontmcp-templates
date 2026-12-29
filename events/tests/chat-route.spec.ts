import { NextRequest } from 'next/server';
import { afterEach, expect, it, vi } from 'vitest';

import { POST } from '@/app/api/chat/route';

const evaluate = vi.hoisted(() => vi.fn());
vi.mock('@upstash/redis', () => ({ Redis: { fromEnv: () => ({ eval: evaluate }) } }));

const ask = (cookie = `harbour=${'a'.repeat(43)}`) =>
  POST(
    new NextRequest('https://example.com/api/chat', {
      method: 'POST',
      headers: { cookie, authorization: 'Bearer made-up' },
      body: JSON.stringify({ messages: [{ id: '1', role: 'user', parts: [{ type: 'text', text: 'Hello' }] }] }),
    }),
  );

function switchOn() {
  vi.stubEnv('SHARED_CHAT', 'on');
  vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://example.com');
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it('is off until it is switched on', async () => {
  expect((await ask()).status).toBe(403);
  expect(evaluate).not.toHaveBeenCalled();
});

it('answers nobody while it cannot count, and says what to do', async () => {
  switchOn();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  evaluate.mockRejectedValueOnce(new Error('the store is gone'));
  const response = await ask();
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ message: 'The shared chat is not available right now. Use your own key.' });
});

it('says when a visitor who reached a limit can come back', async () => {
  switchOn();
  evaluate.mockResolvedValueOnce(0);
  const response = await ask();
  expect(response.status).toBe(429);
  expect(Number(response.headers.get('Retry-After'))).toBeGreaterThan(0);
  expect((await response.json()).message).toContain('4 messages a minute');
});

it('answers only a browser that has a harbour, so a question can not end in another one', async () => {
  switchOn();
  expect((await ask('harbour=guessed')).status).toBe(400);
  expect(evaluate).not.toHaveBeenCalled();
});
