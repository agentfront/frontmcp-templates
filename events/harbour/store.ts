/** What the page remembers about a harbour, as text. FrontMCP keeps the sign-ins and the subscriptions by itself. */
export interface Store {
  arrivals(harbour: string): Promise<string[]>;
  /** Writes down an arrival, unless this ship is in already. */
  arrive(harbour: string, ship: string, arrival: string): Promise<boolean>;
  updateArrival(harbour: string, ship: string, arrival: string): Promise<void>;
  leave(harbour: string, ship: string): Promise<void>;
  /** Keeps a letter, unless one with this id is there already. */
  keepLetter(harbour: string, id: string, letter: string): Promise<boolean>;
  /** The newest letters first. */
  letters(harbour: string): Promise<string[]>;
  clear(harbour: string): Promise<void>;
  /** Remembers that a harbour master signed in, until these seconds are over. */
  startSession(key: string, seconds: number): Promise<void>;
  hasSession(key: string): Promise<boolean>;
  endSession(key: string): Promise<void>;
}

/** The harbour of a deployment with a password. */
export const MAIN_HARBOUR = 'main';

/** A harbour is emptied this long after its last change. */
export const HARBOUR_SECONDS = 60 * 60;

export const LETTERS_KEPT = 30;
