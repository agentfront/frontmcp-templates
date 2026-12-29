import { NextResponse, type NextRequest } from 'next/server';

import { createSecret, endSession, harbourIdOf, isFromThisSite, isPassword, MASTER_COOKIE, modeOf, SHORTEST_PASSWORD, startSession } from '@/harbour/access';
import { giveHarbour, harbourOf, keepSignedIn } from '@/harbour/cookies';
import { isWithinLimit } from '@/harbour/limits';
import { HOW_TO_FIX, whatIsMissing } from '@/harbour/setup';
import { MAIN_HARBOUR } from '@/harbour/store';
import { viewHarbour } from '@/harbour/view-harbour';

const NEVER_STORE = { 'Cache-Control': 'no-store' };

const refuse = (status: number, message: string) => NextResponse.json({ message }, { status, headers: NEVER_STORE });
const show = async (harbour: string) => NextResponse.json(await viewHarbour(harbour), { headers: NEVER_STORE });

/** The harbour of this browser, or what it needs to open one. */
export async function GET(request: NextRequest) {
  const harbour = await harbourOf(request);
  if (harbour) return show(harbour);
  const mode = modeOf();
  return NextResponse.json({ mode, needs: mode === 'password' ? 'password' : 'harbour' }, { headers: NEVER_STORE });
}

/** Opens a visitor's own harbour, or signs the harbour master in. */
export async function POST(request: NextRequest) {
  if (!isFromThisSite(request)) return refuse(403, 'This request came from another site.');
  if (modeOf() === 'password') return signIn(request);
  const known = await harbourOf(request);
  if (known) return show(known);
  const secret = createSecret();
  return giveHarbour(await show(harbourIdOf(secret)), request, secret);
}

async function signIn(request: NextRequest) {
  const missing = whatIsMissing();
  if (missing) return refuse(503, HOW_TO_FIX[missing]);
  if (process.env.HARBOUR_PASSWORD!.length < SHORTEST_PASSWORD) {
    return refuse(503, `HARBOUR_PASSWORD needs at least ${SHORTEST_PASSWORD} characters. Nobody can sign in until then.`);
  }
  const body = (await request.json().catch(() => undefined)) as { password?: unknown } | undefined;
  if (!(await isWithinLimit('sign-in', request))) return refuse(429, 'Too many tries. Wait 15 minutes.');
  if (typeof body?.password !== 'string' || !isPassword(body.password)) return refuse(401, 'This is not the password.');
  return keepSignedIn(await show(MAIN_HARBOUR), request, await startSession());
}

/** Signs the harbour master out. A visitor's harbour stays, because losing its cookie would lose the harbour. */
export async function DELETE(request: NextRequest) {
  if (!isFromThisSite(request)) return refuse(403, 'This request came from another site.');
  await endSession(request.cookies.get(MASTER_COOKIE)?.value);
  return keepSignedIn(new NextResponse(null, { status: 204 }), request);
}
