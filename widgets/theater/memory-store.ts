import type { Store } from './store';

type Shelf = Map<string, { code: string; endsAt: number }>;

const MOST_SHELVES = 1_000;

// Next.js may load this file once for each route, and all of them need the same seats
const shared = globalThis as { heldSeats?: Map<string, Shelf> };
const shelves = (shared.heldSeats ??= new Map());

function open(name: string): Shelf {
  const shelf: Shelf = shelves.get(name) ?? new Map();
  for (const [seat, { endsAt }] of shelf) if (Date.now() >= endsAt) shelf.delete(seat);
  shelves.delete(name);
  if (shelf.size > 0) shelves.set(name, shelf);
  return shelf;
}

/** For one process, such as your computer. It forgets everything when that process ends. */
export const memoryStore: Store = {
  // Nothing here waits, so no other call can come in between
  async hold(name, seats, code, milliseconds) {
    const shelf = open(name);
    const taken = seats.filter((seat) => shelf.has(seat));
    if (taken.length > 0) return taken;
    for (const seat of seats) shelf.set(seat, { code, endsAt: Date.now() + milliseconds });
    shelves.set(name, shelf);
    if (shelves.size > MOST_SHELVES) shelves.delete(shelves.keys().next().value!);
    return [];
  },

  held: async (name) => [...open(name).keys()],

  async release(name, code) {
    const shelf = open(name);
    const seats = [...shelf].filter(([, hold]) => hold.code === code).map(([seat]) => seat);
    for (const seat of seats) shelf.delete(seat);
    return seats;
  },
};
