import { Redis } from '@upstash/redis';

import { memoryStore } from './memory-store';
import { redisStore } from './redis-store';
import { hasRest, whatIsMissing } from './setup';
import type { Store } from './store';

/** Without a store and a secret, a deployment would forget who asked. So there it has none, and it promises nothing. */
export function openStore(): Store | undefined {
  if (whatIsMissing()) return undefined;
  return hasRest() ? redisStore(Redis.fromEnv({ automaticDeserialization: false })) : memoryStore;
}
