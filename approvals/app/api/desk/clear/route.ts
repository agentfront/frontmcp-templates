import { NextResponse, type NextRequest } from 'next/server';

import { deskOfBrowser, isFromThisSite, modeOf } from '@/desk/access';
import { openDesk } from '@/desk/refunds';
import { viewDesk } from '@/desk/view-desk';

/** Empties a visitor's own desk, to start again. The desk of a real deployment can't be emptied: it knows what was paid. */
export async function POST(request: NextRequest) {
  const desk = await deskOfBrowser((name) => request.cookies.get(name)?.value);
  if (!isFromThisSite(request) || modeOf() === 'password' || !desk) {
    return NextResponse.json({ message: 'This desk can not be emptied.' }, { status: 403 });
  }
  await openDesk(desk)?.clear();
  return NextResponse.json(await viewDesk(desk));
}
