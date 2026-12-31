import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { ATTACKS, type AttackResult } from '@/house/attacks';

import { CHATGPT, discover, getKey, readForm, register, send, startAddress } from './helpers/ai-app';
import { openSite, type Browser } from './helpers/site';

let site: Awaited<ReturnType<typeof openSite>>;

beforeAll(async () => {
  site = await openSite(3);
});
afterAll(() => site.close());
afterEach(() => vi.unstubAllEnvs());

const signInAll = async () => {
  const browser = site.openBrowser();
  for (const person of ['mia', 'theo', 'olive']) await browser.signInAs(person);
  return browser;
};
const contentOf = async (answer: ReturnType<Browser['call']>) => (await answer).answer.result?.structuredContent;

/** An AI app signs in on its own, with the page a person sees. */
async function connect(person: string, browser = site.openBrowser()) {
  const { clientId } = await register(site.origin);
  const { path, verifier } = startAddress(site.origin, clientId);
  const page = await (await browser.fetch(path)).text();
  const answer = await send(browser, page, { person });
  return { page, answer, key: await getKey(site.origin, clientId, answer, verifier) };
}

const askWith = (key: string, name: string, extra: { arguments?: object; _meta?: object } = {}, headers: Record<string, string> = {}) =>
  fetch(`${site.origin}/mcp`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-11-25', authorization: `Bearer ${key}`, ...headers },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: {}, ...extra } }),
  });
const mailWith = async (key: string, ...rest: [extra?: object, headers?: Record<string, string>]) => {
  const text = await (await askWith(key, 'get_my_mail', ...rest)).text();
  return JSON.parse(text.split('\n').find((line) => line.startsWith('data: '))?.slice(6) ?? text) as { result?: { structuredContent?: { apartment: number } } };
};

describe('the same question', () => {
  it('has another answer for each person', async () => {
    const browser = await signInAll();
    expect(await contentOf(browser.call('mia', 'get_my_mail'))).toMatchObject({ apartment: 2, letters: [{ from: 'Aunt Rosa' }, {}, {}] });
    expect(await contentOf(browser.call('theo', 'get_my_mail'))).toMatchObject({ apartment: 4, letters: [{ from: 'Blue Note Records' }] });
    expect(await contentOf(browser.call('olive', 'get_my_mail'))).toMatchObject({ apartment: 1, letters: [{}, {}] });
  });

  it('shows the caretaker one more tool, and nobody else', async () => {
    const browser = await signInAll();
    expect(await browser.tools('mia')).toEqual(['get_laundry_day', 'get_my_mail']);
    expect(await browser.tools('theo')).toEqual(['get_laundry_day', 'get_my_mail']);
    expect(await browser.tools('olive')).toEqual(['find_full_mailboxes', 'get_laundry_day', 'get_my_mail']);
    expect(await contentOf(browser.call('olive', 'find_full_mailboxes'))).toEqual({ full: [{ apartment: 3, letters: 9 }, { apartment: 5, letters: 7 }] });
  });

  it('says of the laundry room only what is mine', async () => {
    const browser = await signInAll();
    const states = async (person: string) => ((await contentOf(browser.call(person, 'get_laundry_day', { day: 'Friday' }))) as { times: { state: string }[] }).times.map(({ state }) => state);
    expect(await states('mia')).toEqual(['free', 'yours', 'taken', 'free']);
    expect(await states('theo')).toEqual(['free', 'taken', 'yours', 'free']);
  });
});

