import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';

import { whatIsMissing } from '@/house/setup';
import { atThisSite, isFromThisSite, returnAddress, siteAddress } from '@/house/site-address';

import { forgetServer, openSite } from './helpers/site';

let site: Awaited<ReturnType<typeof openSite>>;

beforeAll(async () => {
  site = await openSite(4);
});
afterAll(() => site.close());
afterEach(() => {
  vi.unstubAllEnvs();
  forgetServer();
});

const STORE = { KV_REST_API_URL: 'https://store.example', KV_REST_API_TOKEN: 'made-up', REDIS_URL: 'rediss://store.example:6379' };

it.each([
  ['a store', {}, 'store', 'Upstash Redis'],
  ['the address FrontMCP needs', { KV_REST_API_URL: STORE.KV_REST_API_URL }, 'store', 'Upstash Redis'],
  ['a secret', STORE, 'secret', 'JWT_SECRET'],
  ['a long secret', { ...STORE, JWT_SECRET: 'short' }, 'secret', 'JWT_SECRET'],
  ['all three settings of the provider', { ...STORE, JWT_SECRET: 'x'.repeat(32), SIGN_IN_CLIENT_ID: 'house' }, 'provider', 'SIGN_IN_PROVIDER and SIGN_IN_CLIENT_SECRET are missing'],
])('a deployment lets nobody in without %s, and says what to do', async (_what, settings, what, words) => {
  for (const [name, value] of Object.entries({ NODE_ENV: 'production', MEMORY_STORE: '', JWT_SECRET: '', ...settings })) vi.stubEnv(name, value);
  const browser = site.openBrowser();
  expect(await browser.view()).toMatchObject({ missing: { what }, people: [] });
  for (const path of ['/api/page/sign-in', '/api/page/attack', '/api/page/mcp/mia', '/mcp', '/oauth/register']) {
    const response = await browser.post(path, { person: 'mia' });
    expect([path, response.status]).toEqual([path, 503]);
    expect(await response.text()).toContain(words);
  }
  expect((await browser.fetch('/.well-known/oauth-authorization-server')).status).toBe(503);
});

it('is complete with a store and a secret', () => {
  expect(whatIsMissing({ NODE_ENV: 'production', ...STORE, JWT_SECRET: 'x'.repeat(32) })).toBeUndefined();
});

it('says so when the provider does not answer, and tries again with the next request', async () => {
  for (const [name, value] of Object.entries({ SIGN_IN_PROVIDER: 'http://localhost:1', SIGN_IN_CLIENT_ID: 'house', SIGN_IN_CLIENT_SECRET: 'made-up' })) vi.stubEnv(name, value);
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await site.openBrowser().post('/mcp');
    expect([response.status, await response.text()]).toEqual([503, expect.stringContaining('could not reach your sign-in provider')]);
  }
  log.mockRestore();
});

it('knows its own address from the settings, never from a request', () => {
  expect(siteAddress({ PORT: '3001' })).toBe('http://localhost:3001');
  const vercel = { VERCEL_PROJECT_PRODUCTION_URL: 'house.example', VERCEL_BRANCH_URL: 'house-git-main.vercel.app', VERCEL_URL: 'house-1a2b.vercel.app' };
  expect(siteAddress({ ...vercel, VERCEL_ENV: 'production' })).toBe('https://house.example');
  expect(siteAddress({ ...vercel, VERCEL_ENV: 'preview' })).toBe('https://house-git-main.vercel.app');
  expect(siteAddress({ VERCEL_URL: 'house-1a2b.vercel.app', VERCEL_ENV: 'preview' })).toBe('https://house-1a2b.vercel.app');
  expect(siteAddress({ ...vercel, VERCEL_ENV: 'production', SITE_URL: 'https://my.house.example/some/path' })).toBe('https://my.house.example');

  vi.stubEnv('SITE_URL', 'https://house.example');
  expect(returnAddress()).toBe('https://house.example/oauth/provider/sign-in/callback');
  const request = atThisSite(new Request('http://inside:3000/mcp?a=1', { method: 'POST', body: 'text', headers: { host: 'evil.example', 'x-forwarded-host': 'evil.example', forwarded: 'host=evil.example' } }));
  expect(request.url).toBe('https://house.example/mcp?a=1');
  expect(JSON.stringify([...request.headers])).not.toContain('evil');
  expect(isFromThisSite(new Request('https://evil.example', { headers: { origin: 'https://evil.example', host: 'evil.example' } }))).toBe(false);
});

it('keeps its cookies to this very host on a deployment', async () => {
  const { NextRequest, NextResponse } = await import('next/server');
  const { keepKey, keyOf } = await import('@/house/page-keys');
  vi.stubEnv('SITE_URL', 'https://house.example');
  const claims = Buffer.from(JSON.stringify({ sub: 'demo:mia', exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url');
  const cookie = keepKey(new NextResponse(), 'mia', `head.${claims}.seal`).headers.get('set-cookie')!;
  expect(cookie).toMatch(/^__Host-house-key-mia=/);
  expect(cookie).toMatch(/Secure/i);
  expect(cookie).not.toMatch(/Domain=/i);
  const back = (name: string) => new NextRequest('https://house.example', { headers: { cookie: cookie.split(';')[0]!.replace(/^[^=]+/, name) } });
  expect(keyOf(back('__Host-house-key-mia'), 'mia')).toContain(claims);
  expect(keyOf(back('house-key-mia'), 'mia')).toBeUndefined();
  vi.stubEnv('JWT_SECRET', 'another-secret-made-up-for-tests-only-0123');
  expect(keyOf(back('__Host-house-key-mia'), 'mia')).toBeUndefined();
});
