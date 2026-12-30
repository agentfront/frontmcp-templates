import { afterEach, describe, expect, it, vi } from 'vitest';
import { getHookByToken, resumeWebhook } from 'workflow/api';
import { getWorld } from 'workflow/runtime';

import { LIMITS } from '@/observatory/limits';
import { keyOf } from '@/observatory/pictures';

import { cancelEverything, openApp, runOf, runUntil } from './helpers/people';

afterEach(cancelEverything);

const NOBODY = 'a'.repeat(32);

describe('the id is the only key', () => {
  it('says the same about a wrong id, whatever one tries to do with it', async () => {
    const app = await openApp();
    await app.start();
    const answers = await Promise.all([app.get(NOBODY), app.watch(NOBODY), app.answer(NOBODY, 'stop'), app.cancel(NOBODY)]);
    for (const answer of answers) {
      expect(answer.isError).toBe(true);
      expect(answer.says).toBe('There is no picture with this id. A finished picture is kept for a day.');
    }
  });

  it('does not accept the ids of the engine, a part of an id, or anything else', async () => {
    const app = await openApp();
    const id = await app.start();
    const { runId, token, hookId } = await getHookByToken(keyOf(id));
    const guesses = [runId, token, hookId, token.slice('picture:'.length), id.slice(0, 31), `${id} `, `${id}\n`, id.toUpperCase(), `picture:${id}`, '', '*', '%', '../', '__proto__', null, 1, [id], { $ne: '' }];
    for (const guess of guesses) {
      if (guess === id) continue;
      for (const answer of [await app.get(guess), await app.watch(guess), await app.cancel(guess), await app.answer(guess, 'stop')]) expect(answer.isError).toBe(true);
    }
    expect((await app.watch(id)).data?.status).toBe('working');
  });

  it('never tells a run, a token or another id', async () => {
    const [mine, theirs] = await Promise.all([openApp(), openApp()]);
    const [id, other] = await Promise.all([mine.start(), theirs.start()]);
    await runUntil(mine, id, ({ status }) => status === 'asking');
    const heard = JSON.stringify([await mine.get(id), await mine.watch(id), await mine.answer(id, 'wait'), await mine.cancel(id), (await mine.client.listTools()).tools]);
    for (const secret of [await runOf(id), await runOf(other), other, 'wrun_', 'hook_', 'picture:', 'clouds:']) expect(heard).not.toContain(secret);
  });

  it('keeps no id where the owner of the server can read it', async () => {
    const app = await openApp();
    const id = await app.start();
    const { runs, events } = await getWorld();
    const runId = await runOf(id);
    expect(JSON.stringify([await runs.get(runId), await events.list({ runId }), await getHookByToken(keyOf(id))])).not.toContain(id);
  });

  it('is not open to the public address for webhooks', async () => {
    const app = await openApp();
    const id = await app.start();
    await runUntil(app, id, ({ status }) => status === 'asking');
    for (const token of [id, keyOf(id), keyOf(id).replace('picture:', 'clouds:')]) await expect(resumeWebhook(token, new Request('http://localhost', { method: 'POST', body: '"stop"' }))).rejects.toThrow();
    expect((await app.watch(id)).data?.status).toBe('asking');
  });
});

describe('a question', () => {
  it('counts one answer, however many arrive at the same moment', async () => {
    const app = await openApp();
    const id = await app.start();
    await runUntil(app, id, ({ status }) => status === 'asking');
    await Promise.all(Array.from({ length: 20 }, () => app.answer(id, 'wait')));
    const ready = await runUntil(app, id, ({ status }) => status === 'ready');
    expect(ready.exposures).toBe(12);
    expect(ready.log.filter(({ what }) => what === 'question')).toHaveLength(1);
  });

  it('tells the truth to both, when two people answer differently at the same moment', async () => {
    const app = await openApp();
    const id = await app.start();
    await runUntil(app, id, ({ status }) => status === 'asking');
    const [wait, stop] = await Promise.all([app.answer(id, 'wait'), app.answer(id, 'stop')]);
    expect([wait.isError, stop.isError].sort()).toEqual([false, true]);
    const [winner, loser] = wait.isError ? ['stop', wait] : ['wait', stop];
    expect(loser.says).toMatch(new RegExp(`Another answer came first, and it was: ${winner}|asks nothing right now`));
    const { exposures } = await runUntil(app, id, ({ status }) => status === 'ready');
    expect(exposures).toBe(winner === 'wait' ? 12 : 7);
  });

  it('hears of an answer and a cancel at the same moment, and says what is true', async () => {
    const app = await openApp();
    const id = await app.start();
    await runUntil(app, id, ({ status }) => status === 'asking');
    const [, cancelled] = await Promise.all([app.answer(id, 'wait'), app.cancel(id)]);
    expect(cancelled.isError).toBe(false);
    const { status, exposures } = (await app.watch(id)).data!;
    expect([status, exposures]).toEqual(['cancelled', 7]);
  });

  it('refuses an answer that is early, late or made up', async () => {
    const app = await openApp();
    const id = await app.start();
    expect((await app.answer(id, 'stop')).says).toContain('asks nothing right now');
    await runUntil(app, id, ({ status }) => status === 'asking');
    for (const wrong of ['yes', 'WAIT', '', null, true, { wait: 1 }, 'stop; cancel']) expect((await app.answer(id, wrong)).isError).toBe(true);
    await app.answer(id, 'stop');
    await runUntil(app, id, ({ status }) => status === 'ready');
    const late = await app.answer(id, 'wait');
    expect([late.isError, late.says.includes('asks nothing right now')]).toEqual([true, true]);
    expect((await app.watch(id)).data?.exposures).toBe(7);
  });
});

