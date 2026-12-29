import { expect, it } from 'vitest';

import { POST as receive } from '@/app/api/app/letters/[harbour]/route';
import { createSecret, harbourIdOf } from '@/harbour/access';
import { openHarbour } from '@/harbour/harbour';
import { letterSecretOf } from '@/harbour/page-app';

import { signWebhook } from './helpers/sign-webhook';

interface Written {
  id?: string;
  secret?: string;
  /** How long ago it was written. */
  age?: number;
}

const newHarbour = () => harbourIdOf(createSecret());

function write(harbour: string, { id = 'msg_1', secret = letterSecretOf(harbour), age }: Written = {}) {
  const body = JSON.stringify({ eventId: 'evt_1', name: 'ship.arrived', timestamp: new Date().toISOString(), data: { ship: 'Juniper', cargo: 'wool', pier: 3 } });
  return { headers: signWebhook({ id, body, secret, age }), body };
}

async function bring(harbour: string, { headers, body }: { headers: Record<string, string>; body: string }) {
  const request = new Request(`https://harbour.example/api/app/letters/${harbour}`, { method: 'POST', headers, body });
  return (await receive(request, { params: Promise.resolve({ harbour }) })).status;
}

const lettersOf = (harbour: string) => openHarbour(harbour)!.letters();

it('keeps a letter with the right seal', async () => {
  const harbour = newHarbour();
  expect(await bring(harbour, write(harbour))).toBe(200);
  expect(await lettersOf(harbour)).toMatchObject([{ id: 'msg_1', data: { ship: 'Juniper', cargo: 'wool' } }]);
});

it('refuses a seal that was made with another secret, also with the one of another harbour', async () => {
  const [harbour, other] = [newHarbour(), newHarbour()];
  expect(await bring(harbour, write(harbour, { secret: letterSecretOf(other) }))).toBe(401);
  expect(await bring(harbour, { ...write(harbour), headers: {} })).toBe(401);
  expect(await lettersOf(harbour)).toEqual([]);
});

it('refuses a letter that somebody changed on the way', async () => {
  const harbour = newHarbour();
  const { headers, body } = write(harbour);
  expect(await bring(harbour, { headers, body: body.replace('wool', 'gold') })).toBe(401);
  expect(await bring(harbour, { headers: { ...headers, 'webhook-id': 'msg_2' }, body })).toBe(401);
  expect(await lettersOf(harbour)).toEqual([]);
});

it('refuses a letter that is more than five minutes old, or from the future', async () => {
  const harbour = newHarbour();
  expect(await bring(harbour, write(harbour, { age: 6 * 60 }))).toBe(401);
  expect(await bring(harbour, write(harbour, { age: -6 * 60 }))).toBe(401);
  expect(await bring(harbour, write(harbour, { age: 4 * 60 }))).toBe(200);
});

it('shows a letter once, when it comes twice and when it comes ten times at once', async () => {
  const harbour = newHarbour();
  const letter = write(harbour);
  expect(await bring(harbour, letter)).toBe(200);
  const answers = await Promise.all(Array.from({ length: 10 }, () => bring(harbour, letter)));
  expect(new Set(answers)).toEqual(new Set([200]));
  expect(await lettersOf(harbour)).toHaveLength(1);
});

it('keeps only the newest 30, newest first', async () => {
  const harbour = newHarbour();
  for (let index = 1; index <= 33; index++) await bring(harbour, write(harbour, { id: `msg_${index}` }));
  const ids = (await lettersOf(harbour)).map(({ id }) => id);
  expect(ids).toHaveLength(30);
  expect([ids[0], ids.at(-1)]).toEqual(['msg_33', 'msg_4']);
});

it('has no inbox at an address that is not the id of a harbour', async () => {
  expect(await bring('main', write('main'))).toBe(404);
});
