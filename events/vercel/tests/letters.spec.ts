import { expect, it } from 'vitest';

import { POST as receive } from '@/app/api/app/letters/[harbor]/route';
import { createSecret, harborIdOf } from '@/harbor/access';
import { openHarbor } from '@/harbor/harbor';
import { letterSecretOf } from '@/harbor/page-app';

import { signWebhook } from './helpers/sign-webhook';

interface Written {
  id?: string;
  secret?: string;
  /** How long ago it was written. */
  age?: number;
}

const newHarbor = () => harborIdOf(createSecret());

function write(harbor: string, { id = 'msg_1', secret = letterSecretOf(harbor), age }: Written = {}) {
  const body = JSON.stringify({ eventId: 'evt_1', name: 'ship.arrived', timestamp: new Date().toISOString(), data: { ship: 'Juniper', cargo: 'wool', pier: 3 } });
  return { headers: signWebhook({ id, body, secret, age }), body };
}

async function bring(harbor: string, { headers, body }: { headers: Record<string, string>; body: string }) {
  const request = new Request(`https://harbor.example/api/app/letters/${harbor}`, { method: 'POST', headers, body });
  return (await receive(request, { params: Promise.resolve({ harbor }) })).status;
}

const lettersOf = (harbor: string) => openHarbor(harbor)!.letters();

it('keeps a letter with the right seal', async () => {
  const harbor = newHarbor();
  expect(await bring(harbor, write(harbor))).toBe(200);
  expect(await lettersOf(harbor)).toMatchObject([{ id: 'msg_1', data: { ship: 'Juniper', cargo: 'wool' } }]);
});

it('refuses a seal that was made with another secret, also with the one of another harbor', async () => {
  const [harbor, other] = [newHarbor(), newHarbor()];
  expect(await bring(harbor, write(harbor, { secret: letterSecretOf(other) }))).toBe(401);
  expect(await bring(harbor, { ...write(harbor), headers: {} })).toBe(401);
  expect(await lettersOf(harbor)).toEqual([]);
});

it('refuses a letter that somebody changed on the way', async () => {
  const harbor = newHarbor();
  const { headers, body } = write(harbor);
  expect(await bring(harbor, { headers, body: body.replace('wool', 'gold') })).toBe(401);
  expect(await bring(harbor, { headers: { ...headers, 'webhook-id': 'msg_2' }, body })).toBe(401);
  expect(await lettersOf(harbor)).toEqual([]);
});

it('refuses a letter that is more than five minutes old, or from the future', async () => {
  const harbor = newHarbor();
  expect(await bring(harbor, write(harbor, { age: 6 * 60 }))).toBe(401);
  expect(await bring(harbor, write(harbor, { age: -6 * 60 }))).toBe(401);
  expect(await bring(harbor, write(harbor, { age: 4 * 60 }))).toBe(200);
});

it('shows a letter once, when it comes twice and when it comes ten times at once', async () => {
  const harbor = newHarbor();
  const letter = write(harbor);
  expect(await bring(harbor, letter)).toBe(200);
  const answers = await Promise.all(Array.from({ length: 10 }, () => bring(harbor, letter)));
  expect(new Set(answers)).toEqual(new Set([200]));
  expect(await lettersOf(harbor)).toHaveLength(1);
});

it('keeps only the newest 30, newest first', async () => {
  const harbor = newHarbor();
  for (let index = 1; index <= 33; index++) await bring(harbor, write(harbor, { id: `msg_${index}` }));
  const ids = (await lettersOf(harbor)).map(({ id }) => id);
  expect(ids).toHaveLength(30);
  expect([ids[0], ids.at(-1)]).toEqual(['msg_33', 'msg_4']);
});

it('has no inbox at an address that is not the id of a harbor', async () => {
  expect(await bring('main', write('main'))).toBe(404);
});
