import { randomUUID } from 'node:crypto';

import { Redis } from '@upstash/redis';
import { afterAll, describe, expect, it } from 'vitest';

import { memoryStore } from '@/harbor/memory-store';
import { redisStore } from '@/harbor/redis-store';

import { serveUpstash } from './helpers/fake-upstash';

const { TEST_REDIS_URL } = process.env;
const port = Number(process.env.TEST_PORT ?? 4370) + 4;
const upstash = TEST_REDIS_URL ? serveUpstash(TEST_REDIS_URL, port) : undefined;
afterAll(() => upstash?.close());

const stores = [{ name: 'memory', store: memoryStore }];
if (upstash) stores.push({ name: 'Redis', store: redisStore(new Redis({ url: `http://localhost:${port}`, token: 'made-up', automaticDeserialization: false })) });

describe.each(stores)('the store in $name', ({ store }) => {
  it('takes a ship once, and keeps what is written down about it', async () => {
    const harbor = randomUUID();
    const answers = await Promise.all(Array.from({ length: 20 }, () => store.arrive(harbor, 'Aurora', '"first"')));
    expect(answers.filter(Boolean)).toHaveLength(1);
    await store.updateArrival(harbor, 'Aurora', '"told"');
    expect(await store.arrivals(harbor)).toEqual(['"told"']);
    expect(await store.arrivals(randomUUID())).toEqual([]);
    await store.leave(harbor, 'Aurora');
    expect(await store.arrivals(harbor)).toEqual([]);
  });

  it('keeps a letter once, the newest 30, newest first', async () => {
    const harbor = randomUUID();
    const answers = await Promise.all(Array.from({ length: 10 }, () => store.keepLetter(harbor, 'same', 'text 0')));
    expect(answers.filter(Boolean)).toHaveLength(1);
    for (let index = 1; index <= 32; index++) await store.keepLetter(harbor, `letter ${index}`, `text ${index}`);
    const letters = await store.letters(harbor);
    expect(letters).toHaveLength(30);
    expect([letters[0], letters.at(-1)]).toEqual(['text 32', 'text 3']);
    await store.clear(harbor);
    expect(await store.letters(harbor)).toEqual([]);
  });

  it('knows who is signed in, until they sign out', async () => {
    const key = randomUUID();
    expect(await store.hasSession(key)).toBe(false);
    await store.startSession(key, 60);
    expect(await store.hasSession(key)).toBe(true);
    await store.endSession(key);
    expect(await store.hasSession(key)).toBe(false);
  });
});
