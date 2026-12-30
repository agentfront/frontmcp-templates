import { NextResponse, type NextRequest } from 'next/server';

import { isFromThisSite } from '@/harbor/access';
import { harborOf } from '@/harbor/cookies';
import { openHarbor } from '@/harbor/harbor';
import { viewHarbor } from '@/harbor/view-harbor';

/** Sends every ship out again, and empties the page's inbox. Who asked about a ship is still told about it. */
export async function POST(request: NextRequest) {
  const id = await harborOf(request);
  if (!isFromThisSite(request) || !id) return NextResponse.json({ message: 'This harbor can not be emptied.' }, { status: 403 });
  await openHarbor(id)?.clear();
  return NextResponse.json(await viewHarbor(id));
}
