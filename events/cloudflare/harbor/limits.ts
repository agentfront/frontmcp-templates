import { visitorOf } from '@/lib/visitor';

import { countTries } from './open-store';

interface Allowed {
  /** From one network, and from everywhere. */
  visitor: number;
  everyone: number;
  seconds: number;
}

const LIMITS = {
  'sign-in': { visitor: 5, everyone: 100, seconds: 15 * 60 },
  page: { visitor: 30, everyone: 600, seconds: 60 },
  ships: { visitor: 20, everyone: 300, seconds: 60 },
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
