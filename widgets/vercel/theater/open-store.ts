import { Redis } from '@upstash/redis';

import { memoryStore } from './memory-store';
import { redisStore } from './redis-store';
import type { Store } from './store';

const hasRedis = (env: NodeJS.ProcessEnv) => Boolean(env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL);

/** Without Redis, two machines of a deployment would sell one seat twice. So there it has no store, and holds nothing. */
export function openStore(env: NodeJS.ProcessEnv = process.env): Store | undefined {
  if (hasRedis(env)) return redisStore(Redis.fromEnv());
  const isOneProcess = env.NODE_ENV !== 'production' || env.MEMORY_STORE === 'on';
  return isOneProcess ? memoryStore : undefined;
}

export const hasStore = () => openStore() !== undefined;
