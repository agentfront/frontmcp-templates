import type { NextRequest, NextResponse } from 'next/server';

import { originOf } from '@/lib/origin';

import { HARBOR_COOKIE, harborOfBrowser, MASTER_COOKIE, SIGNED_IN_SECONDS } from './access';

const YEAR = 365 * 24 * 60 * 60;

function setCookie(response: NextResponse, request: NextRequest, name: string, value: string, maxAge: number): NextResponse {
  const secure = originOf(request).startsWith('https:');
  response.cookies.set(name, value, { httpOnly: true, sameSite: 'strict', secure, path: '/', maxAge });
  return response;
}

/** Gives this browser the key to a harbor of its own. */
export const giveHarbor = (response: NextResponse, request: NextRequest, secret: string) => setCookie(response, request, HARBOR_COOKIE, secret, YEAR);

/** Keeps the harbor master signed in, or signs them out without a secret. */
export const keepSignedIn = (response: NextResponse, request: NextRequest, secret = '') => setCookie(response, request, MASTER_COOKIE, secret, secret ? SIGNED_IN_SECONDS : 0);

export const harborOf = (request: NextRequest) => harborOfBrowser((name) => request.cookies.get(name)?.value);
