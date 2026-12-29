/** Keeps the ledger of every ticket, as text, one desk apart from the other. */
export interface Store {
  read(desk: string, ticketId: string): Promise<string | null>;
  /** Saves a ledger in one step, and only if nobody changed it since `before` was read. */
  save(desk: string, ticketId: string, before: string | null, after: string): Promise<boolean>;
  /** The ledgers that changed last, newest first. */
  list(desk: string): Promise<string[]>;
  clear(desk: string): Promise<void>;
  /** Remembers that an approver signed in, until these seconds are over. */
  startSession(key: string, seconds: number): Promise<void>;
  hasSession(key: string): Promise<boolean>;
  endSession(key: string): Promise<void>;
}

/** The desk of a deployment with a password. Its ledgers stay. */
export const MAIN_DESK = 'main';

/** A visitor's desk is emptied this long after its last change. */
const VISITOR_DESK_SECONDS = 60 * 60;
export const secondsToKeep = (desk: string) => (desk === MAIN_DESK ? undefined : VISITOR_DESK_SECONDS);

export const LEDGERS_LISTED = 100;
