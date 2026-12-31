import type { NextRequest } from 'next/server';
import { z } from 'zod';

import { ATTACKS, tryToGetIn } from '@/house/attacks';
import { isWithinLimit } from '@/house/limits';
import { findHolder, keyOf } from '@/house/page-keys';
import { refuse, refuseEarly, show } from '@/lib/answers';

const order = z.object({ attack: z.enum(ATTACKS), holder: z.string() });

/** Lets a visitor try to break in, with one of a few fixed requests. Nothing typed by a person goes into them. */
export async function POST(request: NextRequest) {
  const refusal = refuseEarly(request);
  if (refusal) return refusal;
  const parsed = order.safeParse(await request.json().catch(() => undefined));
  if (!parsed.success) return refuse(400, `Send one of these: ${ATTACKS.join(', ')}.`);
  if (!(await isWithinLimit('attack', request))) return refuse(429, 'Too many tries at once. Wait a minute.');
  const holder = findHolder(parsed.data.holder);
  const token = holder && keyOf(request, holder);
  if (!token) return refuse(401, 'This page has no key for that person. Sign in first.');
  return show(await tryToGetIn(parsed.data.attack, token));
}
