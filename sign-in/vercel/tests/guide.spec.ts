import 'reflect-metadata';

import { App, FrontMcpInstance } from '@frontmcp/sdk';
import { expect, it } from 'vitest';

import { GetMyParcelsTool } from '@/guide/get-my-parcels';
import { sourceOf, sourceOfGuide, sourcesOfTools } from '@/lib/source';

/** What the tool of the page answers somebody with these claims. */
async function parcelsOf(sub: string) {
  @App({ id: 'guide', name: 'Guide', tools: [GetMyParcelsTool] })
  class GuideApp {}
  const issuer = 'http://localhost:9';
  const handler = await FrontMcpInstance.createFetchHandler({
    info: { name: 'guide', version: '1.0.0' },
    apps: [GuideApp],
    auth: { mode: 'local', local: { issuer }, authenticate: async () => ({ ok: true as const, sub }), dcr: { enabled: true, clients: [{ clientId: 'test', redirectUris: ['http://localhost:9/back'] }] } },
    http: { entryPath: '/mcp' },
    transport: { protocol: 'stateless-api' },
    storage: { memory: 'acknowledged' },
  });
  const form = { 'content-type': 'application/x-www-form-urlencoded', origin: issuer };
  const ask = (path: string, init?: RequestInit) => handler(new Request(issuer + path, init));
  const client = { client_id: 'test', redirect_uri: 'http://localhost:9/back' };
  const page = await ask(`/oauth/authorize?${new URLSearchParams({ ...client, response_type: 'code', code_challenge: 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM', code_challenge_method: 'S256' })}`);
  const id = /name="pending_auth_id" value="([\w-]+)"/.exec(await page.text())![1]!;
  const cookie = page.headers.getSetCookie().map((text) => text.split(';')[0]).join('; ');
  const back = await ask('/oauth/callback', { method: 'POST', headers: { ...form, cookie }, body: new URLSearchParams({ pending_auth_id: id, email: 'x@example.com' }) });
  const code = new URL(back.headers.get('location')!).searchParams.get('code')!;
  const tokens = (await (await ask('/oauth/token', { method: 'POST', headers: form, body: new URLSearchParams({ ...client, grant_type: 'authorization_code', code, code_verifier: 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk' }) })).json()) as { access_token: string };
  const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${tokens.access_token}` };
  const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_my_parcels', arguments: {} } });
  return (await ask('/mcp', { method: 'POST', headers, body })).text();
}

it('the tool the page teaches knows who asks, too', async () => {
  const [mia, theo, stranger] = [await parcelsOf('demo:mia'), await parcelsOf('demo:theo'), await parcelsOf('demo:zoe')];
  expect(mia).toContain('Lisbon');
  expect(mia).not.toContain('Detroit');
  expect(theo).toContain('Detroit');
  expect(stranger).toContain('you are not on the list of this house');
});

it('shows the code as it runs', () => {
  expect(sourceOf('mcp/sign-in.ts').code).toContain("mode: 'local' as const");
  expect(sourceOf('mcp/tools/get-my-mail.ts').code).toContain('inputSchema: {}');
  expect(sourceOf('house/who-asks.ts').code).toContain('claims.email_verified === false');
  expect(sourcesOfTools().find_full_mailboxes!.code).toContain("authorities: { roles: { any: ['caretaker'] } }");
  expect(sourceOfGuide('get-my-parcels.ts', 'mcp/tools/get-my-parcels.ts')).toMatchObject({ path: 'mcp/tools/get-my-parcels.ts', code: expect.stringContaining('GetMyParcelsTool') });
});
