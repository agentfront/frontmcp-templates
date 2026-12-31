import { Redis } from '@upstash/redis';

import { countInRedis, visitorOf, type CountMessage } from '@/lib/chat-limits';

import { hasRest } from './setup';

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

/** For one process. Redis counts for a deployment, where requests run on many machines. */
function countInMemory(): CountMessage {
  let counts = new Map<string, number>();
  return async (counters) => {
    if (counts.size > 10_000) counts = new Map();
    const full = counters.findIndex(({ key, max }) => (counts.get(key) ?? 0) >= max);
    if (full === -1) for (const { key } of counters) counts.set(key, (counts.get(key) ?? 0) + 1);
    return full;
  };
}

// Next.js may load this file once for each route, and all of them count together
const shared = globalThis as { houseCount?: CountMessage };
const memoryCount = (shared.houseCount ??= countInMemory());

/** Counts a try before anything else is done, so many at once don't slip through. */
export async function isWithinLimit(what: keyof typeof LIMITS, request: Request, now = Date.now()): Promise<boolean> {
  const count = hasRest() ? countInRedis(Redis.fromEnv()) : memoryCount;
  const { visitor, everyone, seconds } = LIMITS[what];
  const turn = Math.floor(now / 1000 / seconds);
  const counters = [
    { key: `${what}:${visitorOf(request)}:${turn}`, max: visitor, seconds },
    { key: `${what}:everyone:${turn}`, max: everyone, seconds },
  ];
  return (await count(counters)) === -1;
}
