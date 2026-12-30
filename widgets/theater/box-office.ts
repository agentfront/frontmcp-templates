import { randomInt } from 'node:crypto';

import { openStore } from './open-store';
import { findSeat, priceOf, SEATS, type Seat } from './seats';
import type { Show } from './shows';

/** What a hold is. Change the numbers here. */
export const RULES = { mostSeats: 6, holdMinutes: 5 };

/** Without letters and digits that look alike, so a person can read it out. */
const LETTERS = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';
const newCode = () => Array.from({ length: 8 }, (_, index) => (index === 4 ? '-' : '') + LETTERS[randomInt(LETTERS.length)]).join('');

export interface Hold {
  code: string;
  seats: string[];
  cents: number;
  until: string;
}

export type HoldOutcome =
  | { kind: 'held'; hold: Hold }
  | { kind: 'taken'; seats: string[] }
  | { kind: 'unknown-seats' }
  | { kind: 'wrong-number' }
  | { kind: 'no-store' };

const isSold = (show: Show, { row, number }: Seat) => show.sold[row]?.[number - 1] === 'x';

/** The one place that decides who gets a seat. A page and a model can only ask. */
export class BoxOffice {
  private readonly store = openStore();

  constructor(private readonly hall: string) {}

  private shelfOf = (show: Show) => `${this.hall}:${show.id}`;

  /** The seats nobody has bought and nobody holds. */
  async freeSeats(show: Show): Promise<Set<string>> {
    const held = new Set(await this.store?.held(this.shelfOf(show)));
    return new Set(SEATS.filter((seat) => !isSold(show, seat) && !held.has(seat.id)).map(({ id }) => id));
  }

  /** Holds all of the seats for a few minutes, or none of them. */
  async hold(show: Show, wanted: string[]): Promise<HoldOutcome> {
    if (wanted.length > RULES.mostSeats) return { kind: 'wrong-number' };
    const seats = [...new Set(wanted.map(findSeat))];
    if (seats.length === 0) return { kind: 'wrong-number' };
    if (!seats.every((seat) => seat !== undefined)) return { kind: 'unknown-seats' };
    if (!this.store) return { kind: 'no-store' };

    const sold = seats.filter((seat) => isSold(show, seat)).map(({ id }) => id);
    if (sold.length > 0) return { kind: 'taken', seats: sold };
    const code = newCode();
    const ids = seats.map(({ id }) => id);
    const milliseconds = RULES.holdMinutes * 60_000;
    const until = new Date(Date.now() + milliseconds).toISOString();
    const taken = await this.store.hold(this.shelfOf(show), ids, code, milliseconds);
    return taken.length > 0 ? { kind: 'taken', seats: taken } : { kind: 'held', hold: { code, seats: ids, cents: priceOf(seats), until } };
  }

  /** Whoever knows the code of a hold may give its seats back. */
  async release(show: Show, code: string): Promise<string[]> {
    return (await this.store?.release(this.shelfOf(show), code.trim().toUpperCase())) ?? [];
  }
}
