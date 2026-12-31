import { env } from 'cloudflare:workers';

import { countInMemory, type CountTries } from '@/lib/count-tries';

import { memoryStore } from './memory-store';
import { whatIsMissing } from './setup';
import type { Store } from './store';

type Harbors = NonNullable<typeof env.HARBORS>;

/** Every harbor is an object of its own. Two more have the sign-ins to the page and the tries. */
const harborOf = (harbors: Harbors, id: string) => harbors.getByName(`harbor:${id}`);
const sessionsOf = (harbors: Harbors) => harbors.getByName('sessions');

export const objectStore = (harbors: Harbors): Store => ({
  arrivals: (harbor) => harborOf(harbors, harbor).arrivals(),
  arrive: (harbor, ship, arrival) => harborOf(harbors, harbor).arrive(ship, arrival),
  updateArrival: (harbor, ship, arrival) => harborOf(harbors, harbor).updateArrival(ship, arrival),
  leave: (harbor, ship) => harborOf(harbors, harbor).leave(ship),
  keepLetter: (harbor, id, letter) => harborOf(harbors, harbor).keepLetter(id, letter),
  letters: (harbor) => harborOf(harbors, harbor).letters(),
  clear: (harbor) => harborOf(harbors, harbor).clear(),
  startSession: (key, seconds) => sessionsOf(harbors).startSession(key, seconds),
  hasSession: (key) => sessionsOf(harbors).hasSession(key),
  endSession: (key) => sessionsOf(harbors).endSession(key),
});

/** Without a store, its address and a secret, a deployment promises nothing. Only the tests that run in Node.js keep a harbor in memory. */
export function openStore(): Store | undefined {
  if (whatIsMissing()) return undefined;
  return env.HARBORS ? objectStore(env.HARBORS) : memoryStore;
}

/** Where FrontMCP keeps the sign-ins, the subscriptions and the letters on their way. */
export const serverStorage = () => env.SERVER && { namespace: env.SERVER, name: 'server' };

const memoryCount = countInMemory();

export const countTries: CountTries = async (counters) => (env.HARBORS ? env.HARBORS.getByName('tries').count(counters) : memoryCount(counters));