describe('the attacks of the page', () => {
  it('are all stopped, by the real server', async () => {
    const browser = await signInAll();
    const results = new Map<string, AttackResult>();
    for (const attack of ATTACKS) results.set(attack, (await (await browser.post('/api/page/attack', { attack, holder: 'mia' })).json()) as AttackResult);
    expect([...results.values()].map(({ isStopped }) => isStopped)).toEqual(ATTACKS.map(() => true));
    for (const attack of ['no-key', 'changed-name', 'other-server', 'old-key']) expect([attack, results.get(attack)?.status]).toEqual([attack, 401]);
    expect(results.get('no-key')?.challenge).toContain('/.well-known/oauth-protected-resource/mcp');
    expect(results.get('changed-name')?.challenge).toContain('signature');
    expect(results.get('other-server')?.challenge).toContain('audience');
    expect(results.get('old-key')?.challenge).toContain('exp');
    expect(JSON.stringify(results.get('neighbor')?.answer.result)).toContain("Unknown arguments: 'apartment'");
    expect(JSON.stringify(results.get('neighbor'))).not.toContain('Blue Note');
    expect(results.get('hidden-tool')?.answer.error).toMatchObject({ code: -32602 });
  });

  it('never show a key, and take nothing but their names', async () => {
    const browser = await signInAll();
    const { key } = await browser.signInAs('mia');
    const text = await (await browser.post('/api/page/attack', { attack: 'changed-name', holder: 'mia' })).text();
    expect(text).not.toContain(key.start);
    for (const order of [{ attack: 'something else', holder: 'mia' }, { attack: 'no-key' }]) expect((await browser.post('/api/page/attack', order)).status).toBe(400);
    expect((await browser.post('/api/page/attack', { attack: 'no-key', holder: 'me' })).status).toBe(401);
  });
});

