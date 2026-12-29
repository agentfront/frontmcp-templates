import { createHmac } from 'node:crypto';

import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { POST as clearDesk } from '@/app/api/desk/clear/route';
import { POST as decide } from '@/app/api/desk/decision/route';
import { DELETE as signOut, GET as viewDesk, POST as openDesk } from '@/app/api/desk/route';
import { GET as answerVisitor } from '@/app/desk/[desk]/mcp/[[...path]]/route';
import { GET as answerMain } from '@/app/mcp/[[...path]]/route';
import { createSecret, deskIdOf, deskOfBrowser, startSession } from '@/desk/access';
import type { OpenDesk } from '@/lib/my-desk';
import { connectInProcess } from '@/lib/server-tools';

const SITE = 'https://trains.example';
const PASSWORD = 'made-up-for-tests-only';

interface Sent {
  cookie?: string;
  origin?: string | null;
  body?: object | null;
}

function send(path: string, { cookie, origin = SITE, body = {} }: Sent = {}) {
  const headers = new Headers({ host: 'trains.example' });
  if (cookie) headers.set('cookie', cookie);
  if (origin) headers.set('origin', origin);
  return new NextRequest(`${SITE}${path}`, { method: 'POST', headers, body: JSON.stringify(body) });
}

const look = (cookie?: string) => viewDesk(new NextRequest(`${SITE}/api/desk`, { headers: cookie ? { cookie } : {} })).then((response) => response.json() as Promise<OpenDesk>);

async function holdOn(desk: string): Promise<string> {
  const client = await connectInProcess(desk);
  const { structuredContent } = await client.callTool({ name: 'refund_ticket', arguments: { ticketId: 'T-204', amount: 240 } });
  await client.close();
  return (structuredContent as { requestId: string }).requestId;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('a visitor with a private desk', () => {
  it('gets a secret in a cookie, and only its hash in the address', async () => {
    const response = await openDesk(send('/api/desk'));
    const cookie = response.headers.get('set-cookie')!;
    const [, secret = ''] = /^desk=([\w-]{43});/.exec(cookie) ?? [];
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=strict/);
    expect(cookie).toMatch(/Secure/);
    const text = await response.text();
    expect(text).toContain(`/desk/${deskIdOf(secret)}/mcp`);
    expect(text).not.toContain(secret);
  });

  it('decides on its own desk', async () => {
    const secret = createSecret();
    const requestId = await holdOn(deskIdOf(secret));
    const response = await decide(send('/api/desk/decision', { cookie: `desk=${secret}`, body: { requestId, isYes: true } }));
    expect(response.status).toBe(200);
    expect((await look(`desk=${secret}`)).requests).toMatchObject([{ id: requestId, status: 'approved' }]);
    const again = await decide(send('/api/desk/decision', { cookie: `desk=${secret}`, body: { requestId, isYes: true } }));
    expect(again.status).toBe(409);
  });

  it('can not be replaced by anyone who knows the address, the link and the request', async () => {
    const secret = createSecret();
    const desk = deskIdOf(secret);
    const requestId = await holdOn(desk);
    const attempts: [Sent, number][] = [
      [{}, 401],
      [{ cookie: `desk=${desk}` }, 401],
      [{ cookie: `desk=${requestId}` }, 401],
      [{ cookie: `desk=${createSecret()}` }, 404],
      [{ cookie: 'approver=1.x' }, 401],
      [{ body: { desk } }, 401],
    ];
    for (const [attempt, status] of attempts) {
      const response = await decide(send('/api/desk/decision', { ...attempt, body: { requestId, isYes: true, ...attempt.body } }));
      expect(response.status, JSON.stringify(attempt)).toBe(status);
    }
    expect((await look(`desk=${secret}`)).requests).toMatchObject([{ status: 'waiting' }]);
  });

  it('can not be used by another site', async () => {
    const secret = createSecret();
    const requestId = await holdOn(deskIdOf(secret));
    for (const origin of ['https://evil.example', 'https://trains.example.evil.example', 'null', null]) {
      const sent = { cookie: `desk=${secret}`, origin, body: { requestId, isYes: true } };
      expect((await decide(send('/api/desk/decision', sent))).status).toBe(403);
      expect((await clearDesk(send('/api/desk/clear', sent))).status).toBe(403);
      expect((await openDesk(send('/api/desk', sent))).status).toBe(403);
    }
    expect((await look(`desk=${secret}`)).requests).toMatchObject([{ status: 'waiting' }]);
  });

  it('gets a link to the address it sees, also behind a proxy', async () => {
    const desk = deskIdOf(createSecret());
    const inside = new Request(`http://localhost:3000/desk/${desk}/mcp`, {
      method: 'POST',
      headers: { host: 'localhost:3000', 'x-forwarded-host': 'trains.example', 'x-forwarded-proto': 'https', 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'refund_ticket', arguments: { ticketId: 'T-204', amount: 240 } } }),
    });
    const response = await answerVisitor(inside, { params: Promise.resolve({ desk }) });
    expect(await response.text()).toContain('https://trains.example/approvals/T-204-');
  });

  it('has no server at /mcp', async () => {
    expect((await answerMain(new Request(`${SITE}/mcp`))).status).toBe(404);
  });
});

