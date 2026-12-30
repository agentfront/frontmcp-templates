import type { NextRequest } from 'next/server';
import { z } from 'zod';

import { demoPeople } from '@/house/demo-people';
import { isWithinLimit } from '@/house/limits';
import { describePerson, keepKey, rememberStart } from '@/house/page-keys';
import { signInDemoPerson, startSignIn } from '@/house/page-sign-in';
import { signInMode } from '@/house/setup';
import { refuse, refuseEarly, show } from '@/lib/answers';

const choice = z.object({ person: z.enum(demoPeople.map(({ id }) => id)) });

/** Signs the page in: as a made-up person in the demo, and at your provider otherwise. */
export async function POST(request: NextRequest) {
  const refusal = refuseEarly(request);
  if (refusal) return refusal;
  if (!(await isWithinLimit('page', request))) return refuse(429, 'Too many sign-ins at once. Wait a minute.');

  if (signInMode() === 'provider') {
    const { path, ...started } = startSignIn();
    return rememberStart(show({ goTo: path }), started);
  }
  const parsed = choice.safeParse(await request.json().catch(() => undefined));
  if (!parsed.success) return refuse(400, 'Nobody of that name lives here.');
  const { person } = parsed.data;
  const token = await signInDemoPerson(person);
  return keepKey(show(describePerson(person, token)), person, token);
}
