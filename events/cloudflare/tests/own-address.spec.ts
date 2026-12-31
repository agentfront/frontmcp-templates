import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { siteAddress } from '@/lib/site-address';

import { openSite } from './helpers/site';

describe('the address of this site', () => {
  it('is the one in the settings, and nothing while you develop', () => {
    expect(siteAddress({ SITE_URL: 'https://mine.example/start' })).toBe('https://mine.example');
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
