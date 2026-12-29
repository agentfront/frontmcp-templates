import { NextResponse, type NextRequest } from 'next/server';

import { describePerson, dropKeys, holders, keyOf } from '@/house/page-keys';
import { signInMode, whatIsMissing } from '@/house/setup';
import { isFromThisSite } from '@/house/site-address';
import { refuse, show } from '@/lib/answers';
import type { PageView } from '@/lib/house-view';

/** Whose keys this browser holds, and what stands in them. */
export async function GET(request: NextRequest) {
  const people = holders().flatMap((holder) => {
    const token = keyOf(request, holder);
    return token ? [describePerson(holder, token)] : [];
  });
  return show({ mode: signInMode(), missing: whatIsMissing(), people } satisfies PageView);
}

/** Forgets the keys of this browser. An AI app that is connected keeps its own. */
export async function DELETE(request: NextRequest) {
  if (!isFromThisSite(request)) return refuse(403, 'This request came from another site.');
  return dropKeys(new NextResponse(null, { status: 204 }));
}
