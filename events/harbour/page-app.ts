import { createHash, randomBytes } from 'node:crypto';

import { PAGE_APP } from '@/mcp/ai-apps';
import { handleServerRequest } from '@/mcp/server';

import { secretFor } from './secrets';

const FORM = 'application/x-www-form-urlencoded';

/** Signs the page's own chat in, step by step as ChatGPT does it, but without the network in between. */
export async function signInPageApp(origin: string, harbour: string): Promise<string> {
  const ask = (path: string, init?: RequestInit) => handleServerRequest(new Request(origin + path, init), { harbour, isThisApp: true });
  const verifier = randomBytes(32).toString('base64url');
  const client = { client_id: PAGE_APP.clientId, redirect_uri: PAGE_APP.redirectUri };
  const challenge = createHash('sha256').update(verifier).digest('base64url');

  const page = await ask(`/oauth/authorize?${new URLSearchParams({ ...client, response_type: 'code', code_challenge: challenge })}`);
  const signIn = /name="pending_auth_id" value="([\w-]+)"/.exec(await page.text())?.[1] ?? '';
  const Cookie = page.headers.getSetCookie().map((cookie) => cookie.split(';')[0]).join('; ');

  const answer = await ask('/oauth/callback', { method: 'POST', headers: { 'Content-Type': FORM, Cookie, Origin: origin }, body: new URLSearchParams({ pending_auth_id: signIn }) });
  const code = new URL(answer.headers.get('location') ?? origin).searchParams.get('code') ?? '';

  const grant = new URLSearchParams({ ...client, grant_type: 'authorization_code', code, code_verifier: verifier });
  const tokens = await ask('/oauth/token', { method: 'POST', headers: { 'Content-Type': FORM }, body: grant });
  if (!tokens.ok) throw new Error(`the page could not sign in: ${tokens.status} ${await tokens.text()}`);
  return ((await tokens.json()) as { access_token: string }).access_token;
}

/** The secret this harbour's letters to the page are signed with. An AI app makes up its own, in the same form. */
export const letterSecretOf = (harbour: string) => `whsec_${secretFor(`letters:${harbour}`).toString('base64')}`;

/** Where the page gets its letters. */
export const inboxOf = (origin: string, harbour: string) => ({ url: `${origin}/api/app/letters/${harbour}`, secret: letterSecretOf(harbour) });
