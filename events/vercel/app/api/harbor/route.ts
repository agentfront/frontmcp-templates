import { NextResponse, type NextRequest } from 'next/server';

import { createSecret, endSession, harborIdOf, isFromThisSite, isPassword, MASTER_COOKIE, modeOf, SHORTEST_PASSWORD, startSession } from '@/harbor/access';
import { giveHarbor, harborOf, keepSignedIn } from '@/harbor/cookies';
import { isWithinLimit } from '@/harbor/limits';
import { HOW_TO_FIX, whatIsMissing } from '@/harbor/setup';
import { MAIN_HARBOR } from '@/harbor/store';
import { viewHarbor } from '@/harbor/view-harbor';

const NEVER_STORE = { 'Cache-Control': 'no-store' };

const refuse = (status: number, message: string) => NextResponse.json({ message }, { status, headers: NEVER_STORE });
const show = async (harbor: string) => NextResponse.json(await viewHarbor(harbor), { headers: NEVER_STORE });

/** The harbor of this browser, or what it needs to open one. */
export async function GET(request: NextRequest) {
  const harbor = await harborOf(request);
  if (harbor) return show(harbor);
  const mode = modeOf();
  return NextResponse.json({ mode, needs: mode === 'password' ? 'password' : 'harbor' }, { headers: NEVER_STORE });
}

/** Opens a visitor's own harbor, or signs the harbor master in. */
export async function POST(request: NextRequest) {
  if (!isFromThisSite(request)) return refuse(403, 'This request came from another site.');
  if (modeOf() === 'password') return signIn(request);
  const known = await harborOf(request);
  if (known) return show(known);
  const secret = createSecret();
  return giveHarbor(await show(harborIdOf(secret)), request, secret);
}

async function signIn(request: NextRequest) {
  const missing = whatIsMissing();
  if (missing) return refuse(503, HOW_TO_FIX[missing]);
  if (process.env.HARBOR_PASSWORD!.length < SHORTEST_PASSWORD) {
    return refuse(503, `HARBOR_PASSWORD needs at least ${SHORTEST_PASSWORD} characters. Nobody can sign in until then.`);
  }
  const body = (await request.json().catch(() => undefined)) as { password?: unknown } | undefined;
  if (!(await isWithinLimit('sign-in', request))) return refuse(429, 'Too many tries. Wait 15 minutes.');
  if (typeof body?.password !== 'string' || !isPassword(body.password)) return refuse(401, 'This is not the password.');
  return keepSignedIn(await show(MAIN_HARBOR), request, await startSession());
}

/** Signs the harbor master out. A visitor's harbor stays, because losing its cookie would lose the harbor. */
export async function DELETE(request: NextRequest) {
  if (!isFromThisSite(request)) return refuse(403, 'This request came from another site.');
  await endSession(request.cookies.get(MASTER_COOKIE)?.value);
  return keepSignedIn(new NextResponse(null, { status: 204 }), request);
}
