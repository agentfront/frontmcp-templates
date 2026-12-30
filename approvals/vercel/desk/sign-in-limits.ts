import { Redis } from '@upstash/redis';

import { countInRedis, visitorOf, type CountMessage } from '@/lib/chat-limits';

import { hasRedis } from './open-store';

const SECONDS = 15 * 60;
/** Tries in 15 minutes: from one network, and from everywhere. */
const TRIES = { visitor: 5, everyone: 100 };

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

const memoryCount = countInMemory();

/** Counts a try before the password is compared, so many tries at once don't slip through. */
export async function maySignIn(request: Request, now = Date.now()): Promise<boolean> {
  const count = hasRedis() ? countInRedis(Redis.fromEnv()) : memoryCount;
  const turn = Math.floor(now / 1000 / SECONDS);
  const counters = [
    { key: `sign-in:${visitorOf(request)}:${turn}`, max: TRIES.visitor, seconds: SECONDS },
    { key: `sign-in:everyone:${turn}`, max: TRIES.everyone, seconds: SECONDS },
  ];
  return (await count(counters)) === -1;
}
