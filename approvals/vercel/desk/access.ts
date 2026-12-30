import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

import { originOf } from '@/lib/origin';

import { openStore } from './open-store';
import { MAIN_DESK } from './store';

/**
 * Who may say yes. The model sees the MCP address and the approval page, so neither of them gives that right.
 * Only a cookie does, which scripts, other sites and the model never see.
 */
export const DESK_COOKIE = 'desk';
export const APPROVER_COOKIE = 'approver';

export type Mode = 'private' | 'password';

/** With a password there is one desk. Without one, every visitor gets a desk of their own. */
export const modeOf = (env: NodeJS.ProcessEnv = process.env): Mode => (env.APPROVER_PASSWORD ? 'password' : 'private');

const DESK_ID = /^[0-9a-f]{32}$/;
const SECRET = /^[\w-]{43}$/;

export const createSecret = () => randomBytes(32).toString('base64url');

/** The public id of a desk. The secret can't be found from it, so it may stand in an address. */
export const deskIdOf = (secret: string) => createHash('sha256').update(`desk:${secret}`).digest('hex').slice(0, 32);

export const isVisitorDesk = (id: string) => modeOf() === 'private' && DESK_ID.test(id);

export const SIGNED_IN_SECONDS = 12 * 60 * 60;

export const SHORTEST_PASSWORD = 12;

/** Compares hashes of both, so the time it takes says nothing about how much was right. */
function isSame(one: string, other: string): boolean {
  const hash = (text: string) => createHash('sha256').update(text).digest();
  return timingSafeEqual(hash(one), hash(other));
}

export const isPassword = (typed: string, env: NodeJS.ProcessEnv = process.env) => isSame(typed, env.APPROVER_PASSWORD ?? '') && Boolean(env.APPROVER_PASSWORD);

/** What the store keeps of a sign-in. A new password changes it, so it ends every older sign-in. */
const sessionKeyOf = (secret: string) => createHmac('sha256', process.env.APPROVER_PASSWORD!).update(secret).digest('hex');

/** Signs the approver in. Only the store can confirm the cookie, so nobody can guess the password by making one up. */
export async function startSession(): Promise<string | undefined> {
  const store = openStore();
  const secret = createSecret();
  await store?.startSession(sessionKeyOf(secret), SIGNED_IN_SECONDS);
  return store && secret;
}

export async function endSession(secret = ''): Promise<void> {
  if (modeOf() === 'password' && SECRET.test(secret)) await openStore()?.endSession(sessionKeyOf(secret));
}

/** The desk this browser may decide for, or nothing. */
export async function deskOfBrowser(readCookie: (name: string) => string | undefined): Promise<string | undefined> {
  const hasPassword = modeOf() === 'password';
  const secret = readCookie(hasPassword ? APPROVER_COOKIE : DESK_COOKIE) ?? '';
  if (!SECRET.test(secret)) return undefined;
  if (!hasPassword) return deskIdOf(secret);
  return (await openStore()?.hasSession(sessionKeyOf(secret))) ? MAIN_DESK : undefined;
}

/** A browser says which site a request comes from. Another site can't make this one decide (CSRF). */
export function isFromThisSite(request: Request): boolean {
  const origin = request.headers.get('origin') ?? '';
  return URL.canParse(origin) && new URL(origin).host === new URL(originOf(request)).host;
}
