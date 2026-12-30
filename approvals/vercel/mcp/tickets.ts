/** The tickets of a small, made-up railway. Read your own system here. */
export interface Ticket {
  id: string;
  passenger: string;
  trip: string;
  day: string;
  priceCents: number;
  whatHappened: string;
}

const ticket = (id: string, passenger: string, trip: string, day: string, price: number, whatHappened: string): Ticket => ({
  id,
  passenger,
  trip,
  day,
  priceCents: price * 100,
  whatHappened,
});

export const tickets: Ticket[] = [
  ticket('T-118', 'Ada Holm', 'Lakeside to Pine Hill', '3 March', 18, 'The train was 70 minutes late.'),
  ticket('T-204', 'Noor Becker', 'Harbour to Old Bridge, for four', '6 March', 240, 'The train was cancelled.'),
  ticket('T-231', 'Leo Marsh', 'Pine Hill to Harbour, first class', '7 March', 96, 'There was no seat in first class.'),
  ticket('T-240', 'Iris Vale', 'Old Bridge to Lakeside', '9 March', 42.5, 'The heating did not work.'),
  ticket('T-256', 'Tom Reed', 'Harbour to Snowpeak, night train', '11 March', 160, 'The sleeping car was missing.'),
  ticket('T-263', 'Maya Lind', 'Snowpeak to Lakeside', '12 March', 64, 'She booked the same trip twice.'),
  ticket('T-271', 'Sam Okoro', 'Lakeside to Harbour, monthly pass', '1 March', 120, 'He moved to another city.'),
  ticket('T-288', 'Eva Stone', 'Old Bridge to Pine Hill', '14 March', 12, 'The train left ten minutes early.'),
];

export const findTicket = (id: string) => tickets.find((candidate) => candidate.id === id.trim().toUpperCase());
