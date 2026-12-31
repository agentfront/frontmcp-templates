import { afterEach, describe, expect, it, vi } from 'vitest';
import { getWorld } from 'workflow/runtime';

import { cancelEverything, openApp, runOf, runUntil, skipWaits } from './helpers/people';

afterEach(cancelEverything);

const done = (log: { outcome: string }[]) => log.filter(({ outcome }) => outcome === 'done').length;

describe('a picture from start to end', () => {
  it('starts at once, asks when clouds come, and is ready after 12 exposures', async () => {
    const app = await openApp();
    const startedAt = performance.now();
    const { data, says } = await app.take();
    expect(performance.now() - startedAt).toBeLessThan(1_000);
    expect(data?.pictureId).toMatch(/^[0-9a-f]{32}$/);
    expect(says).toContain('Do not wait for it');

    const cloudy = await runUntil(app, data!.pictureId, ({ status }) => status === 'asking');
    expect(cloudy.exposures).toBe(7);
    expect((await app.get(data!.pictureId)).data?.summary).toBe('Clouds came after 7 of 12 exposures. Wait for a clear sky, or stop with what is there?');

    expect((await app.answer(data!.pictureId, 'wait')).isError).toBe(false);
    const ready = await runUntil(app, data!.pictureId, ({ status }) => status === 'ready');
    expect(ready).toMatchObject({ exposures: 12, summary: 'The picture of the Whirlpool Galaxy is ready, with 12 of 12 exposures.' });
    expect(done(ready.log)).toBe(12);
  });

  it('stops with what is there, when the person says so', async () => {
    const app = await openApp();
    const id = await app.start();
    await runUntil(app, id, ({ status }) => status === 'asking');
    expect((await app.answer(id, 'stop')).data?.summary).toBe('The picture is done, with 7 exposures.');
    expect((await runUntil(app, id, ({ status }) => status === 'ready')).exposures).toBe(7);
  });

  it('ends by itself when nobody answers', async () => {
    const app = await openApp();
    const id = await app.start();
    await runUntil(app, id, ({ status }) => status === 'asking');
    await skipWaits(await runOf(id));
    const { exposures, log } = await runUntil(app, id, ({ status }) => status === 'ready');
    expect(exposures).toBe(7);
    expect(log.at(-1)).toMatchObject({ what: 'question', outcome: 'unanswered' });
    expect((await app.answer(id, 'wait')).isError).toBe(true);
  });

  it('runs a failed step again, and nothing before it', async () => {
    const app = await openApp({ telescope: 'shaky' });
    const id = await app.start();
    const { log } = await runUntil(app, id, ({ exposures }) => exposures === 4);
    expect(log.map(({ number, attempt, outcome }) => [number, attempt, outcome])).toEqual([[1, 1, 'done'], [2, 1, 'done'], [3, 1, 'failed'], [3, 2, 'done'], [4, 1, 'done']]);
  });

  it('can be cancelled, and keeps what was there', async () => {
    const app = await openApp();
    const id = await app.start();
    await runUntil(app, id, ({ exposures }) => exposures === 2);
    expect((await app.cancel(id)).data).toMatchObject({ status: 'cancelled', exposures: 2 });
    expect((await app.cancel(id)).data?.status).toBe('cancelled');
    expect((await app.watch(id)).hasImage).toBe(true);
    await skipWaits(await runOf(id)).catch(() => undefined);
    expect((await app.watch(id)).data?.exposures).toBe(2);
  });
});

it('reads the whole log, also when the engine sends it in small pages', async () => {
  const app = await openApp();
  const id = await app.start();
  await runUntil(app, id, ({ exposures }) => exposures >= 3);
  await app.cancel(id);
  const whole = (await app.watch(id)).data;
  const { events } = await getWorld();
  const list = events.list.bind(events);
  const spy = vi.spyOn(events, 'list').mockImplementation((params) => list({ ...params, pagination: { ...params.pagination, limit: 4 } }));
  expect((await app.watch(id)).data).toEqual(whole);
  expect(spy.mock.calls.length).toBeGreaterThan(2);
  spy.mockRestore();
});

describe('what the model and the page get', () => {
  it('gives the model an image only when it is ready, and the page a new one after each exposure', async () => {
    const app = await openApp();
    const id = await app.start();
    await runUntil(app, id, ({ exposures }) => exposures >= 1);
    const working = await app.get(id);
    expect([working.hasImage, working.data?.pictureId]).toEqual([false, id]);
    const watched = await app.watch(id, 0);
    expect(watched.hasImage).toBe(true);
    expect((await app.watch(id, watched.data!.exposures)).hasImage).toBe(false);
    await runUntil(app, id, ({ status }) => status === 'asking');
    await app.answer(id, 'stop');
    await runUntil(app, id, ({ status }) => status === 'ready');
    const ready = await app.get(id);
    expect(ready.hasImage).toBe(true);
    expect(JSON.stringify(ready.data)).not.toContain('base64');
  });
});
