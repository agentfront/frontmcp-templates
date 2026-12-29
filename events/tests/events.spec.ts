import { afterAll, beforeAll, expect, it } from 'vitest';

import { letterSecretOf } from '@/harbor/page-app';
import { publish } from '@/harbor/publish';
import { followRequest } from '@/lib/ai-app';
import { publishSecret } from '@/mcp/server';

import { openSite } from './helpers/site';

let site: Awaited<ReturnType<typeof openSite>>;

beforeAll(async () => {
  site = await openSite(2);
});
afterAll(() => site.close());

async function openHarbor() {
  const browser = site.openBrowser();
  await browser.open();
  return browser;
}

it('tells the person who asked, once, with a signed letter', async () => {
  const person = await openHarbor();
  await person.follow('Aurora');
  const { arrivals } = await person.letIn('Aurora');
  expect(arrivals).toMatchObject([{ ship: 'Aurora', letters: 1 }]);

  const letters = await person.letters();
  expect(letters).toHaveLength(1);
  expect(letters[0]).toMatchObject({ event: 'ship.arrived', data: { ship: 'Aurora', cargo: '40 crates of oranges', pier: 1 } });
  expect(letters[0]!.headers['webhook-signature']).toMatch(/^v1,/);
  expect(letters[0]!.headers['x-mcp-subscription-id']).toBeTruthy();
  expect(letters[0]!.receivedAt - letters[0]!.happenedAt).toBeLessThan(2_000);
});

it('never tells another visitor, also when they asked about the same ship', async () => {
  const [person, stranger] = [await openHarbor(), await openHarbor()];
  await stranger.follow('Aurora');
  await person.follow('Aurora');
  await person.letIn('Aurora');
  expect(await person.letters()).toHaveLength(1);
  expect(await stranger.letters()).toEqual([]);
  expect((await stranger.open()).arrivals).toEqual([]);
});

it('sends nothing about a ship nobody asked about', async () => {
  const person = await openHarbor();
  await person.follow('Aurora');
  const { arrivals } = await person.letIn('Marigold');
  expect(arrivals).toMatchObject([{ ship: 'Marigold', letters: 0 }]);
  expect(await person.letters()).toEqual([]);
});

it('sends nothing any more after the person unsubscribes', async () => {
  const person = await openHarbor();
  await person.follow('Kestrel');
  await person.unfollow('Kestrel');
  expect((await person.letIn('Kestrel')).arrivals).toMatchObject([{ letters: 0 }]);
  expect(await person.letters()).toEqual([]);
});

it('lets a ship in once, also when ten ask at the same moment', async () => {
  const person = await openHarbor();
  await person.follow('Juniper');
  const answers = await Promise.all(Array.from({ length: 10 }, () => person.post('/api/harbor/ships', { ship: 'Juniper' })));
  expect(answers.map(({ status }) => status).sort()).toEqual([200, ...Array(9).fill(409)]);
  expect(await person.letters()).toHaveLength(1);
});

it('gives the AI the ships, and no way to let one in', async () => {
  const person = await openHarbor();
  const { tools } = (await person.ask('tools/list')) as { tools: { name: string }[] };
  expect(tools.map(({ name }) => name).sort()).toEqual(['get_ship', 'list_ships']);
  const { events } = (await person.ask('events/list')) as { events: { name: string; delivery: string[] }[] };
  expect(events).toMatchObject([{ name: 'ship.arrived', delivery: ['webhook'] }]);

  await person.letIn('Aurora');
  const { structuredContent } = (await person.ask('tools/call', { name: 'get_ship', arguments: { ship: 'Aurora' } })) as { structuredContent: object };
  expect(structuredContent).toMatchObject({ ship: 'Aurora', isIn: true, pier: 1 });
});

it.each([
  'http://localhost:6379/',
  'http://127.0.0.1:4372/admin',
  'http://169.254.169.254/latest/meta-data/',
  'https://192.168.1.1/',
  'http://localhost:9999/api/app/letters/x',
])('sends no letter to %s, another program of this computer or network', async (url) => {
  const person = await openHarbor();
  const { inbox, accessToken } = await person.signIn();
  const request = followRequest('Aurora', { accessToken, inbox: { ...inbox, url } });
  await expect(person.ask('events/subscribe', request)).rejects.toThrow('Invalid delivery.url');
});

it('takes an event from a backend that knows the secret, and from nobody else', async () => {
  const person = await openHarbor();
  await person.follow('Old Betty');
  const sub = (await person.signIn()).inbox.url.split('/').at(-1)!;
  const news = { name: 'ship.arrived', data: { ship: 'Old Betty', cargo: 'stories', pier: 5 }, audience: { sub } };
  await expect(publish(site.origin, 'a-guess-that-is-long-enough-0123456789', news)).rejects.toThrow('401');
  expect(await publish(site.origin, publishSecret(), news)).toMatchObject({ matched: 1 });
  expect(await person.letters()).toHaveLength(1);
});

it('asks for no more than ten subscriptions of one person', async () => {
  const person = await openHarbor();
  const { inbox } = await person.signIn();
  const subscribe = (index: number) =>
    person.ask('events/subscribe', { name: 'ship.arrived', arguments: {}, delivery: { mode: 'webhook', url: `${inbox.url}?copy=${index}`, secret: inbox.secret } });
  for (let index = 0; index < 10; index++) await subscribe(index);
  await expect(subscribe(10)).rejects.toThrow();
});

it('seals the letters of each harbor with another secret', () => {
  expect(letterSecretOf('a'.repeat(32))).not.toBe(letterSecretOf('b'.repeat(32)));
});
