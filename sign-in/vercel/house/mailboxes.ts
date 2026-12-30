export interface Letter {
  from: string;
  about: string;
}

/** The mailboxes of a made-up house, by apartment. Read your own system here. */
const mailboxes: Record<number, Letter[]> = {
  1: [
    { from: 'Lift Service', about: 'They come on January 12' },
    { from: 'Garden Center', about: 'The tulip bulbs are here' },
  ],
  2: [
    { from: 'Aunt Rosa', about: 'A postcard from Lisbon' },
    { from: 'City Library', about: 'The book you asked for is in' },
    { from: 'Bright Energy', about: 'The bill for December' },
  ],
  3: Array.from({ length: 9 }, (_, week) => ({ from: 'The Daily', about: `Newspaper ${week + 1}` })),
  4: [{ from: 'Blue Note Records', about: 'Your record is on its way' }],
  5: Array.from({ length: 7 }, (_, page) => ({ from: 'Seed Club', about: `Catalog ${page + 1}` })),
};

export const lettersFor = (apartment: number): Letter[] => mailboxes[apartment] ?? [];

/** From this many letters on, a mailbox is full. */
const FULL = 6;

/** Only which boxes are full, and how full. Nobody learns what is in them. */
export const fullMailboxes = () =>
  Object.entries(mailboxes)
    .filter(([, letters]) => letters.length >= FULL)
    .map(([apartment, letters]) => ({ apartment: Number(apartment), letters: letters.length }));
