import { NextResponse } from 'next/server';

import { explain, whatIsMissing } from '@/house/setup';
import { isFromThisSite, siteAddress } from '@/house/site-address';

const NEVER_STORE = { 'Cache-Control': 'no-store' };

export const show = (body: unknown) => NextResponse.json(body, { headers: NEVER_STORE });
export const refuse = (status: number, message: string) => NextResponse.json({ message }, { status, headers: NEVER_STORE });

/** What every route that does something checks first: the server is ready, and the request comes from this page. */
export function refuseEarly(request: Request): NextResponse | undefined {
  const missing = whatIsMissing();
  if (missing) return refuse(503, explain(missing));
  return isFromThisSite(request) ? undefined : refuse(403, `This works only on ${siteAddress()}.`);
}
