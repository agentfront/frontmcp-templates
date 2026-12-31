import { randomUUID } from 'node:crypto';

import { env } from 'cloudflare:workers';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { memoryStore } from '@/harbor/memory-store';
import { objectStore } from '@/harbor/open-store';

import { forgetServer, openSite } from './helpers/site';
import { runObject } from './helpers/workers-runtime';

type Bindings = { -readonly [name in keyof typeof env]-?: NonNullable<(typeof env)[name]> };

const harbors = await runObject<Bindings['HARBORS']>('harbor/harbor-store.ts', 'HarborStore');
const server = await runObject<Bindings['SERVER']>('harbor/server-store.ts', 'ServerStore');
afterAll(async () => {
  await harbors.stop();
  await server.stop();
});

describe.each([
  ['memory', memoryStore],
  ['a Durable Object', objectStore(await harbors.open())],
])('the store in %s', (_name, store) => {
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
    expect(await store.keepLetter(harbor, 'letter 32', 'again')).toBe(true);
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

describe('many copies of the Worker', () => {
  const bindings = env as Partial<Bindings>;
  let site: Awaited<ReturnType<typeof openSite>>;

  /** The next request comes to a new copy of the Worker, which knows only what is in the stores. */
  async function goOnElsewhere() {
    await harbors.restart();
    await server.restart();
    Object.assign(bindings, { HARBORS: await harbors.open(), SERVER: await server.open() });
    forgetServer();
  }

  beforeAll(async () => {
    await goOnElsewhere();
    site = await openSite(4);
  });
  afterAll(() => {
    site.close();
    Object.assign(bindings, { HARBORS: undefined, SERVER: undefined });
    forgetServer();
  });

  it('one takes the question, and another one sends the letter, also after a restart', async () => {
    const person = site.openBrowser();
    await person.open();
    await person.follow('Aurora');
    await goOnElsewhere();
    expect((await person.letIn('Aurora')).arrivals).toMatchObject([{ ship: 'Aurora', letters: 1 }]);
    expect(await person.letters()).toHaveLength(1);
    await goOnElsewhere();
    expect(await person.letters()).toMatchObject([{ event: 'ship.arrived', data: { ship: 'Aurora' } }]);
    await expect(person.letIn('Aurora')).rejects.toThrow('409');
  });

  it('let a ship in once, also when ten ask at the same moment', async () => {
    const person = site.openBrowser();
    await person.open();
    await person.follow('Juniper');
    const answers = await Promise.all(Array.from({ length: 10 }, () => person.post('/api/harbor/ships', { ship: 'Juniper' })));
    expect(answers.map(({ status }) => status).sort()).toEqual([200, ...Array(9).fill(409)]);
    expect(await person.letters()).toHaveLength(1);
  });

  it('count the tries together', async () => {
    const counters = [{ key: 'visitor', max: 5, seconds: 60 }];
    const tries = await Promise.all(Array.from({ length: 12 }, () => bindings.HARBORS!.getByName('tries').count(counters)));
    expect(tries.filter((full) => full === -1)).toHaveLength(5);
    await goOnElsewhere();
    expect(await bindings.HARBORS!.getByName('tries').count(counters)).toBe(0);
  });
});
