import { NextResponse, type NextRequest } from 'next/server';

import { isFromThisSite } from '@/harbour/access';
import { harbourOf } from '@/harbour/cookies';
import { inboxOf, signInPageApp } from '@/harbour/page-app';
import { isWithinLimit } from '@/harbour/limits';
import { HOW_TO_FIX, whatIsMissing } from '@/harbour/setup';
import { originOf } from '@/lib/origin';

const refuse = (status: number, message: string) => NextResponse.json({ message }, { status });

/** Gives the page what an AI app holds after a sign-in: a token for one hour, and an inbox for signed letters. */
export async function POST(request: NextRequest) {
  if (!isFromThisSite(request)) return refuse(403, 'This request came from another site.');
  const missing = whatIsMissing();
  if (missing) return refuse(503, HOW_TO_FIX[missing]);
  const harbour = await harbourOf(request);
  if (!harbour) return refuse(401, 'This browser has no harbour yet. Reload the page.');
  if (!(await isWithinLimit('page', request))) return refuse(429, 'Too many visits at once. Wait a minute.');
  const origin = originOf(request);
  return NextResponse.json({ accessToken: await signInPageApp(origin, harbour), inbox: inboxOf(origin, harbour) }, { headers: { 'Cache-Control': 'no-store' } });
}
