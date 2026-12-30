import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';

import { deskOfBrowser, isFromThisSite } from '@/desk/access';
import { openDesk } from '@/desk/refunds';
import { viewDesk } from '@/desk/view-desk';

const decision = z.object({
  requestId: z.string().max(60),
  isYes: z.boolean(),
  reason: z.string().trim().max(200).optional(),
});

const refuse = (status: number, message: string) => NextResponse.json({ message }, { status });

/** A person's yes or no. The cookie says whose desk it is. Nothing in the body can choose another one. */
export async function POST(request: NextRequest) {
  if (!isFromThisSite(request)) return refuse(403, 'This request came from another site.');
  const id = await deskOfBrowser((name) => request.cookies.get(name)?.value);
  if (!id) return refuse(401, 'Only the person at this desk can decide.');
  const desk = openDesk(id);
  if (!desk) return refuse(503, 'This deployment has no store, so nothing can be decided.');
  const parsed = decision.safeParse(await request.json().catch(() => undefined));
  if (!parsed.success) return refuse(400, 'Send the id of a request, and a yes or a no.');

  const { isDone, request: decided } = await desk.decide(parsed.data);
  if (!isDone) return refuse(decided ? 409 : 404, decided ? `Too late: this request is ${decided.status} already.` : 'This request is not on your desk.');
  return NextResponse.json(await viewDesk(id));
}
