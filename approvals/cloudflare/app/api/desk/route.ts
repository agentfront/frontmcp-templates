import { NextResponse, type NextRequest } from 'next/server';

import {
  APPROVER_COOKIE, createSecret, DESK_COOKIE, deskIdOf, deskOfBrowser, endSession, isFromThisSite, isPassword, modeOf, SHORTEST_PASSWORD, SIGNED_IN_SECONDS, startSession,
} from '@/desk/access';
import { maySignIn } from '@/desk/sign-in-limits';
import { MAIN_DESK } from '@/desk/store';
import { viewDesk } from '@/desk/view-desk';
import { originOf } from '@/lib/origin';

const NEVER_STORE = { 'Cache-Control': 'no-store' };
const YEAR = 365 * 24 * 60 * 60;

const refuse = (status: number, message: string) => NextResponse.json({ message }, { status, headers: NEVER_STORE });

function withCookie(response: NextResponse, request: NextRequest, name: string, value: string, maxAge: number) {
  const secure = originOf(request).startsWith('https:');
  response.cookies.set(name, value, { httpOnly: true, sameSite: 'strict', secure, path: '/', maxAge });
  return response;
}

/** The desk of this browser, or what it needs to open one. */
export async function GET(request: NextRequest) {
  const desk = await deskOfBrowser((name) => request.cookies.get(name)?.value);
  if (desk) return NextResponse.json(await viewDesk(desk), { headers: NEVER_STORE });
  const mode = modeOf();
  return NextResponse.json({ mode, needs: mode === 'password' ? 'password' : 'desk' }, { headers: NEVER_STORE });
}

/** Opens a visitor's own desk, or signs the approver in. */
export async function POST(request: NextRequest) {
  if (!isFromThisSite(request)) return refuse(403, 'This request came from another site.');
  if (modeOf() === 'password') return signIn(request);
  const known = await deskOfBrowser((name) => request.cookies.get(name)?.value);
  if (known) return NextResponse.json(await viewDesk(known), { headers: NEVER_STORE });
  const secret = createSecret();
  return withCookie(NextResponse.json(await viewDesk(deskIdOf(secret)), { headers: NEVER_STORE }), request, DESK_COOKIE, secret, YEAR);
}

async function signIn(request: NextRequest) {
  if (process.env.APPROVER_PASSWORD!.length < SHORTEST_PASSWORD) {
    return refuse(503, `APPROVER_PASSWORD needs at least ${SHORTEST_PASSWORD} characters. Nobody can sign in until then.`);
  }
  const body = (await request.json().catch(() => undefined)) as { password?: unknown } | undefined;
  if (!(await maySignIn(request))) return refuse(429, 'Too many tries. Wait 15 minutes.');
  if (typeof body?.password !== 'string' || !isPassword(body.password)) return refuse(401, 'This is not the password.');
  const secret = await startSession();
  if (!secret) return refuse(503, 'This deployment has no store, so nobody can sign in. Put the Durable Object back into wrangler.jsonc, and deploy again.');
  return withCookie(NextResponse.json(await viewDesk(MAIN_DESK), { headers: NEVER_STORE }), request, APPROVER_COOKIE, secret, SIGNED_IN_SECONDS);
}

/** Signs the approver out. A visitor's desk stays, because losing its cookie would lose the desk. */
export async function DELETE(request: NextRequest) {
  if (!isFromThisSite(request)) return refuse(403, 'This request came from another site.');
  await endSession(request.cookies.get(APPROVER_COOKIE)?.value);
  return withCookie(new NextResponse(null, { status: 204 }), request, APPROVER_COOKIE, '', 0);
}
