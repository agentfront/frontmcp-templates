/** What the page remembers about a harbor, as text. FrontMCP keeps the sign-ins and the subscriptions by itself. */
export interface Store {
  arrivals(harbor: string): Promise<string[]>;
  /** Writes down an arrival, unless this ship is in already. */
  arrive(harbor: string, ship: string, arrival: string): Promise<boolean>;
  updateArrival(harbor: string, ship: string, arrival: string): Promise<void>;
  leave(harbor: string, ship: string): Promise<void>;
  /** Keeps a letter, unless one with this id is there already. */
  keepLetter(harbor: string, id: string, letter: string): Promise<boolean>;
  /** The newest letters first. */
  letters(harbor: string): Promise<string[]>;
  clear(harbor: string): Promise<void>;
  /** Remembers that a harbor master signed in, until these seconds are over. */
  startSession(key: string, seconds: number): Promise<void>;
  hasSession(key: string): Promise<boolean>;
  endSession(key: string): Promise<void>;
}

/** The harbor of a deployment with a password. */
export const MAIN_HARBOR = 'main';

/** A harbor is emptied this long after its last change. */
export const HARBOR_SECONDS = 60 * 60;

export const LETTERS_KEPT = 30;
