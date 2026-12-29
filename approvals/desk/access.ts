import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

import { originOf } from '@/lib/origin';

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
const DESK_SECRET = /^[\w-]{43}$/;

export const createDeskSecret = () => randomBytes(32).toString('base64url');

/** The public id of a desk. The secret can't be found from it, so it may stand in an address. */
export const deskIdOf = (secret: string) => createHash('sha256').update(`desk:${secret}`).digest('hex').slice(0, 32);

export const isVisitorDesk = (id: string) => modeOf() === 'private' && DESK_ID.test(id);

export const SIGNED_IN_SECONDS = 12 * 60 * 60;

export const SHORTEST_PASSWORD = 12;

/** Slow on purpose, so a stolen cookie is no quick way to guess the password. */
let signingKey: { password: string; key: Buffer } | undefined;
function keyFor(password: string): Buffer {
  if (signingKey?.password !== password) signingKey = { password, key: scryptSync(password, 'frontmcp-approvals-cookie', 32) };
  return signingKey.key;
}

const sign = (text: string, password: string) => createHmac('sha256', keyFor(password)).update(text).digest('base64url');

/** Compares hashes of both, so the time it takes says nothing about how much was right. */
function isSame(one: string, other: string): boolean {
  const hash = (text: string) => createHash('sha256').update(text).digest();
  return timingSafeEqual(hash(one), hash(other));
}

export const isPassword = (typed: string, env: NodeJS.ProcessEnv = process.env) => isSame(typed, env.APPROVER_PASSWORD ?? '') && Boolean(env.APPROVER_PASSWORD);

/** A signed cookie for the approver. A new password makes every older one useless. */
export function createApproverCookie(now = Date.now()): string {
  const expiresAt = String(now + SIGNED_IN_SECONDS * 1_000);
  return `${expiresAt}.${sign(expiresAt, process.env.APPROVER_PASSWORD!)}`;
}

function isApproverCookie(cookie: string, now: number): boolean {
  const [expiresAt = '', signature = ''] = cookie.split('.');
  return isSame(signature, sign(expiresAt, process.env.APPROVER_PASSWORD!)) && now < Number(expiresAt);
}

/** The desk this browser may decide for, or nothing. */
export function deskOfBrowser(readCookie: (name: string) => string | undefined, now = Date.now()): string | undefined {
  if (modeOf() === 'password') return isApproverCookie(readCookie(APPROVER_COOKIE) ?? '', now) ? MAIN_DESK : undefined;
  const secret = readCookie(DESK_COOKIE) ?? '';
  return DESK_SECRET.test(secret) ? deskIdOf(secret) : undefined;
}

/** A browser says which site a request comes from. Another site can't make this one decide (CSRF). */
export function isFromThisSite(request: Request): boolean {
  const origin = request.headers.get('origin') ?? '';
  return URL.canParse(origin) && new URL(origin).host === new URL(originOf(request)).host;
}
