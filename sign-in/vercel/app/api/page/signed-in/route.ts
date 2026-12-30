import { NextResponse, type NextRequest } from 'next/server';

import { forgetStart, keepKey, readStart } from '@/house/page-keys';
import { fetchKey } from '@/house/page-sign-in';
import { signInMode } from '@/house/setup';
import { siteAddress } from '@/house/site-address';

const goTo = (path: string) => forgetStart(NextResponse.redirect(siteAddress() + path, { status: 303, headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } }));

/** Where the visitor comes back to after the sign-in at your provider. Only the browser that started it gets the key. */
export async function GET(request: NextRequest) {
  const started = readStart(request);
  const { searchParams } = request.nextUrl;
  const code = searchParams.get('code');
  if (signInMode() !== 'provider' || !started || !code || searchParams.get('state') !== started.state) return goTo('/?sign-in=failed#answers');
  try {
    return keepKey(goTo('/'), 'me', await fetchKey(code, started.verifier));
  } catch (error) {
    console.error((error as Error).message);
    return goTo('/?sign-in=failed#answers');
  }
}
