import { randomUUID } from 'node:crypto';

import { Redis } from '@upstash/redis';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { BoxOffice, RULES } from '@/theater/box-office';
import { memoryStore } from '@/theater/memory-store';
import { openStore } from '@/theater/open-store';
import { redisStore } from '@/theater/redis-store';
import { findShow } from '@/theater/shows';
import type { Store } from '@/theater/store';

import { serveUpstash } from './helpers/fake-upstash';

/** An empty Redis for tests. Without one, only the memory store runs. */
const { TEST_REDIS_URL, TEST_PORT = '4470' } = process.env;
const upstashPort = Number(TEST_PORT) + 9;
const upstash = { url: `http://localhost:${upstashPort}`, token: 'made-up' };
let closeUpstash: (() => Promise<unknown>) | undefined;

beforeAll(() => {
  if (TEST_REDIS_URL) closeUpstash = serveUpstash(TEST_REDIS_URL, upstashPort).close;
});
afterAll(() => closeUpstash?.());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

const MINUTES = 60_000;
const stores: [string, Store | undefined][] = [
  ['memory', memoryStore],
  ['Redis', TEST_REDIS_URL ? redisStore(new Redis(upstash)) : undefined],
];

describe.each(stores)('seats held in %s', (name, store) => {
  const run = store ? it : it.skip;

  run('holds all of the seats or none', async () => {
    const shelf = randomUUID();
    expect(await store!.hold(shelf, ['A1', 'A2'], 'ONE', MINUTES)).toEqual([]);
    expect(await store!.hold(shelf, ['A2', 'A3'], 'TWO', MINUTES)).toEqual(['A2']);
    expect((await store!.held(shelf)).sort()).toEqual(['A1', 'A2']);
  });

  run('gives a seat to one of fifty people who ask at the same moment', async () => {
    const shelf = randomUUID();
    const answers = await Promise.all(Array.from({ length: 50 }, (_, person) => store!.hold(shelf, ['B1', 'B2'], `P${person}`, MINUTES)));
    expect(answers.filter((taken) => taken.length === 0)).toHaveLength(1);
  });

  run('gives seats back for their code only', async () => {
    const shelf = randomUUID();
    await store!.hold(shelf, ['A1'], 'MINE', MINUTES);
    await store!.hold(shelf, ['A2'], 'YOURS', MINUTES);
    for (const guess of ['', 'YOUR', 'YOURS ', '.*', '%w+', '__proto__']) expect(await store!.release(shelf, guess)).toEqual([]);
    expect(await store!.release(randomUUID(), 'YOURS')).toEqual([]);
    expect(await store!.release(shelf, 'YOURS')).toEqual(['A2']);
    expect(await store!.held(shelf)).toEqual(['A1']);
  });

  run('forgets a hold when its time is over', async () => {
    const shelf = randomUUID();
    await store!.hold(shelf, ['A1'], 'SHORT', 80);
    await new Promise((resolve) => setTimeout(resolve, 40));
    await store!.hold(shelf, ['A2'], 'LONG', MINUTES);
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(await store!.held(shelf)).toEqual(['A2']);
    expect(await store!.release(shelf, 'SHORT')).toEqual([]);
    expect(await store!.hold(shelf, ['A1'], 'NEXT', MINUTES)).toEqual([]);
  });

  run(`keeps one hall apart from the other in ${name}`, async () => {
    const [one, other] = [randomUUID(), randomUUID()];
    await store!.hold(one, ['A1'], 'ONE', MINUTES);
    expect(await store!.held(other)).toEqual([]);
  });
});

describe('the box office', () => {
  const show = findShow('tempest');

  it('holds free seats for some minutes, at its own price', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: Date.UTC(2026, 11, 30, 12) });
    const office = new BoxOffice(randomUUID());
    const outcome = await office.hold(show, ['D6', 'h2', 'D6']);
    expect(outcome).toMatchObject({ kind: 'held', hold: { seats: ['D6', 'H2'], cents: 58_00, until: '2026-12-30T12:05:00.000Z' } });
    expect(await office.freeSeats(show)).not.toContain('D6');
    vi.setSystemTime(Date.now() + RULES.holdMinutes * MINUTES);
    expect(await office.freeSeats(show)).toContain('D6');
  });

  it('gives every hold a code that is hard to guess and easy to read', async () => {
    const codes = await Promise.all(Array.from({ length: 200 }, () => new BoxOffice(randomUUID()).hold(show, ['D6'])));
    const found = codes.map((outcome) => (outcome.kind === 'held' ? outcome.hold.code : ''));
    expect(new Set(found).size).toBe(200);
    for (const code of found) expect(code).toMatch(/^[A-HJ-KMNP-Z2-9]{4}-[A-HJ-KMNP-Z2-9]{4}$/);
  });

  it('holds nothing in a deployment without a store, and still shows what is sold', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(openStore()).toBeUndefined();
    const office = new BoxOffice(randomUUID());
    expect(await office.hold(show, ['D6'])).toEqual({ kind: 'no-store' });
    expect((await office.freeSeats(show)).size).toBe(29);
    vi.stubEnv('MEMORY_STORE', 'on');
    expect(openStore()).toBe(memoryStore);
  });
});
