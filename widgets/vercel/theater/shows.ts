export const SHOW_IDS = ['tempest', 'dream', 'hamlet'] as const;
export type ShowId = (typeof SHOW_IDS)[number];

/** What is on in a small, made-up theater. Read your own system here. */
export interface Show {
  id: ShowId;
  title: string;
  day: string;
  starts: string;
  about: string;
  /** The seats that are sold, row by row from the front. An `x` is sold, and a dot is free. */
  sold: string[];
}

export const shows: Show[] = [
  {
    id: 'tempest',
    title: 'The Tempest',
    day: 'Friday',
    starts: '7:30 pm',
    about: 'A storm, a ship and an island full of voices.',
    sold: ['xx.xxxxx.x', 'xxxx..xxxx', '.xxxxxx.xx', 'xx.xx..xxx', 'x..xxxx..x', 'xxxx.x...x', '..xxxxx...', 'x....xx...'],
  },
  {
    id: 'dream',
    title: 'A Midsummer Night’s Dream',
    day: 'Saturday',
    starts: '7:30 pm',
    about: 'Four lovers and a donkey get lost in a forest.',
    sold: ['xxxxxxxxxx', 'xxxxxxxx.x', 'xxxxxxxxxx', 'xx..xxxxxx', 'xxxxxx.xxx', 'xxxxxxxxxx', 'x.xxxxxxx.', 'xxxx..xxxx'],
  },
  {
    id: 'hamlet',
    title: 'Hamlet',
    day: 'Sunday',
    starts: '3:00 pm',
    about: 'A prince, a ghost and a hard question.',
    sold: ['..xx..x...', 'x...xx....', '...xxxx..x', '.xx..xx...', '....x.....', 'xx......xx', '..........', '...x..x...'],
  },
];

export const findShow = (id: ShowId) => shows.find((show) => show.id === id)!;