describe('nobody becomes somebody else', () => {
  it('with an argument, _meta, an address, a header or a cookie', async () => {
    const { key } = await connect('mia');
    const theo = { sub: 'demo:theo', user: { sub: 'demo:theo' }, apartment: 4 };
    expect((await mailWith(key.access_token!)).result?.structuredContent?.apartment).toBe(2);
    expect((await mailWith(key.access_token!, { arguments: theo })).result?.structuredContent).toBeUndefined();
    expect((await mailWith(key.access_token!, { _meta: { ...theo, authInfo: theo } })).result?.structuredContent?.apartment).toBe(2);
    const headers = { 'x-user': 'demo:theo', 'x-sub': 'demo:theo', 'x-forwarded-user': 'demo:theo', cookie: 'house-key-theo=demo:theo; sub=demo:theo' };
    expect((await mailWith(key.access_token!, {}, headers)).result?.structuredContent?.apartment).toBe(2);
  });

  it('with a changed key, whatever is changed in it', async () => {
    const { key } = await connect('mia');
    const [head, words, seal] = key.access_token!.split('.') as [string, string, string];
    const claims = JSON.parse(Buffer.from(words, 'base64url').toString()) as object;
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const changed = encode({ ...claims, sub: 'demo:olive' });
    const forged = [`${head}.${changed}.${seal}`, `${head}.${changed}.`, `${encode({ alg: 'none', typ: 'JWT' })}.${changed}.`, `${encode({ alg: 'none' })}.${changed}`, `${head}.${words}.${seal.slice(0, -2)}`, 'demo:olive', ''];
    for (const token of forged) expect((await askWith(token, 'get_my_mail')).status).toBe(401);
    expect((await askWith(key.access_token!, 'get_my_mail')).status).toBe(200);
  });

  it('with a good key that was made for another server, or by another one', async () => {
    const { key } = await connect('mia');
    const { createHmac } = await import('node:crypto');
    const claims = JSON.parse(Buffer.from(key.access_token!.split('.')[1]!, 'base64url').toString()) as object;
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const make = (change: object, secret = process.env.JWT_SECRET!) => {
      const words = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ ...claims, ...change })}`;
      return `${words}.${createHmac('sha256', secret).update(words).digest('base64url')}`;
    };
    // This one is right, so the others are refused for what was changed in them
    expect((await askWith(make({}), 'get_my_mail')).status).toBe(200);
    const wrong = [make({ aud: 'https://another-house.example/mcp' }), make({ iss: 'https://another-house.example' }), make({ exp: 1 }), make({ exp: undefined }), make({}, 'the-secret-of-another-server-0123456789')];
    for (const token of wrong) expect((await askWith(token, 'get_my_mail')).status).toBe(401);
  });

  it('by a name that is not one of the three', async () => {
    const { answer } = await connect('mia').then(() => connectAs('zoe'));
    expect(answer.headers.get('location')).toBeNull();
    expect(await answer.text()).toContain('Nobody of that name lives here.');
    expect((await site.openBrowser().post('/api/page/sign-in', { person: 'zoe' })).status).toBe(400);
  });
});

async function connectAs(person: string) {
  const browser = site.openBrowser();
  const { clientId } = await register(site.origin);
  const page = await (await browser.fetch(startAddress(site.origin, clientId).path)).text();
  return { answer: await send(browser, page, { person }) };
}

it('an AI app that knows only the address finds its way to the sign-in', async () => {
  const { resource, metadata } = await discover(site.origin);
  expect(resource.resource).toBe(`${site.origin}/mcp`);
  // An app has to stop when these two differ
  expect(metadata.issuer).toBe(resource.authorization_servers![0]);
  expect(metadata).toMatchObject({ authorization_endpoint: `${site.origin}/oauth/authorize`, token_endpoint: `${site.origin}/oauth/token`, registration_endpoint: `${site.origin}/oauth/register` });
});

describe('the sign-in page', () => {
  it('says who asks, where it leads to, and that it is a demo', async () => {
    const { page, answer, key } = await connect('theo');
    expect(page).toContain('Who are you?');
    expect(page).toContain('<strong>chatgpt.com</strong>');
    expect(page).toContain('This is a demo');
    expect(answer.headers.get('location')).toMatch(/^https:\/\/chatgpt\.com\/connector_platform_oauth_redirect\?/);
    expect((await mailWith(key.access_token!)).result?.structuredContent?.apartment).toBe(4);
  });

  it('can not be kept or shown inside another site', async () => {
    const { clientId } = await register(site.origin);
    const { headers } = await site.openBrowser().fetch(startAddress(site.origin, clientId).path);
    expect(headers.get('cache-control')).toBe('no-store');
    expect(headers.get('x-frame-options')).toBe('DENY');
    expect(headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
    expect(headers.get('referrer-policy')).toBe('same-origin');
  });

  it('leads only to apps on the list', async () => {
    for (const address of ['https://evil.example/callback', 'https://chatgpt.com.evil.example/', 'https://chatgpt.com/elsewhere', 'javascript:alert(1)']) expect((await register(site.origin, address)).status).toBe(400);
    const { clientId } = await register(site.origin);
    const response = await site.openBrowser().fetch(startAddress(site.origin, clientId, 'https://evil.example/callback').path);
    expect([response.status, response.headers.get('location')]).toEqual([400, null]);
  });

  it('works only in the browser that opened it, and only once', async () => {
    const [person, stranger, clientId] = [site.openBrowser(), site.openBrowser(), (await register(site.origin)).clientId];
    const page = await (await person.fetch(startAddress(site.origin, clientId).path)).text();
    expect((await send(stranger, page, { person: 'mia' })).headers.get('location')).toBeNull();
    expect((await send(person, page, { person: 'mia' }, 'https://evil.example')).headers.get('location')).toBeNull();
    expect((await send(person, page, { person: 'mia' })).headers.get('location')).toContain('chatgpt.com');
    expect((await send(person, page, { person: 'mia' })).headers.get('location')).toBeNull();
  });

  it('shows the name of an app as text', async () => {
    const { clientId } = await register(site.origin, CHATGPT, '<script>alert(1)</script>');
    const page = await (await site.openBrowser().fetch(startAddress(site.origin, clientId).path)).text();
    expect(page).not.toContain('<script>');
    expect(page).toContain('&#60;script&#62;');
    expect(readForm(page).fields.pending_auth_id).toBeTruthy();
  });

  it('stops after thirty tries from one network', async () => {
    const address = { headers: { 'cf-connecting-ip': '203.0.113.9' } };
    const statuses = await Promise.all(Array.from({ length: 31 }, async () => (await fetch(`${site.origin}/oauth/authorize`, address)).status));
    expect(statuses.filter((status) => status === 429)).toHaveLength(1);
  });
});

describe('the page', () => {
  it('keeps its keys away from scripts, and never sends one to the browser', async () => {
    const browser = site.openBrowser();
    const response = await browser.post('/api/page/sign-in', { person: 'mia' });
    const cookie = response.headers.get('set-cookie')!;
    expect(cookie).toMatch(/^house-key-mia=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=strict/i);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const body = await response.text();
    expect(body).not.toMatch(/eyJ[\w-]+\.[\w-]+/);
    expect(body).toContain('"length"');
  });

  it('has a cookie that opens nothing but this page, and only for the same person', async () => {
    const browser = await signInAll();
    const sealed = browser.cookiesOf().get('house-key-olive')!;
    expect((await askWith(sealed, 'get_my_mail')).status).toBe(401);
    browser.cookiesOf().set('house-key-mia', sealed);
    expect((await browser.ask('mia', 'tools/list')).status).toBe(401);
    browser.cookiesOf().set('house-key-mia', `${sealed.slice(0, -4)}AAAA`);
    expect((await browser.ask('mia', 'tools/list')).status).toBe(401);
    const { key } = await connect('olive');
    browser.cookiesOf().set('house-key-mia', key.access_token!);
    expect((await browser.ask('mia', 'tools/list')).status).toBe(401);
  });

  it('asks with the key of its cookie, whatever else a request brings', async () => {
    const [browser, { key }] = [site.openBrowser(), await connect('olive')];
    await browser.signInAs('mia');
    const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_my_mail', arguments: {} } });
    const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${key.access_token}` };
    expect(await (await browser.fetch('/api/page/mcp/mia', { method: 'POST', headers, body })).text()).toContain('"apartment":2');
    expect((await browser.fetch('/api/page/mcp/theo', { method: 'POST', headers, body })).status).toBe(401);
    expect((await browser.fetch('/api/page/mcp/olive', { method: 'POST', headers, body })).status).toBe(401);
  });

  it.each([
    ['POST', '/api/page/sign-in'],
    ['DELETE', '/api/page'],
    ['POST', '/api/page/attack'],
    ['POST', '/api/page/mcp/mia'],
  ])('refuses %s %s from another site', async (method, path) => {
    const browser = await signInAll();
    for (const origin of ['https://evil.example', 'null', `${site.origin}.evil.example`]) {
      const response = await browser.fetch(path, { method, origin, body: method === 'POST' ? JSON.stringify({ person: 'mia', attack: 'no-key', holder: 'mia' }) : undefined });
      expect(response.status).toBe(403);
    }
    expect((await browser.view()).people).toHaveLength(3);
  });

  it('believes no request about its own address', async () => {
    const lies = { host: 'evil.example', 'x-forwarded-host': 'evil.example', 'x-forwarded-proto': 'https', forwarded: 'host=evil.example' };
    for (const path of ['/.well-known/oauth-protected-resource/mcp', '/.well-known/oauth-authorization-server']) {
      const text = await (await fetch(site.origin + path, { headers: lies })).text();
      expect(text).toContain(site.origin);
      expect(text).not.toContain('evil.example');
    }
  });

  it('writes no key and no code into the log', async () => {
    const written: string[] = [];
    const methods = ['log', 'info', 'warn', 'error', 'debug'] as const;
    const spies = methods.map((method) => vi.spyOn(console, method).mockImplementation((...parts) => void written.push(parts.map((part) => (typeof part === 'string' ? part : JSON.stringify(part))).join(' '))));
    const { answer, key } = await connect('mia');
    await askWith(key.access_token!, 'get_my_mail');
    const browser = await signInAll();
    for (const attack of ATTACKS) await browser.post('/api/page/attack', { attack, holder: 'mia' });
    for (const spy of spies) spy.mockRestore();
    const log = written.join('\n');
    expect(log).toContain('get_my_mail');
    expect(log).not.toMatch(/eyJ[\w-]{10}/);
    for (const secret of [new URL(answer.headers.get('location')!).searchParams.get('code')!, key.refresh_token!, process.env.JWT_SECRET!]) expect(log).not.toContain(secret);
  });
});
