import { env } from 'cloudflare:workers';
import { afterAll, beforeAll, expect, it } from 'vitest';

import { getKey, refreshKey, register, send, startAddress } from './helpers/ai-app';
import { forgetServer, openSite } from './helpers/site';
import { runObject } from './helpers/workers-runtime';

const settings = env as { HOUSE?: typeof env.HOUSE };
let site: Awaited<ReturnType<typeof openSite>>;
let runtime: Awaited<ReturnType<typeof runObject<NonNullable<typeof env.HOUSE>>>>;

beforeAll(async () => {
  runtime = await runObject('house/house-store.ts', 'HouseStore');
  settings.HOUSE = await runtime.open();
  forgetServer();
  site = await openSite(7);
});
afterAll(async () => {
  site.close();
  settings.HOUSE = undefined;
  forgetServer();
  await runtime.stop();
});

/** The next request comes to a new copy of the Worker, which knows only what is in the store. */
async function goOnElsewhere() {
  await runtime.restart();
  settings.HOUSE = await runtime.open();
  forgetServer();
}

it('every step of a sign-in may land on another copy of the Worker, also after a restart', async () => {
  const { clientId } = await register(site.origin);
  await goOnElsewhere();
  const { path, verifier } = startAddress(site.origin, clientId);
  const browser = site.openBrowser();
  const page = await (await browser.fetch(path)).text();
  await goOnElsewhere();
  const answer = await send(browser, page, { person: 'theo' });
  await goOnElsewhere();
  const key = await getKey(site.origin, clientId, answer, verifier);
  expect(key.access_token).toBeDefined();
  await goOnElsewhere();
  expect((await refreshKey(site.origin, clientId, key.refresh_token!)).access_token).toBeDefined();
});

it('gives a key for a code once, also when two ask at the same moment', async () => {
  const { clientId } = await register(site.origin);
  const { path, verifier } = startAddress(site.origin, clientId);
  const browser = site.openBrowser();
  const answer = await send(browser, await (await browser.fetch(path)).text(), { person: 'mia' });
  const keys = await Promise.all([1, 2, 3, 4].map(() => getKey(site.origin, clientId, answer, verifier)));
  expect(keys.filter(({ access_token }) => access_token)).toHaveLength(1);
});

it('counts the tries of all copies together', async () => {
  const counters = [{ key: 'visitor', max: 5, seconds: 60 }];
  const tries = await Promise.all(Array.from({ length: 12 }, () => settings.HOUSE!.getByName('tries').count(counters)));
  expect(tries.filter((full) => full === -1)).toHaveLength(5);
  await goOnElsewhere();
  expect(await settings.HOUSE!.getByName('tries').count(counters)).toBe(0);
});
