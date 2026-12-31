import { randomUUID } from 'node:crypto';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { handleMcpRequest } from '@/mcp/server';
import { playTrick, TRICKS } from '@/lib/tricks';

import { openApp } from './helpers/people';

afterEach(() => vi.unstubAllEnvs());

describe('a page that lies', () => {
  it('can not send a price, a time or a code', async () => {
    const app = await openApp();
    for (const extra of [{ price: 1 }, { cents: 1 }, { until: '2999-01-01' }, { code: 'MINE-MINE' }, { hall: 'main' }, { mostSeats: 80 }]) {
      const answer = await app.hold(['D6'], extra);
      expect(answer.isError).toBe(true);
      expect(answer.says).toContain(`Unknown arguments: '${Object.keys(extra)[0]}'`);
    }
    expect((await app.show()).data?.rows[3]).toBe('xx.xx..xxx');
  });

  it('can not get a sold seat, or a seat of a show or a hall that does not exist', async () => {
    const app = await openApp();
    expect((await app.hold(['D6', 'D1'])).data).toMatchObject({ summary: 'Nothing is held. D1 is taken.' });
    expect((await app.hold(['Z99'])).says).toContain('not in this hall');
    for (const showId of ['macbeth', 'tempest:hamlet', '../main', '', null, ['tempest']]) expect((await app.hold(['D6'], { showId })).isError).toBe(true);
    expect((await app.show()).data?.rows[3]?.[5]).toBe('.');
  });

  it('can not hold more than the rule says', async () => {
    const app = await openApp();
    const free = ['A3', 'A9', 'B5', 'B6', 'C1', 'C8', 'D3'];
    for (const seats of [[], free, Array(500).fill('D6'), Array.from({ length: 500 }, (_, index) => `A${index}`)]) {
      const answer = await app.hold(seats);
      expect(answer.isError).toBe(true);
      expect(answer.says).toContain('Pick 1 to 6 seats');
    }
    expect((await app.hold(free.slice(0, 6))).data?.hold?.seats).toHaveLength(6);
  });

  it('can not send HTML, code or a wrong type as a seat', async () => {
    const app = await openApp();
    for (const seat of ['<b>', '<img src=x onerror=alert(1)>', '"];x', 'D6\u0000', 'Ⅾ6', '*', 6, null, {}, ['D6']]) {
      const answer = await app.hold([seat]);
      expect(answer.isError).toBe(true);
      expect(answer.data?.hold).toBeUndefined();
    }
    for (const seats of ['D6', { 0: 'D6', length: 1 }, null]) expect((await app.hold(seats)).isError).toBe(true);
  });

  it('can not give back or see the hold of somebody else', async () => {
    const [mine, theirs] = await Promise.all([openApp('11111111-2222-4333-8444-555555555555'), openApp('11111111-2222-4333-8444-555555555555')]);
    const { code } = (await theirs.hold(['E2', 'E3'])).data!.hold!;
    expect((await mine.release('AAAA-AAAA')).isError).toBe(true);
    expect((await mine.release(code, { showId: 'hamlet' })).isError).toBe(true);
    const map = await mine.show();
    expect(map.data?.rows[4]).toBe('xxxxxxx..x');
    expect(JSON.stringify(map)).not.toContain(code);
    expect((await mine.hold(['E3'])).data?.summary).toBe('Nothing is held. E3 is taken.');
    expect((await theirs.release(code.toLowerCase())).data?.summary).toBe('E2 and E3 are free again.');
    expect((await mine.hold(['E3'])).data?.hold?.seats).toEqual(['E3']);
  });

  it('gives a seat to one of twenty people', async () => {
    const hall = randomUUID();
    const people = await Promise.all(Array.from({ length: 20 }, () => openApp(hall)));
    const answers = await Promise.all(people.map((person, index) => person.hold(index % 2 ? ['H2', 'H3'] : ['H3', 'H4'])));
    expect(answers.filter(({ data }) => data?.hold)).toHaveLength(1);
  });

  it('can not leave its own hall, and a made-up one is the main hall', async () => {
    const request = (hall: string) => handleMcpRequest(new Request('http://localhost/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'x-hall': hall }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'show_seats', arguments: { showId: 'hamlet' } } }) }));
    const main = await openApp('main');
    await main.hold(['F1'], { showId: 'hamlet' });
    const { code } = (await main.hold(['G1'], { showId: 'hamlet' })).data!.hold!;
    for (const hall of ['main', '../../etc', 'x'.repeat(10_000), '{main}']) expect(await (await request(hall)).text()).toContain('x.........');
    await main.release(code, { showId: 'hamlet' });
  });

  it('is stopped in every way that this page shows', async () => {
    const [withWidgets, without] = await Promise.all([openApp(), openApp(undefined, false)]);
    const before = await withWidgets.show({ showId: 'hamlet' });
    for (const { id } of TRICKS) {
      const { sent, isStopped } = await playTrick(id, { withWidgets: withWidgets.client, without: without.client });
      expect([id, isStopped]).toEqual([id, true]);
      for (const { says } of sent) expect(says).not.toBe('');
    }
    expect((await withWidgets.show({ showId: 'hamlet' })).data?.rows).toEqual(before.data?.rows);
  });
});

describe('a server without a store', () => {
  it('says that nothing is held, and what to do', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const app = await openApp();
    const answer = await app.hold(['D6']);
    expect(answer.isError).toBe(true);
    expect(answer.says).toContain('has no store');
    expect((await app.show()).data?.rows).toHaveLength(8);
  });
});
