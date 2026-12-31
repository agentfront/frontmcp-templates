import { createHash, randomBytes } from 'node:crypto';

import { pageApp } from '@/mcp/ai-apps';
import { handleServerRequest } from '@/mcp/server';

import type { DemoId } from './demo-people';
import type { Started } from './page-keys';
import { siteAddress } from './site-address';

const FORM = 'application/x-www-form-urlencoded';

const ask = (path: string, init?: RequestInit) => handleServerRequest(new Request(siteAddress() + path, init));
const random = () => randomBytes(32).toString('base64url');

/** Where a sign-in begins, for this page as for every AI app. */
export function startSignIn(): Started & { path: string } {
  const [state, verifier] = [random(), random()];
  const { clientId, redirectUri } = pageApp();
  const query = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid profile email',
    resource: `${siteAddress()}/mcp`,
    state,
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
  });
  return { state, verifier, path: `/oauth/authorize?${query}` };
}

/** Gets the key for a code. A code works once, and only together with the verifier of the same sign-in. */
export async function fetchKey(code: string, verifier: string): Promise<string> {
  const { clientId, redirectUri } = pageApp();
  const body = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, grant_type: 'authorization_code', code, code_verifier: verifier });
  const response = await ask('/oauth/token', { method: 'POST', headers: { 'Content-Type': FORM }, body });
  if (!response.ok) throw new Error(`the page got no key: ${response.status}`);
  return ((await response.json()) as { access_token: string }).access_token;
}

/** DEMO: signs one of the made-up people in, step by step as an AI app does it, but without the network in between. */
export async function signInDemoPerson(person: DemoId): Promise<string> {
  const { path, verifier } = startSignIn();
  const page = await ask(path);
  if (!page.ok) throw new Error(`the sign-in page answered ${page.status}`);
  const signIn = /name="pending_auth_id" value="([\w-]+)"/.exec(await page.text())?.[1] ?? '';
  const Cookie = page.headers.getSetCookie().map((cookie) => cookie.split(';')[0]).join('; ');
  const answer = await ask('/oauth/callback', {
    method: 'POST',
    headers: { 'Content-Type': FORM, Cookie, Origin: siteAddress() },
    body: new URLSearchParams({ pending_auth_id: signIn, person }),
  });
  const code = new URL(answer.headers.get('location') ?? siteAddress()).searchParams.get('code');
  if (!code) throw new Error(`the page could not sign in: ${answer.status}`);
  return fetchKey(code, verifier);
}
