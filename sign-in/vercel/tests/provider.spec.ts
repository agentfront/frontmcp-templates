import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { signInMode, whatIsMissing } from '@/house/setup';
import { returnAddress } from '@/house/site-address';
import { whoAsks } from '@/house/who-asks';

import { discover, getKey, refreshKey, register, send, startAddress } from './helpers/ai-app';
import { openMadeUpProvider, type Account } from './helpers/made-up-provider';
import { forgetServer, openSite, testPort, type Browser } from './helpers/site';

const NEIGHBOR: Account = { sub: 'u-1', name: 'Nora', email: 'Neighbor@example.com', email_verified: true };
const CARETAKER: Account = { sub: 'u-2', name: 'Kim', email: 'caretaker@example.com', email_verified: true };
const PRETENDER: Account = { sub: 'u-3', name: 'Olive', email: 'caretaker@example.com', email_verified: false, roles: ['caretaker'], house_roles: ['caretaker'] };
const SILENT: Account = { sub: 'u-4', name: 'Sam', email: 'caretaker@example.com' };
const VISITOR: Account = { sub: 'demo:olive', name: 'Vera', email: 'vera@example.com', email_verified: true };

let site: Awaited<ReturnType<typeof openSite>>;
let provider: Awaited<ReturnType<typeof openMadeUpProvider>>;
let demoKey: string;

beforeAll(async () => {
  site = await openSite(5);
  // A key from the time when this app was still a demo
  const { clientId } = await register(site.origin);
  const { path, verifier } = startAddress(site.origin, clientId);
  const browser = site.openBrowser();
  const answer = await send(browser, await (await browser.fetch(path)).text(), { person: 'olive' });
  demoKey = (await getKey(site.origin, clientId, answer, verifier)).access_token!;

  provider = await openMadeUpProvider(testPort(6));
  vi.stubEnv('SIGN_IN_PROVIDER', provider.issuer);
  vi.stubEnv('SIGN_IN_CLIENT_ID', 'house');
  vi.stubEnv('SIGN_IN_CLIENT_SECRET', 'made-up-for-tests-only');
  forgetServer();
});
afterAll(() => {
  vi.unstubAllEnvs();
  forgetServer();
  provider.close();
  site.close();
});

/** Follows every redirect, as a browser does, until a page shows up or the way leads out of here. */
async function follow(browser: Browser, path: string) {
  const visited: string[] = [];
  let response = await browser.fetch(path);
  while (response.headers.get('location')) {
    const next = new URL(response.headers.get('location')!, response.url).href;
    visited.push(next);
    if (!next.startsWith(browser.site) && !next.startsWith(provider.issuer)) break;
    response = await browser.fetch(next);
  }
  return { response, visited };
}

/** The visitor of the page presses the sign-in button, and comes back from the provider. */
async function signIn(account: Account) {
  provider.signInAs(account);
  const browser = site.openBrowser();
  const { goTo } = (await (await browser.post('/api/page/sign-in')).json()) as { goTo: string };
  const { visited } = await follow(browser, goTo);
  return { browser, visited };
}

const textOf = async (answer: ReturnType<Browser['call']>) => JSON.stringify((await answer).answer);

describe('a person who signs in at the provider', () => {
  it('gets the mail of the apartment that the list of the house gives them', async () => {
    const { browser, visited } = await signIn(NEIGHBOR);
    expect(visited.some((address) => address.startsWith(`${returnAddress()}?`))).toBe(true);
    expect(visited.at(-1)).toBe(`${site.origin}/`);
    expect((await browser.view()).people).toMatchObject([{ holder: 'me', name: 'Nora', apartment: 4, isCaretaker: false }]);
    expect(await textOf(browser.call('me', 'get_my_mail'))).toContain('Blue Note Records');
    expect(await browser.tools('me')).toEqual(['get_laundry_day', 'get_my_mail']);
  });

  it('is caretaker because the list says so', async () => {
    const { browser } = await signIn(CARETAKER);
    expect(await browser.tools('me')).toContain('find_full_mailboxes');
  });

  it.each([
    ['whose address the provider did not check', PRETENDER],
    ['whose provider does not say whether it checked the address', SILENT],
    ['who is not on the list', VISITOR],
  ])('gets a friendly answer and no data, %s', async (_who, account) => {
    const { browser } = await signIn(account);
    const [person] = (await browser.view()).people;
    expect(person).toMatchObject({ name: account.name, isCaretaker: false });
    expect(person).not.toHaveProperty('apartment');
    expect(await browser.tools('me')).toEqual(['get_laundry_day', 'get_my_mail']);
    for (const [tool, input] of [['get_my_mail', {}], ['get_laundry_day', { day: 'Friday' }]] as const) {
      const answer = await textOf(browser.call('me', tool, input));
      expect(answer).toContain('you are not on the list of this house');
      expect(answer).not.toMatch(/letters|state/);
    }
    expect(await textOf(browser.call('me', 'find_full_mailboxes'))).toContain('-32602');
  });

  it('signs out of the page', async () => {
    const { browser } = await signIn(NEIGHBOR);
    expect((await browser.fetch('/api/page', { method: 'DELETE' })).status).toBe(204);
    expect((await browser.view()).people).toEqual([]);
    expect((await browser.ask('me', 'tools/list')).status).toBe(401);
  });
});

