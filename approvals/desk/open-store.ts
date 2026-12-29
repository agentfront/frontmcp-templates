import { Redis } from '@upstash/redis';

import { memoryStore } from './memory-store';
import { redisStore } from './redis-store';
import type { Store } from './store';

export const hasRedis = (env: NodeJS.ProcessEnv = process.env) => Boolean(env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL);

/** Without Redis, a deployment would forget what it paid. So there it has no store, and no refund goes through. */
export function openStore(env: NodeJS.ProcessEnv = process.env): Store | undefined {
  if (hasRedis(env)) return redisStore(Redis.fromEnv({ automaticDeserialization: false }));
  const isOneProcess = env.NODE_ENV !== 'production' || env.MEMORY_STORE === 'on';
  return isOneProcess ? memoryStore : undefined;
}
