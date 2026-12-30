import { afterEach, expect, it, vi } from 'vitest';

import { answerHotelRequest } from '@/app/api/hotel/hotel';

const ask = (method: string, path: string, headers?: HeadersInit) =>
  answerHotelRequest(new Request(`http://localhost/api/hotel/${path}`, { method, headers, body: method === 'POST' ? '{"roomId":"attic","night":"Friday","guest":"Maya"}' : undefined }));

afterEach(() => vi.unstubAllEnvs());

const LOCKED = [
  ['GET', 'guests'],
  ['DELETE', 'bookings/B-204'],
  ['POST', 'bookings'],
] as const;

it.each(LOCKED)('%s %s needs the key, and nobody has it until you set one', async (method, path) => {
  expect((await ask(method, path)).status).toBe(401);
  expect((await ask(method, path, { 'x-api-key': '' })).status).toBe(401);
  vi.stubEnv('API_KEY', 'test-only');
  expect((await ask(method, path, { 'x-api-key': 'wrong' })).status).toBe(401);
  expect((await ask(method, path, { 'x-api-key': 'test-only' })).ok).toBe(true);
});

it('cancelling a booking changes nothing, so the sample stays the same for everyone', async () => {
  vi.stubEnv('API_KEY', 'test-only');
  await ask('DELETE', 'bookings/B-204', { 'x-api-key': 'test-only' });
  expect(await (await ask('GET', 'bookings/B-204')).json()).toMatchObject({ guest: 'Maya' });
});