describe('starting', () => {
  it('takes no other input than the target', async () => {
    const app = await openApp();
    for (const extra of [{ exposures: 9_999 }, { secondsBetween: 0 }, { seed: 1 }, { pictureId: NOBODY }, { questionToken: 'x' }, { failsAt: 1 }]) {
      const answer = await app.take(extra);
      expect(answer.isError).toBe(true);
      expect(answer.says).toContain(`Unknown arguments: '${Object.keys(extra)[0]}'`);
    }
    for (const target of ['moon', '__proto__', 'constructor', '', null, ['ring']]) expect((await app.take({ target })).isError).toBe(true);
  });

  it('never has more pictures at work than the limit, even when 40 people ask at once', async () => {
    const apps = await Promise.all(Array.from({ length: 40 }, () => openApp()));
    const answers = await Promise.all(apps.map((app) => app.take()));
    const started = answers.filter(({ isError }) => !isError);
    expect(started).toHaveLength(LIMITS.atWork);
    expect(answers.find(({ isError }) => isError)?.says).toContain('No picture was started. The telescope takes 10 pictures at the same time.');
    await apps[0]!.cancel(started[0]!.data!.pictureId);
    expect((await apps[1]!.take()).isError).toBe(false);
  });

  it('refuses a setting that would switch the limit off without a word', async () => {
    for (const [setting, isFine] of [['', true], ['0', true], ['100', true], ['101', false], ['5000', false], ['many', false], ['-1', false], ['1.5', false], ['NaN', false], ['Infinity', false]] as const) {
      vi.resetModules();
      vi.stubEnv('PICTURES_AN_HOUR', setting);
      const loading = import('@/observatory/limits');
      if (isFine) await expect(loading).resolves.toBeDefined();
      else await expect(loading).rejects.toThrow('must be a whole number from 0 to 100');
    }
    vi.unstubAllEnvs();
  });

  it('stops one address that asks again and again', async () => {
    const app = await openApp({ address: '198.51.100.7' });
    let refused;
    for (let count = 0; count < 25 && !refused; count++) {
      const answer = await app.take().catch((error: Error) => ({ isError: true, says: error.message, data: undefined }));
      if (answer.isError) refused = { count, says: answer.says };
      else await app.cancel(answer.data!.pictureId);
    }
    expect(refused?.count).toBe(20);
    expect((await (await openApp()).take()).isError).toBe(false);
  });

  it('does not let a visitor choose any other telescope', async () => {
    for (const telescope of ['', 'huge', '__proto__', 'constructor', 'quick,shaky']) {
      const app = await openApp({ telescope });
      const { data } = await app.take();
      expect(data?.secondsLeft).toBe(120);
      await app.cancel(data!.pictureId);
    }
  });
});

describe('the page-only tool', () => {
  it('is hidden from a model, and from an app without widgets', async () => {
    const app = await openApp();
    const tool = (await app.client.listTools()).tools.find(({ name }) => name === 'watch_picture');
    expect(tool?._meta).toMatchObject({ ui: { visibility: ['app'] } });
    const plain = await openApp({ showsWidgets: false });
    expect((await plain.client.listTools()).tools.map(({ name }) => name).sort()).toEqual(['answer_question', 'cancel_picture', 'get_picture', 'take_picture']);
    await expect(plain.watch(NOBODY)).rejects.toThrow('not found');
  });
});

it('says nothing about its insides when the engine is down, and goes on afterwards', async () => {
  const app = await openApp();
  const id = await app.start();
  const world = await getWorld();
  vi.stubEnv('NODE_ENV', 'production');
  vi.spyOn(world.events, 'list').mockRejectedValueOnce(new Error('secret-host.internal refused'));
  const answer = await app.watch(id).catch((error: Error) => ({ isError: true, says: error.message }));
  expect(answer.isError).toBe(true);
  expect(answer.says).not.toContain('secret-host');
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  expect((await app.watch(id)).isError).toBe(false);
});
