import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { siteAddress } from '@/lib/site-address';

import { openSite } from './helpers/site';

describe('the address of this site', () => {
  it('is yours, or the one Vercel knows, and nothing on your own computer', () => {
    const vercel = { VERCEL_PROJECT_PRODUCTION_URL: 'harbor.example', VERCEL_BRANCH_URL: 'branch.example', VERCEL_URL: 'one.example' };
    expect(siteAddress({ SITE_URL: 'https://mine.example/start', ...vercel, VERCEL_ENV: 'production' })).toBe('https://mine.example');
    expect(siteAddress({ ...vercel, VERCEL_ENV: 'production' })).toBe('https://harbor.example');
    expect(siteAddress({ ...vercel, VERCEL_ENV: 'preview' })).toBe('https://branch.example');
    expect(siteAddress({ VERCEL_ENV: 'preview', VERCEL_URL: 'one.example' })).toBe('https://one.example');
    expect(siteAddress({})).toBeUndefined();
  });
});

/** ChatGPT signs its sign-in for one server. FrontMCP refuses it while the address follows the request. */
describe('a server that knows its address', () => {
  let site: Awaited<ReturnType<typeof openSite>>;

  beforeAll(async () => {
    process.env.SITE_URL = 'https://harbor.example';
    site = await openSite(8);
  });
  afterAll(() => {
    delete process.env.SITE_URL;
    site.close();
  });

  it('says so to every AI app, whatever address a request names', async () => {
    const { GET } = await import('@/app/.well-known/[...path]/route');
    const request = new Request(`${site.origin}/.well-known/oauth-authorization-server/mcp`, { headers: { host: 'other.example' } });
    const document = (await (await GET(request)).json()) as { issuer: string };
    expect(document.issuer).toBe('https://harbor.example/mcp');
  });
});
