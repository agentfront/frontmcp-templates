import { visitorOf } from '@/lib/visitor';

import { countTries } from './open-store';

interface Allowed {
  /** From one network, and from everywhere. */
  visitor: number;
  everyone: number;
  seconds: number;
}

const LIMITS = {
  'sign-in': { visitor: 30, everyone: 1_000, seconds: 15 * 60 },
  // One visit signs in five times, and an office shares one network
  page: { visitor: 120, everyone: 1_000, seconds: 60 },
  attack: { visitor: 40, everyone: 1_000, seconds: 60 },
} satisfies Record<string, Allowed>;

/** Counts a try before anything else is done, so many at once don't slip through. */
export async function isWithinLimit(what: keyof typeof LIMITS, request: Request, now = Date.now()): Promise<boolean> {
  const { visitor, everyone, seconds } = LIMITS[what];
  const turn = Math.floor(now / 1000 / seconds);
  const counters = [
    { key: `${what}:${visitorOf(request)}:${turn}`, max: visitor, seconds },
    { key: `${what}:everyone:${turn}`, max: everyone, seconds },
  ];
  return (await countTries(counters)) === -1;
}
