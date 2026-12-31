import { visitorOf } from '@/lib/visitor';

import { countTries } from './open-store';

const SECONDS = 15 * 60;
/** Tries in 15 minutes: from one network, and from everywhere. */
const TRIES = { visitor: 5, everyone: 100 };

/** Counts a try before the password is compared, so many tries at once don't slip through. */
export async function maySignIn(request: Request, now = Date.now()): Promise<boolean> {
  const turn = Math.floor(now / 1000 / SECONDS);
  const counters = [
    { key: `sign-in:${visitorOf(request)}:${turn}`, max: TRIES.visitor, seconds: SECONDS },
    { key: `sign-in:everyone:${turn}`, max: TRIES.everyone, seconds: SECONDS },
  ];
  return (await countTries(counters)) === -1;
}
