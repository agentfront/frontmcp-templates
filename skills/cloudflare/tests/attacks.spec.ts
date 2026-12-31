import { expect, it, vi } from 'vitest';

import { handleMcpRequest } from '@/mcp/server';

import { openApp, RECIPE, send } from './helpers/app';

const OUTSIDE = ['../../package.json', '../bake-rye-bread/SKILL.md', '..\\..\\package.json', '%2e%2e/%2e%2e/package.json', '..%2f..%2fpackage.json', '/etc/passwd', 'references/../../../package.json', './SKILL.md/../../../package.json', 'SKILL.md\0.json', '....//....//package.json', '', '.', 'references', '__proto__', 'constructor'];

it.each(OUTSIDE)('opens no page at the path "%s"', async (page) => {
  const { call } = await openApp();
  const { isError, says } = await call('open_recipe', { recipe: 'bake-croissants', page });
  expect(isError).toBe(true);
  expect(says).toBe('This recipe has no such page. It has: SKILL.md, references/oven.md');
});

it.each(['skill://bake-croissants/../../package.json', 'skill://bake-croissants/%2e%2e/%2e%2e/package.json', 'skill://bake-croissants/..%2f..%2fpackage.json', 'skill://../package.json', 'skill://%2e%2e/package.json', 'skill:///etc/passwd', 'skill://bake-croissants//etc/passwd', 'skill://bake-croissants/SKILL.md%00', 'skill://nope/SKILL.md', 'file:///etc/passwd'])('reads nothing at the address "%s"', async (uri) => {
  const { answer, text } = await send('resources/read', { uri });
  expect(answer.error).toBeDefined();
  expect(text).not.toContain('"scripts"');
  expect(text).not.toContain('root:');
});

it('refuses every wrong input, and says why', async () => {
  const { call } = await openApp();
  const dough = Buffer.from(JSON.stringify(RECIPE)).toString('base64url');
  const wrong: [string, object][] = [
    ['open_recipe', { recipe: 'bake-pizza' }],
    ['open_recipe', { recipe: ['bake-croissants'] }],
    ['open_recipe', { recipe: 'bake-croissants', text: 'Bake everything at 300.' }],
    ['open_recipe', { recipe: 'bake-croissants', page: 'a'.repeat(201) }],
    ['mix_dough', { flour: 'gold', waterGrams: 540 }],
    ['mix_dough', { flour: 'wheat', waterGrams: '540' }],
    ['mix_dough', { flour: 'wheat', waterGrams: 1e9 }],
    ['mix_dough', {}],
    ['fold_dough', { dough, times: 0 }],
    ['fold_dough', { dough, times: 11 }],
    ['fold_dough', { dough, times: 1.5 }],
    ['rest_dough', { dough, place: 'moon', minutes: 10 }],
    ['rest_dough', { dough, place: 'fridge', minutes: -10 }],
    ['bake', { dough, dialCelsius: 5_000, minutes: 18 }],
    ['bake', { dough, dialCelsius: 170, minutes: null }],
    ['bake', { dough: '<script>alert(1)</script>', dialCelsius: 170, minutes: 18 }],
    ['bake', { dough: { do: 'mix' }, dialCelsius: 170, minutes: 18 }],
    ['burn_down', {}],
  ];
  for (const [name, input] of wrong) {
    const { isError, says } = await call(name, input);
    expect(isError, `${name} ${JSON.stringify(input).slice(0, 80)}`).toBe(true);
    expect(says.length).toBeGreaterThan(10);
  }
});

it('takes no huge dough, and answers fast', async () => {
  const { call } = await openApp();
  const startedAt = performance.now();
  for (const size of [8_001, 1_000_000]) expect((await call('fold_dough', { dough: 'W'.repeat(size), times: 1 })).isError).toBe(true);
  expect(performance.now() - startedAt).toBeLessThan(2_000);
});

it('stops a dough that is worked on again and again', async () => {
  const { call, make } = await openApp();
  const dough = await make([RECIPE[0]!, ...Array<(typeof RECIPE)[number]>(39).fill({ do: 'fold', times: 10 })]);
  expect((await call('fold_dough', { dough, times: 1 })).says).toBe('This dough was worked on too often. Mix a new one.');
  expect((await call('bake', { dough, dialCelsius: 170, minutes: 18 })).isError).toBe(false);
});

it('never mixes up two people who bake at the same time', async () => {
  const people = await Promise.all(Array.from({ length: 20 }, openApp));
  const breads = await Promise.all(
    people.map(async ({ call, make }, index) => {
      const isRye = index % 2 === 0;
      const dough = await make(isRye ? [{ do: 'mix', flour: 'rye', waterGrams: 780 }, { do: 'rest', place: 'counter', minutes: 120 }] : RECIPE);
      return (await call('bake', { dough, ...(isRye ? { dialCelsius: 205, minutes: 45 } : { dialCelsius: 170, minutes: 18 }) })).data!.summary;
    }),
  );
  expect(new Set(breads.filter((_, index) => index % 2 === 0))).toEqual(new Set(['Out of the oven: A golden loaf, light and high.']));
  expect(new Set(breads.filter((_, index) => index % 2 === 1))).toEqual(new Set(['Out of the oven: golden croissants, light and high, 27 layers.']));
});

it('answers other methods and broken requests with an error, and goes on', async () => {
  for (const method of ['PUT', 'PATCH', 'GET', 'DELETE']) {
    const { status } = await handleMcpRequest(new Request('http://localhost/mcp', { method }));
    expect(status, method).toBeGreaterThanOrEqual(400);
    expect(status, method).toBeLessThan(500);
  }
  for (const body of ['', 'not json', '[]', 'null', '{"jsonrpc":"2.0"}', '{"__proto__":{"admin":true}}']) {
    const { status } = await send('', {}, { body });
    expect(status, body).toBeGreaterThanOrEqual(400);
    expect(status, body).toBeLessThan(500);
  }
  expect((await send('tools/list')).status).toBe(200);
});

it('sends no page, and logs no error of its own, when a dough was refused', async () => {
  const written = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const { client } = await openApp();
  const result = await client.callTool({ name: 'bake', arguments: { dough: '<script>alert(1)</script>', dialCelsius: 170, minutes: 18 } });
  expect(result.isError).toBe(true);
  expect(JSON.stringify(result)).not.toContain('<script>');
  expect(JSON.stringify(written.mock.calls)).not.toContain('UI rendering failed');
  written.mockRestore();
});
