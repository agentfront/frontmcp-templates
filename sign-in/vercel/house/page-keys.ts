import type { NextRequest, NextResponse } from 'next/server';

import type { Holder, OpenedKey, Person } from '@/lib/house-view';

import { demoPeople } from './demo-people';
import { seal, unseal } from './secrets';
import { signInMode } from './setup';
import { siteAddress } from './site-address';
import { whoAsks, type Claims } from './who-asks';

/**
 * The keys of this page. They stay on the server's side: the browser only keeps them sealed, in a cookie that scripts
 * can't read and other sites can't send. What is in the cookie opens nothing but this page.
 */
const isSecure = () => siteAddress().startsWith('https:');
const nameOf = (what: string) => `${isSecure() ? '__Host-' : ''}house-${what}`;
const cookieOf = (holder: Holder) => nameOf(`key-${holder}`);

/** The people this page can hold keys for. With a real provider, that is only the visitor. */
export const holders = (): Holder[] => (signInMode() === 'demo' ? demoPeople.map(({ id }) => id) : ['me']);
export const findHolder = (name: string): Holder | undefined => holders().find((holder) => holder === name);

export function claimsOf(token: string): Claims {
  try {
    return JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString()) as Claims;
  } catch {
    return {};
  }
}

export function keyOf(request: NextRequest, holder: Holder): string | undefined {
  const token = unseal(request.cookies.get(cookieOf(holder))?.value ?? '', cookieOf(holder));
  return token && Number(claimsOf(token).exp) * 1000 > Date.now() ? token : undefined;
}

const COOKIE = { httpOnly: true, path: '/' } as const;

export function keepKey(response: NextResponse, holder: Holder, token: string): NextResponse {
  const maxAge = Number(claimsOf(token).exp) - Math.floor(Date.now() / 1000);
  response.cookies.set(cookieOf(holder), seal(token, cookieOf(holder)), { ...COOKIE, sameSite: 'strict', secure: isSecure(), maxAge });
  return response;
}

export function dropKeys(response: NextResponse): NextResponse {
  for (const holder of holders()) response.cookies.set(cookieOf(holder), '', { ...COOKIE, sameSite: 'strict', secure: isSecure(), maxAge: 0 });
  return response;
}

/** What the page has to remember while the visitor is at the provider. */
export interface Started {
  state: string;
  verifier: string;
}

const STARTED_SECONDS = 10 * 60;

/** This cookie is `lax`, because the visitor comes back from another site. */
export function rememberStart(response: NextResponse, started: Started): NextResponse {
  response.cookies.set(nameOf('started'), seal(JSON.stringify(started), 'started'), { ...COOKIE, sameSite: 'lax', secure: isSecure(), maxAge: STARTED_SECONDS });
  return response;
}

export function readStart(request: NextRequest): Started | undefined {
  const text = unseal(request.cookies.get(nameOf('started'))?.value ?? '', 'started');
  return text === undefined ? undefined : (JSON.parse(text) as Started);
}

export function forgetStart(response: NextResponse): NextResponse {
  response.cookies.set(nameOf('started'), '', { ...COOKIE, sameSite: 'lax', secure: isSecure(), maxAge: 0 });
  return response;
}

const SHOWN_LETTERS = 14;
const textOf = (value: unknown) => (typeof value === 'string' ? value : undefined);

function openKey(token: string): OpenedKey {
  const claims = claimsOf(token);
  return {
    name: textOf(claims.name),
    email: textOf(claims.email),
    isEmailChecked: claims.email_verified !== false,
    sub: String(claims.sub),
    server: String([claims.aud].flat()[0]),
    madeBy: String(claims.iss),
    madeAt: Number(claims.iat) * 1000,
    until: Number(claims.exp) * 1000,
    start: token.slice(0, SHOWN_LETTERS),
    length: token.length,
  };
}

/** A person as the page shows them. The key itself never leaves the server. */
export function describePerson(holder: Holder, token: string): Person {
  const key = openKey(token);
  const resident = whoAsks(claimsOf(token));
  const name = demoPeople.find(({ id }) => id === holder)?.name ?? key.name ?? key.email ?? 'You';
  return { holder, name, apartment: resident?.apartment, isCaretaker: Boolean(resident?.isCaretaker), key };
}
