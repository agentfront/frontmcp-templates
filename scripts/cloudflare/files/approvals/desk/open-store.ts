import { env } from 'cloudflare:workers';

import { countInMemory, type CountTries } from '@/lib/count-tries';

import { memoryStore } from './memory-store';
import { secondsToKeep, type Store } from './store';

type Refunds = NonNullable<typeof env.REFUNDS>;

/** Every desk is an object of its own. One more has the sign-ins and the tries. */
const deskOf = (refunds: Refunds, desk: string) => refunds.getByName(`desk:${desk}`);
const signInsOf = (refunds: Refunds) => refunds.getByName('sign-ins');

export const objectStore = (refunds: Refunds): Store => ({
  read: (desk, ticketId) => deskOf(refunds, desk).read(ticketId),
  save: (desk, ticketId, before, after) => deskOf(refunds, desk).save(ticketId, before, after, secondsToKeep(desk)),
  list: (desk) => deskOf(refunds, desk).list(),
  clear: (desk) => deskOf(refunds, desk).clear(),
  startSession: (key, seconds) => signInsOf(refunds).startSession(key, seconds),
  hasSession: (key) => signInsOf(refunds).hasSession(key),
  endSession: (key) => signInsOf(refunds).endSession(key),
});

/** The memory of a Worker is gone at any moment, and would forget what was paid. So only tests keep refunds there. */
export function openStore(): Store | undefined {
  if (env.REFUNDS) return objectStore(env.REFUNDS);
  return process.env.NODE_ENV === 'test' ? memoryStore : undefined;
}

const memoryCount = countInMemory();

/** Without a store nobody can count, so then every counter is full. */
export const countTries: CountTries = async (counters) => {
  if (env.REFUNDS) return signInsOf(env.REFUNDS).count(counters);
  return process.env.NODE_ENV === 'test' ? memoryCount(counters) : 0;
};
