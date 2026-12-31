/** Keeps the seats that are held. A shelf is one show in one hall. */
export interface Store {
  /** Holds all of these seats in one step, or none of them. Answers with the ones somebody else holds. */
  hold(shelf: string, seats: string[], code: string, milliseconds: number): Promise<string[]>;
  /** The seats that are held now. */
  held(shelf: string): Promise<string[]>;
  /** Gives back the seats of this code, and says which ones they were. */
  release(shelf: string, code: string): Promise<string[]>;
}
