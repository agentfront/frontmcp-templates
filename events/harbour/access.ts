import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

import type { Mode } from '@/lib/harbour-view';
import { originOf } from '@/lib/origin';

import { openStore } from './open-store';
import { MAIN_HARBOUR } from './store';

/**
 * Whose harbour it is. The address of the server, the id of a harbour and the link to the sign-in page are no secrets,
 * so none of them opens one. Only a cookie does, which scripts, other sites and the model never see.
 */
export const HARBOUR_COOKIE = 'harbour';
export const MASTER_COOKIE = 'harbour-master';

/** With a password there is one harbour. Without one, every visitor gets a harbour of their own. */
export const modeOf = (env: NodeJS.ProcessEnv = process.env): Mode => (env.HARBOUR_PASSWORD ? 'password' : 'private');

const HARBOUR_ID = /^[0-9a-f]{32}$/;
const SECRET = /^[\w-]{43}$/;

export const createSecret = () => randomBytes(32).toString('base64url');

/** The public id of a harbour. The secret can't be found from it, so it may stand in an address and in a token. */
export const harbourIdOf = (secret: string) => createHash('sha256').update(`harbour:${secret}`).digest('hex').slice(0, 32);

export const isHarbour = (id: string) => (modeOf() === 'password' ? id === MAIN_HARBOUR : HARBOUR_ID.test(id));

export const SIGNED_IN_SECONDS = 12 * 60 * 60;

export const SHORTEST_PASSWORD = 12;

/** Compares hashes of both, so the time it takes says nothing about how much was right. */
function isSame(one: string, other: string): boolean {
  const hash = (text: string) => createHash('sha256').update(text).digest();
  return timingSafeEqual(hash(one), hash(other));
}

export const isPassword = (typed: string, env: NodeJS.ProcessEnv = process.env) => isSame(typed, env.HARBOUR_PASSWORD ?? '') && Boolean(env.HARBOUR_PASSWORD);

/** What the store keeps of a sign-in. A new password changes it, so it ends every older sign-in. */
const sessionKeyOf = (secret: string) => createHmac('sha256', process.env.HARBOUR_PASSWORD!).update(secret).digest('hex');

/** Signs the harbour master in. Only the store can confirm the cookie, so nobody can guess the password by making one up. */
export async function startSession(): Promise<string | undefined> {
  const store = openStore();
  const secret = createSecret();
  await store?.startSession(sessionKeyOf(secret), SIGNED_IN_SECONDS);
  return store && secret;
}

export async function endSession(secret = ''): Promise<void> {
  if (modeOf() === 'password' && SECRET.test(secret)) await openStore()?.endSession(sessionKeyOf(secret));
}

/** The harbour this browser holds the key to, or nothing. */
export async function harbourOfBrowser(readCookie: (name: string) => string | undefined): Promise<string | undefined> {
  const hasPassword = modeOf() === 'password';
  const secret = readCookie(hasPassword ? MASTER_COOKIE : HARBOUR_COOKIE) ?? '';
  if (!SECRET.test(secret)) return undefined;
  if (!hasPassword) return harbourIdOf(secret);
  return (await openStore()?.hasSession(sessionKeyOf(secret))) ? MAIN_HARBOUR : undefined;
}

/** A browser says which site a request comes from. Another site can't make this one change anything (CSRF). */
export function isFromThisSite(request: Request): boolean {
  const origin = request.headers.get('origin') ?? '';
  return URL.canParse(origin) && new URL(origin).host === new URL(originOf(request)).host;
}
