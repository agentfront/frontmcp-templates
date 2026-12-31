import { createHash, randomBytes } from 'node:crypto';

import { env } from 'cloudflare:workers';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { harborIdOf } from '@/harbor/access';
import { PAGE_APP } from '@/mcp/ai-apps';

import { openSite, type Browser } from './helpers/site';

const PASSWORD = 'made-up-for-tests-only';
const CHATGPT = 'https://chatgpt.com/connector_platform_oauth_redirect';
const FORM = { 'content-type': 'application/x-www-form-urlencoded' };

let site: Awaited<ReturnType<typeof openSite>>;

beforeAll(async () => {
  site = await openSite(3);
});
afterAll(() => site.close());
afterEach(() => vi.unstubAllEnvs());

/** An AI app registers itself, as ChatGPT may do. */
async function register(redirectUri = CHATGPT, name = 'ChatGPT') {
  const body = JSON.stringify({ client_name: name, redirect_uris: [redirectUri], token_endpoint_auth_method: 'none' });
  const response = await fetch(`${site.origin}/oauth/register`, { method: 'POST', headers: { 'content-type': 'application/json' }, body });
  return { status: response.status, clientId: ((await response.json()) as { client_id: string }).client_id };
}

/** The app sends a browser to the sign-in page. */
async function openSignIn(browser: Browser, clientId: string, redirectUri = CHATGPT) {
  const verifier = randomBytes(32).toString('base64url');
  const code_challenge = createHash('sha256').update(verifier).digest('base64url');
  const query = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, response_type: 'code', code_challenge, code_challenge_method: 'S256', state: 'made-up' });
  const response = await browser.fetch(`/oauth/authorize?${query}`);
  const page = await response.text();
  const signIn = /name="pending_auth_id" value="([\w-]+)"/.exec(page)?.[1] ?? '';
  return { status: response.status, page, signIn, verifier };
}

const press = (browser: Browser, signIn: string, fields: Record<string, string> = {}, origin?: string) =>
  browser.fetch('/oauth/callback', { method: 'POST', headers: FORM, body: new URLSearchParams({ pending_auth_id: signIn, ...fields }).toString(), origin });

/** Whose harbor a token opens. */
async function subOf(answer: Response, clientId: string, verifier: string): Promise<string> {
  const code = new URL(answer.headers.get('location')!).searchParams.get('code')!;
  const body = new URLSearchParams({ client_id: clientId, redirect_uri: CHATGPT, grant_type: 'authorization_code', code, code_verifier: verifier });
  const tokens = (await (await fetch(`${site.origin}/oauth/token`, { method: 'POST', headers: FORM, body })).json()) as { access_token: string };
  return JSON.parse(Buffer.from(tokens.access_token.split('.')[1]!, 'base64url').toString()).sub;
}

describe('a visitor with a private harbor', () => {
  it('gets a secret in a cookie, and nothing on the page has it', async () => {
    const browser = site.openBrowser();
    const response = await browser.post('/api/harbor');
    const cookie = response.headers.get('set-cookie')!;
    expect(cookie).toMatch(/^harbor=[\w-]{43};/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=strict/i);
    const secret = browser.cookies.get('harbor')!;
    expect(await response.text()).not.toContain(secret);
    const { inbox } = await browser.signIn();
    expect(inbox.url).toBe(`${site.origin}/api/app/letters/${harborIdOf(secret)}`);
  });

  it('connects ChatGPT to the harbor of the browser that presses the button', async () => {
    const [person, clientId] = [site.openBrowser(), (await register()).clientId];
    await person.open();
    const { page, signIn, verifier } = await openSignIn(person, clientId);
    expect(page).toContain('<span>ChatGPT</span> wants to hear when your ships come in');
    expect(page).toContain('<strong>chatgpt.com</strong>');
    const answer = await press(person, signIn);
    expect(answer.headers.get('location')).toMatch(/^https:\/\/chatgpt\.com\/connector_platform_oauth_redirect\?/);
    expect(await subOf(answer, clientId, verifier)).toBe(harborIdOf(person.cookies.get('harbor')!));
  });

  it('gets a harbor at the sign-in, when this browser was never here', async () => {
    const [person, clientId] = [site.openBrowser(), (await register()).clientId];
    const { signIn, verifier } = await openSignIn(person, clientId);
    expect(person.cookies.has('harbor')).toBe(false);
    const answer = await press(person, signIn);
    expect(await subOf(answer, clientId, verifier)).toBe(harborIdOf(person.cookies.get('harbor')!));
  });
});

