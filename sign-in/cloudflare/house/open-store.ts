import { CloudflareDurableObjectStorageAdapter } from '@frontmcp/utils';
import { env } from 'cloudflare:workers';

import { countInMemory, type CountTries } from '@/lib/count-tries';

export const hasStore = () => env.HOUSE !== undefined;

/** Where FrontMCP keeps the sign-ins. Only the tests that run in Node.js have no Durable Object, and keep them in memory. */
export const signInStore = () => (env.HOUSE ? { adapter: new CloudflareDurableObjectStorageAdapter({ namespace: env.HOUSE, name: 'sign-ins' }) } : ('memory' as const));

const memoryCount = countInMemory();

export const countTries: CountTries = async (counters) => (env.HOUSE ? env.HOUSE.getByName('tries').count(counters) : memoryCount(counters));
