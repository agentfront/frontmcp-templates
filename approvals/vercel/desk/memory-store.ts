import { LEDGERS_LISTED, secondsToKeep, type Store } from './store';

interface MemoryDesk {
  ledgers: Map<string, string>;
  changedAt: number;
}

const MOST_DESKS = 1_000;

// Next.js may load this file once for each route, and all of them need the same desks and sign-ins
const shared = globalThis as { refundDesks?: Map<string, MemoryDesk>; approverSessions?: Map<string, number> };
const desks = (shared.refundDesks ??= new Map());
const sessions = (shared.approverSessions ??= new Map());

function openDesk(id: string): MemoryDesk | undefined {
  const desk = desks.get(id);
  const seconds = secondsToKeep(id);
  if (desk && seconds && Date.now() - desk.changedAt > seconds * 1_000) desks.delete(id);
  return desks.get(id);
}

/** For one process, such as your computer. It forgets everything when that process ends. */
export const memoryStore: Store = {
  read: async (desk, ticketId) => openDesk(desk)?.ledgers.get(ticketId) ?? null,

  // Nothing here waits, so no other call can come in between
  async save(desk, ticketId, before, after) {
    const ledgers = openDesk(desk)?.ledgers ?? new Map<string, string>();
    if ((ledgers.get(ticketId) ?? null) !== before) return false;
    ledgers.delete(ticketId);
    ledgers.set(ticketId, after);
    desks.delete(desk);
    desks.set(desk, { ledgers, changedAt: Date.now() });
    if (desks.size > MOST_DESKS) desks.delete(desks.keys().next().value!);
    return true;
  },

  list: async (desk) => [...(openDesk(desk)?.ledgers.values() ?? [])].reverse().slice(0, LEDGERS_LISTED),

  async clear(desk) {
    desks.delete(desk);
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