describe('a deployment with a password', () => {
  const lock = () => vi.stubEnv('APPROVER_PASSWORD', PASSWORD);

  it('shows and decides nothing without it', async () => {
    lock();
    const requestId = await holdOn('main');
    expect(await look()).toEqual({ mode: 'password', needs: 'password' });
    for (const cookie of [undefined, `desk=${createSecret()}`, `approver=${Date.now() + 1e9}.`, 'approver=']) {
      expect((await decide(send('/api/desk/decision', { cookie, body: { requestId, isYes: true } }))).status).toBe(401);
    }
    const signedIn = `approver=${await startSession()}`;
    expect((await decide(send('/api/desk/decision', { cookie: signedIn, body: { requestId, isYes: true } }))).status).toBe(200);
    expect((await clearDesk(send('/api/desk/clear', { cookie: signedIn }))).status).toBe(403);
  });

  it('has one address, and no private desks', async () => {
    lock();
    const desk = deskIdOf(createSecret());
    const response = await answerVisitor(new Request(`${SITE}/desk/${desk}/mcp`), { params: Promise.resolve({ desk }) });
    expect(response.status).toBe(404);
  });

  it('ends a sign-in after 12 hours, and at once with a new password or a sign-out', async () => {
    lock();
    vi.useFakeTimers({ toFake: ['Date'] });
    const secret = await startSession();
    const deskNow = () => deskOfBrowser((name) => (name === 'approver' ? secret : undefined));
    expect(await deskNow()).toBe('main');
    vi.stubEnv('APPROVER_PASSWORD', 'another-made-up-password');
    expect(await deskNow()).toBeUndefined();
    lock();
    expect(await deskNow()).toBe('main');
    vi.setSystemTime(Date.now() + 12 * 60 * 60 * 1000);
    expect(await deskNow()).toBeUndefined();
    vi.useRealTimers();

    const cookie = `approver=${await startSession()}`;
    expect((await look(cookie)).requests).toBeDefined();
    expect((await signOut(send('/api/desk', { cookie }))).status).toBe(204);
    expect(await look(cookie)).toEqual({ mode: 'password', needs: 'password' });
  });

  it('knows no cookie that somebody made up, not even with the right password', async () => {
    lock();
    const endsAt = String(Date.now() + 1e9);
    const signed = createHmac('sha256', PASSWORD).update(endsAt).digest('base64url');
    for (const madeUp of [signed, `${endsAt}.${signed}`, createSecret(), PASSWORD]) {
      expect(await deskOfBrowser(() => madeUp), madeUp).toBeUndefined();
    }
  });

  it('lets nobody in without a store', async () => {
    lock();
    vi.stubEnv('NODE_ENV', 'production');
    expect(await startSession()).toBeUndefined();
    expect(await deskOfBrowser(() => createSecret())).toBeUndefined();
  });

  it('stops guessing, counts every try before it looks at it, and says nothing in the log', async () => {
    lock();
    const log = vi.spyOn(console, 'log');
    const error = vi.spyOn(console, 'error');
    const tries = await Promise.all(Array.from({ length: 12 }, (_, index) => openDesk(send('/api/desk', { body: index ? { password: `guess ${index}` } : null }))));
    expect(tries.map(({ status }) => status).sort()).toEqual([...Array<number>(5).fill(401), ...Array<number>(7).fill(429)]);
    expect((await openDesk(send('/api/desk', { body: { password: PASSWORD } }))).status).toBe(429);
    expect([...log.mock.calls, ...error.mock.calls]).toEqual([]);
  });

  it('does not accept a short password at all', async () => {
    vi.stubEnv('APPROVER_PASSWORD', 'short');
    expect((await openDesk(send('/api/desk', { body: { password: 'short' } }))).status).toBe(503);
  });
});
