import { createHash, randomBytes } from 'node:crypto';

import type { Browser } from './site';

export const CHATGPT = 'https://chatgpt.com/connector_platform_oauth_redirect';
const FORM = { 'content-type': 'application/x-www-form-urlencoded' };

const read = async (address: string) => {
  const response = await fetch(address);
  if (!response.ok) throw new Error(`${address} answered ${response.status}`);
  return (await response.json()) as Record<string, string & string[]>;
};

/** Finds the way to the sign-in by the rules alone, from a refused request on: RFC 9728, then RFC 8414. */
export async function discover(site: string) {
  const refused = await fetch(`${site}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  const resource = await read(/resource_metadata="([^"]+)"/.exec(refused.headers.get('www-authenticate') ?? '')![1]!);
  const issuer = new URL(resource.authorization_servers![0]!);
  const path = issuer.pathname === '/' ? '' : issuer.pathname;
  const metadata = await read(`${issuer.origin}/.well-known/oauth-authorization-server${path}`);
  return { resource, metadata };
}

/** An AI app registers itself, as ChatGPT may do. */
export async function register(site: string, redirectUri = CHATGPT, name = 'ChatGPT') {
  const body = JSON.stringify({ client_name: name, redirect_uris: [redirectUri], token_endpoint_auth_method: 'none' });
  const response = await fetch(`${site}/oauth/register`, { method: 'POST', headers: { 'content-type': 'application/json' }, body });
  return { status: response.status, clientId: ((await response.json()) as { client_id: string }).client_id };
}

/** Where the app sends the browser of a person. */
export function startAddress(site: string, clientId: string, redirectUri = CHATGPT) {
  const verifier = randomBytes(32).toString('base64url');
  const code_challenge = createHash('sha256').update(verifier).digest('base64url');
  const query = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, response_type: 'code', scope: 'openid profile email', resource: `${site}/mcp`, code_challenge, code_challenge_method: 'S256', state: 'made-up' });
  return { verifier, path: `/oauth/authorize?${query}` };
}

const attribute = (tag: string, name: string) => new RegExp(`${name}="([^"]*)"`).exec(tag)?.[1]?.replaceAll('&amp;', '&') ?? '';

/** What a person sees, and what the form would send. */
export function readForm(page: string) {
  const form = /<form[^>]*>/.exec(page)?.[0] ?? '';
  const hidden = [...page.matchAll(/<input[^>]*type="hidden"[^>]*>/g)].map(([tag]) => [attribute(tag, 'name'), attribute(tag, 'value')]);
  return { action: attribute(form, 'action'), fields: Object.fromEntries(hidden) as Record<string, string> };
}

export const send = (browser: Browser, page: string, fields: Record<string, string> = {}, origin?: string) => {
  const form = readForm(page);
  return browser.fetch(form.action, { method: 'POST', headers: FORM, body: new URLSearchParams({ ...form.fields, ...fields }).toString(), origin });
};

/** The app changes the code it got for a key. */
export async function getKey(site: string, clientId: string, answer: Response, verifier: string, redirectUri = CHATGPT) {
  const code = new URL(answer.headers.get('location')!).searchParams.get('code')!;
  const body = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, grant_type: 'authorization_code', code, code_verifier: verifier });
  const response = await fetch(`${site}/oauth/token`, { method: 'POST', headers: FORM, body });
  return (await response.json()) as { access_token?: string; refresh_token?: string; error?: string };
}

export async function refreshKey(site: string, clientId: string, refresh_token: string) {
  const body = new URLSearchParams({ client_id: clientId, grant_type: 'refresh_token', refresh_token });
  return (await (await fetch(`${site}/oauth/token`, { method: 'POST', headers: FORM, body })).json()) as { access_token?: string };
}
