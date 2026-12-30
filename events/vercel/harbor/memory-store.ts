import { HARBOR_SECONDS, LETTERS_KEPT, type Store } from './store';

interface MemoryHarbor {
  arrivals: Map<string, string>;
  letters: Map<string, string>;
  changedAt: number;
}

const MOST_HARBORS = 1_000;

// Next.js may load this file once for each route, and all of them need the same harbors and sign-ins
const shared = globalThis as { harbors?: Map<string, MemoryHarbor>; harborSessions?: Map<string, number> };
const harbors = (shared.harbors ??= new Map());
const sessions = (shared.harborSessions ??= new Map());

function find(id: string): MemoryHarbor | undefined {
  const harbor = harbors.get(id);
  if (harbor && Date.now() - harbor.changedAt > HARBOR_SECONDS * 1_000) harbors.delete(id);
  return harbors.get(id);
}

/** The harbor, ready for a change. The one that changed longest ago makes room for a new one. */
function open(id: string): MemoryHarbor {
  const harbor = find(id) ?? { arrivals: new Map(), letters: new Map(), changedAt: 0 };
  harbor.changedAt = Date.now();
  harbors.delete(id);
  harbors.set(id, harbor);
  if (harbors.size > MOST_HARBORS) harbors.delete(harbors.keys().next().value!);
  return harbor;
}

/** Adds an entry, unless there is one. Nothing here waits, so no other call can come in between. */
function addOnce(entries: Map<string, string>, key: string, value: string): boolean {
  if (entries.has(key)) return false;
  entries.set(key, value);
  return true;
}

/** For one process, such as your computer. It forgets everything when that process ends. */
export const memoryStore: Store = {
  arrivals: async (harbor) => [...(find(harbor)?.arrivals.values() ?? [])],
  arrive: async (harbor, ship, arrival) => addOnce(open(harbor).arrivals, ship, arrival),

  async updateArrival(harbor, ship, arrival) {
    open(harbor).arrivals.set(ship, arrival);
  },

  async leave(harbor, ship) {
    find(harbor)?.arrivals.delete(ship);
  },

  async keepLetter(harbor, id, letter) {
    const { letters } = open(harbor);
    const isNew = addOnce(letters, id, letter);
    if (letters.size > LETTERS_KEPT) letters.delete(letters.keys().next().value!);
    return isNew;
  },

  letters: async (harbor) => [...(find(harbor)?.letters.values() ?? [])].reverse(),

  async clear(harbor) {
    harbors.delete(harbor);
  },

  async startSession(key, seconds) {
    for (const [earlier, endsAt] of sessions) if (Date.now() >= endsAt) sessions.delete(earlier);
    sessions.set(key, Date.now() + seconds * 1_000);
  },

  hasSession: async (key) => Date.now() < (sessions.get(key) ?? 0),

  async endSession(key) {
    sessions.delete(key);
  },
};
