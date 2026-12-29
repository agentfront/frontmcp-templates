import { HARBOUR_SECONDS, LETTERS_KEPT, type Store } from './store';

interface MemoryHarbour {
  arrivals: Map<string, string>;
  letters: Map<string, string>;
  changedAt: number;
}

const MOST_HARBOURS = 1_000;

// Next.js may load this file once for each route, and all of them need the same harbours and sign-ins
const shared = globalThis as { harbours?: Map<string, MemoryHarbour>; harbourSessions?: Map<string, number> };
const harbours = (shared.harbours ??= new Map());
const sessions = (shared.harbourSessions ??= new Map());

function find(id: string): MemoryHarbour | undefined {
  const harbour = harbours.get(id);
  if (harbour && Date.now() - harbour.changedAt > HARBOUR_SECONDS * 1_000) harbours.delete(id);
  return harbours.get(id);
}

/** The harbour, ready for a change. The one that changed longest ago makes room for a new one. */
function open(id: string): MemoryHarbour {
  const harbour = find(id) ?? { arrivals: new Map(), letters: new Map(), changedAt: 0 };
  harbour.changedAt = Date.now();
  harbours.delete(id);
  harbours.set(id, harbour);
  if (harbours.size > MOST_HARBOURS) harbours.delete(harbours.keys().next().value!);
  return harbour;
}

/** Adds an entry, unless there is one. Nothing here waits, so no other call can come in between. */
function addOnce(entries: Map<string, string>, key: string, value: string): boolean {
  if (entries.has(key)) return false;
  entries.set(key, value);
  return true;
}

/** For one process, such as your computer. It forgets everything when that process ends. */
export const memoryStore: Store = {
  arrivals: async (harbour) => [...(find(harbour)?.arrivals.values() ?? [])],
  arrive: async (harbour, ship, arrival) => addOnce(open(harbour).arrivals, ship, arrival),

  async updateArrival(harbour, ship, arrival) {
    open(harbour).arrivals.set(ship, arrival);
  },

  async leave(harbour, ship) {
    find(harbour)?.arrivals.delete(ship);
  },

  async keepLetter(harbour, id, letter) {
    const { letters } = open(harbour);
    const isNew = addOnce(letters, id, letter);
    if (letters.size > LETTERS_KEPT) letters.delete(letters.keys().next().value!);
    return isNew;
  },

  letters: async (harbour) => [...(find(harbour)?.letters.values() ?? [])].reverse(),

  async clear(harbour) {
    harbours.delete(harbour);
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