describe('a stranger', () => {
  it('gets no harbor from the address, the public id and the link to the sign-in', async () => {
    const [person, stranger] = [site.openBrowser(), site.openBrowser()];
    await person.open();
    await person.letIn('Aurora');
    const id = (await person.signIn()).inbox.url.split('/').at(-1)!;
    for (const guess of [id, 'a'.repeat(43), '']) {
      stranger.cookies.set('harbor', guess);
      expect((await stranger.post('/api/harbor/ships', { ship: 'Marigold' })).status).toBe(guess.length === 43 ? 200 : 401);
    }
    expect((await person.open()).arrivals.map(({ ship }) => ship)).toEqual(['Aurora']);
    expect((await fetch(`${site.origin}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status).toBe(401);
    expect((await fetch(`${site.origin}/mcp?sub=${id}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${id}` }, body: '{}' })).status).toBe(401);
  });

  it('can not finish a sign-in that another browser started', async () => {
    const [person, stranger, clientId] = [site.openBrowser(), site.openBrowser(), (await register()).clientId];
    await person.open();
    await stranger.open();
    const { signIn } = await openSignIn(stranger, clientId);
    const answer = await press(person, signIn);
    expect(answer.headers.get('location')).toBeNull();
    expect(answer.status).toBeGreaterThanOrEqual(400);
  });

  it('can not press the button from another site', async () => {
    const [person, clientId] = [site.openBrowser(), (await register()).clientId];
    const { signIn } = await openSignIn(person, clientId);
    const answer = await press(person, signIn, {}, 'https://evil.example');
    expect(answer.headers.get('location')).toBeNull();
    expect(person.cookies.has('harbor')).toBe(false);
  });

  it('can not use the name of the page itself, or an address that is not on the list', async () => {
    const person = site.openBrowser();
    await person.open();
    const { signIn } = await openSignIn(person, PAGE_APP.clientId, PAGE_APP.redirectUri);
    const answer = await press(person, signIn);
    expect(answer.headers.get('location')).toBeNull();
    expect((await register('https://evil.example/callback')).status).toBe(400);
  });

  it('can not put code into the sign-in page', async () => {
    const { clientId } = await register(CHATGPT, '<script>alert(1)</script>');
    const { page } = await openSignIn(site.openBrowser(), clientId);
    expect(page).not.toContain('<script>');
    expect(page).toContain('&#60;script&#62;');
  });
});

it.each([
  ['POST', '/api/harbor'],
  ['DELETE', '/api/harbor'],
  ['POST', '/api/harbor/ships'],
  ['POST', '/api/harbor/clear'],
  ['POST', '/api/app/sign-in'],
])('refuses %s %s from another site', async (method, path) => {
  const person = site.openBrowser();
  await person.open();
  for (const origin of ['https://evil.example', 'null']) {
    const response = await person.fetch(path, { method, origin, body: method === 'POST' ? JSON.stringify({ ship: 'Aurora' }) : undefined });
    expect(response.status).toBe(403);
  }
  expect((await person.open()).arrivals).toEqual([]);
});

describe('with a password', () => {
  it('has one harbor, for whoever knows it, on the page and in an AI app', async () => {
    vi.stubEnv('HARBOR_PASSWORD', PASSWORD);
    const master = site.openBrowser();
    expect(await (await master.fetch('/api/harbor')).json()).toEqual({ mode: 'password', needs: 'password' });
    expect((await master.post('/api/harbor', { password: 'a wrong one' })).status).toBe(401);
    expect((await master.post('/api/harbor', { password: PASSWORD })).status).toBe(200);
    expect((await master.post('/api/harbor/ships', { ship: 'Aurora' })).status).toBe(200);

    const { clientId } = await register();
    const wrong = await openSignIn(master, clientId);
    expect(wrong.page).toContain('type="password"');
    expect(await (await press(master, wrong.signIn)).text()).toContain('This is not the password.');
    const { signIn, verifier } = await openSignIn(master, clientId);
    expect(await subOf(await press(master, signIn, { password: PASSWORD }), clientId, verifier)).toBe('main');

    vi.stubEnv('HARBOR_PASSWORD', 'another-one-for-tests');
    expect(await (await master.fetch('/api/harbor')).json()).toMatchObject({ needs: 'password' });
  });
});

describe('a deployment', () => {
  /** Nobody gets as far as the stores in these tests, so empty ones will do. */
  const bind = (store?: object) => Object.assign(env, { HARBORS: store, SERVER: store });
  afterEach(() => bind());

  const pretend = (settings: Record<string, string>) => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('SITE_URL', '');
    vi.stubEnv('JWT_SECRET', '');
    for (const [name, value] of Object.entries(settings)) vi.stubEnv(name, value);
    bind('HARBORS' in settings ? undefined : {});
  };
  const ADDRESS = { SITE_URL: 'https://harbor.example' };

  it.each([
    ['its stores', { HARBORS: '' }, 'store', 'back into wrangler.jsonc'],
    ['its address', {}, 'address', 'SITE_URL in vars'],
    ['an address with https', { SITE_URL: 'http://harbor.example' }, 'address', 'SITE_URL in vars'],
    ['a whole address', { SITE_URL: 'harbor.example' }, 'address', 'SITE_URL in vars'],
    ['a secret', ADDRESS, 'secret', 'JWT_SECRET'],
    ['a long secret', { ...ADDRESS, JWT_SECRET: 'short' }, 'secret', 'JWT_SECRET'],
  ])('promises nothing without %s, and says what to do', async (_what, settings, missing, words) => {
    pretend(settings);
    const person = site.openBrowser();
    expect(await person.open()).toMatchObject({ missing, arrivals: [], letters: [] });
    for (const path of ['/api/harbor/ships', '/api/app/sign-in', '/mcp', '/events/publish', '/oauth/register']) {
      const response = await person.post(path, { ship: 'Aurora' });
      expect([path, response.status]).toEqual([path, 503]);
      expect(await response.text()).toContain(words);
    }
  });
});