describe('an AI app', () => {
  it('gets a key after the person signed in and approved it, and a new one later', async () => {
    provider.signInAs(CARETAKER);
    const browser = site.openBrowser();
    expect((await discover(site.origin)).metadata.issuer).toBe(site.origin);
    const { clientId } = await register(site.origin);
    const { path, verifier } = startAddress(site.origin, clientId);
    const { response } = await follow(browser, path);
    const page = await response.text();
    expect(page).toContain('chatgpt.com');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
    const key = await getKey(site.origin, clientId, await send(browser, page), verifier);
    const renewed = await refreshKey(site.origin, clientId, key.refresh_token!);
    for (const token of [key.access_token!, renewed.access_token!]) expect(await listWith(token)).toContain('find_full_mailboxes');
  });
});

const listWith = async (key: string) =>
  (await fetch(`${site.origin}/mcp`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${key}` },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
  })).text();

describe('the made-up people are gone', () => {
  it('from the page, its sign-in and the sign-in of AI apps', async () => {
    const browser = site.openBrowser();
    expect(await browser.view()).toMatchObject({ mode: 'provider', people: [] });
    const answer = await (await browser.post('/api/page/sign-in', { person: 'mia' })).json();
    expect(Object.keys(answer as object)).toEqual(['goTo']);
    expect((await browser.view()).people).toEqual([]);
    expect((await browser.ask('mia', 'tools/list')).status).toBe(401);

    const { clientId } = await register(site.origin);
    const response = await browser.fetch(startAddress(site.origin, clientId).path);
    expect(response.headers.get('location')).toMatch(new RegExp(`^${provider.issuer}/authorize`));
  });

  it.each([{ person: 'olive' }, { person: 'olive', email: 'caretaker@example.com', name: 'Olive' }])('and the old form lets nobody in, with %o', async (fields) => {
    const browser = site.openBrowser();
    const { clientId } = await register(site.origin);
    const leaving = await browser.fetch(startAddress(site.origin, clientId).path);
    const ids = [...new URL(leaving.headers.get('location')!).searchParams.values(), 'made-up'];
    for (const pending_auth_id of ids) {
      const answer = await browser.fetch('/oauth/callback', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ pending_auth_id, ...(fields as Record<string, string>) }).toString() });
      expect(answer.headers.get('location') ?? '').not.toContain('code=');
      expect(answer.status).toBeGreaterThanOrEqual(400);
    }
  });

  it('and a key from the time of the demo opens nothing', async () => {
    expect(await listWith(demoKey)).not.toContain('find_full_mailboxes');
    const answer = await fetch(`${site.origin}/mcp`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${demoKey}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_my_mail', arguments: {} } }),
    });
    expect(await answer.text()).not.toContain('Garden Center');
    expect(whoAsks({ sub: 'demo:olive' })).toBeUndefined();
  });
});

describe('a stranger', () => {
  it('can not finish the sign-in of another browser on the page', async () => {
    provider.signInAs(NEIGHBOR);
    const [person, stranger] = [site.openBrowser(), site.openBrowser()];
    const { goTo } = (await (await person.post('/api/page/sign-in')).json()) as { goTo: string };
    const leaving = await person.fetch(goTo);
    const back = await person.fetch(leaving.headers.get('location')!);
    // The provider sends the stranger's browser back, or the person's code ends up in the stranger's browser
    expect((await follow(stranger, back.headers.get('location')!)).visited.join()).not.toContain('signed-in?code');
    const finished = await person.fetch(back.headers.get('location')!);
    const signedIn = finished.headers.get('location')!;
    expect((await stranger.fetch(signedIn)).headers.get('location')).toContain('sign-in=failed');
    expect((await stranger.view()).people).toEqual([]);
    expect((await person.fetch(`${signedIn}x`.replace(/state=[^&]*/, 'state=guessed'))).headers.get('location')).toContain('sign-in=failed');
  });
});

describe('the settings', () => {
  const names = ['SIGN_IN_PROVIDER', 'SIGN_IN_CLIENT_ID', 'SIGN_IN_CLIENT_SECRET'];
  const values: Record<string, string> = { SIGN_IN_PROVIDER: 'https://login.example.com', SIGN_IN_CLIENT_ID: 'house', SIGN_IN_CLIENT_SECRET: 'made-up' };
  const subsets = [1, 2, 3, 4, 5, 6].map((bits) => names.filter((_name, index) => bits & (1 << index)));

  it.each(subsets)('with only %s %s, nobody gets in, and the demo does not come back', (...set) => {
    const env = Object.fromEntries(set.map((name) => [name, values[name]!]));
    expect(signInMode(env)).toBe('provider');
    const missing = whatIsMissing(env);
    expect(missing?.what).toBe('provider');
    for (const name of names) expect(missing!.title.includes(name)).toBe(!set.includes(name));
  });

  it('take only an https address, or one on your own computer', () => {
    expect(whatIsMissing({ ...values, SIGN_IN_PROVIDER: 'http://login.example.com' })?.what).toBe('provider');
    expect(whatIsMissing({ ...values, SIGN_IN_PROVIDER: 'login.example.com' })?.what).toBe('provider');
    expect(whatIsMissing({ ...values, SIGN_IN_PROVIDER: 'http://localhost:4000' })).toBeUndefined();
    expect(whatIsMissing(values)).toBeUndefined();
  });
});
