import { randomUUID } from 'node:crypto';

import { env } from 'cloudflare:workers';
import { describe, expect, it, vi } from 'vitest';

import './helpers/engine';

const MINUTE = 60_000;
const NOW = Date.UTC(2027, 0, 4, 9);

/** A counter that nobody used yet, and pictures that started in it. */
async function pretend(...runs: { count: number; minutesAgo: number; isOver?: boolean }[]) {
  const counter = env.STARTS.getByName(randomUUID());
  for (const { count, minutesAgo, isOver } of runs) {
    for (let index = 0; index < count; index++) {
      const key = randomUUID();
      expect(await counter.enter(key, NOW - minutesAgo * MINUTE)).toBeNull();
      if (isOver) await counter.leave(key);
    }
  }
  return counter;
}

describe('the limits of the telescope', () => {
  it('starts nothing when the setting is 0', async () => {
    vi.resetModules();
    vi.stubEnv('PICTURES_AN_HOUR', '0');
    const { findLimit } = await import('@/observatory/limits');
    vi.unstubAllEnvs();
    expect(findLimit({ ofThisHour: 0, atWork: 0 })).toBe('0 pictures an hour');
  });

  it('lets a picture start on a quiet day', async () => {
    const counter = await pretend({ count: 50, minutesAgo: 70, isOver: true }, { count: 9, minutesAgo: 3 });
    expect(await counter.enter('one more', NOW)).toBeNull();
  });

  it('counts the pictures at work', async () => {
    const counter = await pretend({ count: 10, minutesAgo: 1 });
    expect(await counter.enter('one more', NOW)).toBe('10 pictures at the same time');
  });

  it('counts the pictures of the last hour, also those that are over', async () => {
    const counter = await pretend({ count: 100, minutesAgo: 59, isOver: true });
    expect(await counter.enter('one more', NOW)).toBe('100 pictures an hour');
    expect(await counter.enter('one more', NOW + 60 * MINUTE)).toBeNull();
  });

  it('gives the last place to one of many who ask at the same moment', async () => {
    const counter = await pretend({ count: 9, minutesAgo: 1 });
    const answers = await Promise.all(Array.from({ length: 20 }, () => counter.enter(randomUUID(), NOW)));
    expect(answers.filter((limit) => limit === null)).toHaveLength(1);
  });
});
