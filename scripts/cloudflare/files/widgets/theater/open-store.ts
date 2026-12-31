import { env } from 'cloudflare:workers';

import { memoryStore } from './memory-store';
import type { Store } from './store';

/** Every shelf is an object of its own, so a full house doesn't slow down another one. */
export const objectStore = (seats: NonNullable<typeof env.SEATS>): Store => ({
  hold: (shelf, ...hold) => seats.getByName(shelf).hold(...hold),
  held: (shelf) => seats.getByName(shelf).held(),
  release: (shelf, code) => seats.getByName(shelf).release(code),
});

/** A Worker runs in many copies, and one can't see the memory of another. So only tests keep seats in memory. */
export function openStore(): Store | undefined {
  if (env.SEATS) return objectStore(env.SEATS);
  return process.env.NODE_ENV === 'test' ? memoryStore : undefined;
}
