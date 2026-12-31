import { NextResponse, type NextRequest } from 'next/server';

import { isFromThisSite } from '@/harbor/access';
import { harborOf } from '@/harbor/cookies';
import { inboxOf, signInPageApp } from '@/harbor/page-app';
import { isWithinLimit } from '@/harbor/limits';
import { HOW_TO_FIX, whatIsMissing } from '@/harbor/setup';
import { originOf } from '@/lib/origin';

const refuse = (status: number, message: string) => NextResponse.json({ message }, { status });

/** Gives the page what an AI app holds after a sign-in: a token for one hour, and an inbox for signed letters. */
export async function POST(request: NextRequest) {
  if (!isFromThisSite(request)) return refuse(403, 'This request came from another site.');
  const missing = whatIsMissing();
  if (missing) return refuse(503, HOW_TO_FIX[missing]);
  const harbor = await harborOf(request);
  if (!harbor) return refuse(401, 'This browser has no harbor yet. Reload the page.');
  if (!(await isWithinLimit('page', request))) return refuse(429, 'Too many visits at once. Wait a minute.');
  const origin = originOf(request);
  return NextResponse.json({ accessToken: await signInPageApp(origin, harbor), inbox: inboxOf(origin, harbor) }, { headers: { 'Cache-Control': 'no-store' } });
}
