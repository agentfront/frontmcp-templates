import type { Missing } from '@/harbour/setup';

export type Mode = 'private' | 'password';

/** A ship that came in, and how many letters the server sent because of it. */
export interface Arrival {
  ship: string;
  at: number;
  letters?: number;
}

/** One signed request that arrived at this app, as it came. */
export interface Letter {
  id: string;
  event: string;
  data: Record<string, unknown>;
  /** When it happened, by the server's words. */
  happenedAt: number;
  receivedAt: number;
  headers: Record<string, string>;
  body: string;
}

/** What `/api/harbour` answers. `needs` says what this browser still has to do before it sees a harbour. */
export type HarbourView =
  | { mode: Mode; needs: 'harbour' | 'password' }
  | { mode: Mode; needs?: undefined; missing?: Missing; arrivals: Arrival[]; letters: Letter[]; now: number };
