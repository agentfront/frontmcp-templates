import { describe, expect, it } from 'vitest';

import { countInRedis, formatWait, isSharedChatOn, networkOf, takeMessage, visitorOf, type CountMessage } from '@/lib/chat-limits';

function countInMemory(): CountMessage {
  const counts = new Map<string, number>();
  return async (counters) => {
    const full = counters.findIndex(({ key, max }) => (counts.get(key) ?? 0) >= max);
    if (full === -1) counters.forEach(({ key }) => counts.set(key, (counts.get(key) ?? 0) + 1));
    return full;
  };
}

const START = Date.UTC(2027, 0, 4, 9, 0, 0);
const MINUTE = 60_000;

async function sendMany(count: CountMessage, visitor: string, times: number[]) {
  const answers = [];
  for (const time of times) answers.push(await takeMessage(count, visitor, time));
  return answers;
}

describe('the limits of the shared chat', () => {
  it('stops a visitor at the fifth message of a minute, and says when to come back', async () => {
    const answers = await sendMany(countInMemory(), 'visitor', Array<number>(5).fill(START + 20_000));
    expect(answers.slice(0, 4)).toEqual([undefined, undefined, undefined, undefined]);
    expect(answers[4]).toMatchObject({ label: '4 messages a minute', retryAfterSeconds: 40 });
  });

  it('lets the visitor continue in the next minute, up to 20 in an hour', async () => {
    const times = Array.from({ length: 21 }, (_, index) => START + Math.floor(index / 4) * MINUTE);
    const answers = await sendMany(countInMemory(), 'visitor', times);
    expect(answers.filter(Boolean)).toHaveLength(1);
    expect(answers[20]).toMatchObject({ label: '20 messages an hour' });
  });

  it('stops everyone at 30 messages a minute, however many visitors there are', async () => {
    const count = countInMemory();
    const answers = await Promise.all(Array.from({ length: 31 }, (_, index) => takeMessage(count, `visitor-${index}`, START)));
    expect(answers.filter(Boolean)).toEqual([expect.objectContaining({ scope: 'everyone' })]);
  });

  it('counts for each project alone when two of them share a store', async () => {
    const used: string[] = [];
    const redis = { eval: async (_script: string, keys: string[]) => (used.push(...keys), -1) } as never;
    const counters = [{ key: 'chat:everyone', max: 1, seconds: 60 }];
    for (const project of ['prj_one', 'prj_two', undefined]) await countInRedis(redis, project)(counters);
    expect(used).toEqual(['prj_one:chat:everyone', 'prj_two:chat:everyone', 'chat:everyone']);
  });

  it('counts a whole IPv6 network as one visitor', () => {
    expect(networkOf('2001:db8:1:2:aaaa::1')).toBe(networkOf('2001:db8:1:2:bbbb:1:2:3'));
    expect(networkOf('2001:db8::1')).toBe('2001:db8:0:0');
    expect(networkOf('2001:db8:1:3::1')).not.toBe(networkOf('2001:db8:1:2::1'));
    expect(networkOf('203.0.113.7')).toBe('203.0.113.7');
  });

  it('keeps no readable address', () => {
    const request = new Request('http://localhost', { headers: { 'x-real-ip': '203.0.113.7' } });
    expect(visitorOf(request)).toMatch(/^[0-9a-f]{32}$/);
  });

  it('names the wait in one unit', () => {
    expect([1, 40, 61, 7_200, 90_000].map(formatWait)).toEqual(['1 second', '40 seconds', '2 minutes', '2 hours', '2 days']);
  });

  it('stays off without a store, or without being switched on', () => {
    const store = { KV_REST_API_URL: 'https://store.example' };
    expect(isSharedChatOn({ NODE_ENV: 'test', ...store })).toBe(false);
    expect(isSharedChatOn({ NODE_ENV: 'test', SHARED_CHAT: 'on' })).toBe(false);
    expect(isSharedChatOn({ NODE_ENV: 'test', SHARED_CHAT: 'on', ...store })).toBe(true);
  });
});
