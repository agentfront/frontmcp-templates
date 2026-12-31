import { afterEach, describe, expect, it, vi } from 'vitest';
import { getWorld } from 'workflow/runtime';

import { findLimit } from '@/observatory/limits';

afterEach(() => vi.restoreAllMocks());

const HOUR = 60 * 60 * 1000;
const NOW = Date.UTC(2027, 0, 4, 9);

async function pretend(runs: { minutesAgo: number; status: string }[]) {
  const world = await getWorld();
  const data = runs.map(({ minutesAgo, status }) => ({ status, createdAt: new Date(NOW - minutesAgo * 60_000) }));
  vi.spyOn(world.runs, 'list').mockResolvedValue({ data, cursor: null, hasMore: false } as never);
}
const many = (count: number, run: { minutesAgo: number; status: string }) => Array.from({ length: count }, () => run);

describe('the limits of the telescope', () => {
  it('starts nothing when the setting is 0', async () => {
    vi.resetModules();
    vi.stubEnv('PICTURES_AN_HOUR', '0');
    const { findLimit: findStrictLimit } = await import('@/observatory/limits');
    vi.unstubAllEnvs();
    expect(await findStrictLimit(NOW)).toBe('0 pictures an hour');
  });

  it('lets a picture start on a quiet day', async () => {
    await pretend([...many(9, { minutesAgo: 3, status: 'running' }), ...many(50, { minutesAgo: 70, status: 'completed' })]);
    expect(await findLimit(NOW)).toBeUndefined();
  });

  it('counts the pictures at work, also those that did not begin yet', async () => {
    await pretend([...many(4, { minutesAgo: 0, status: 'pending' }), ...many(6, { minutesAgo: 1, status: 'running' })]);
    expect(await findLimit(NOW)).toBe('10 pictures at the same time');
  });

  it('counts the pictures of the last hour, also cancelled ones', async () => {
    await pretend(many(100, { minutesAgo: 59, status: 'cancelled' }));
    expect(await findLimit(NOW)).toBe('100 pictures an hour');
    expect(await findLimit(NOW + HOUR)).toBeUndefined();
  });

  it('counts on when the engine sends its list in small pages', async () => {
    const world = await getWorld();
    const run = { status: 'completed', createdAt: new Date(NOW - 60_000) };
    const list = vi.spyOn(world.runs, 'list').mockImplementation(async () => ({ data: Array(25).fill(run), cursor: 'next', hasMore: true }) as never);
    expect(await findLimit(NOW)).toBe('100 pictures an hour');
    expect(list).toHaveBeenCalledTimes(4);
  });
});
