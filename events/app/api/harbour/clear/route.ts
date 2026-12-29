import { NextResponse, type NextRequest } from 'next/server';

import { isFromThisSite } from '@/harbour/access';
import { harbourOf } from '@/harbour/cookies';
import { openHarbour } from '@/harbour/harbour';
import { viewHarbour } from '@/harbour/view-harbour';

/** Sends every ship out again, and empties the page's inbox. Who asked about a ship is still told about it. */
export async function POST(request: NextRequest) {
  const id = await harbourOf(request);
  if (!isFromThisSite(request) || !id) return NextResponse.json({ message: 'This harbour can not be emptied.' }, { status: 403 });
  await openHarbour(id)?.clear();
  return NextResponse.json(await viewHarbour(id));
}
