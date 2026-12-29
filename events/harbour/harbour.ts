import type { Arrival, Letter } from '@/lib/harbour-view';
import type { Ship } from '@/mcp/ships';

import { openStore } from './open-store';
import type { Store } from './store';

/** Tells the server that a ship came in, and says how many letters it sent. */
export type Announce = (ship: Ship) => Promise<{ matched: number }>;

/** The ships and the letters of one person. */
export class Harbour {
  constructor(
    private readonly store: Store,
    readonly id: string,
  ) {}

  /** Brings a ship to its pier and tells who asked. False when it is there already. */
  async letIn(ship: Ship, announce: Announce): Promise<boolean> {
    const arrival: Arrival = { ship: ship.name, at: Date.now() };
    if (!(await this.store.arrive(this.id, ship.name, JSON.stringify(arrival)))) return false;
    const { matched } = await announce(ship).catch(async (error: unknown) => {
      // Nobody was told, so the ship goes out again and can come in once more
      await this.store.leave(this.id, ship.name);
      throw error;
    });
    await this.store.updateArrival(this.id, ship.name, JSON.stringify({ ...arrival, letters: matched }));
    return true;
  }

  async arrivals(): Promise<Arrival[]> {
    const arrivals = (await this.store.arrivals(this.id)).map((text) => JSON.parse(text) as Arrival);
    return arrivals.sort((one, other) => one.at - other.at);
  }

  keepLetter = (letter: Letter) => this.store.keepLetter(this.id, letter.id, JSON.stringify(letter));

  async letters(): Promise<Letter[]> {
    return (await this.store.letters(this.id)).map((text) => JSON.parse(text) as Letter);
  }

  clear = () => this.store.clear(this.id);
}

/** The harbour with this id, or nothing when this deployment can't remember anything. */
export function openHarbour(id: string): Harbour | undefined {
  const store = openStore();
  return store && new Harbour(store, id);
}
