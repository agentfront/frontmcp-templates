export const ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
export const SEATS_IN_ROW = 10;
/** The aisle is after this seat. */
export const AISLE_AFTER = 5;

export interface Zone {
  name: string;
  rows: string[];
  cents: number;
}

/** What a seat costs. Only the server uses these prices, and a page can't send another one. */
export const ZONES: Zone[] = [
  { name: 'Front', rows: ['A', 'B'], cents: 42_00 },
  { name: 'Middle', rows: ['C', 'D', 'E', 'F'], cents: 34_00 },
  { name: 'Back', rows: ['G', 'H'], cents: 24_00 },
];

export interface Seat {
  id: string;
  row: number;
  number: number;
  cents: number;
}

export const SEATS: Seat[] = ROWS.flatMap((name, row) => {
  const { cents } = ZONES.find(({ rows }) => rows.includes(name))!;
  return Array.from({ length: SEATS_IN_ROW }, (_, index) => ({ id: `${name}${index + 1}`, row, number: index + 1, cents }));
});

const seatsById = new Map(SEATS.map((seat) => [seat.id, seat]));
export const findSeat = (id: string) => seatsById.get(id.trim().toUpperCase());

export const priceOf = (seats: Seat[]) => seats.reduce((total, { cents }) => total + cents, 0);

const isAtAisle = ({ number }: Seat) => number === AISLE_AFTER || number === AISLE_AFTER + 1;

export const WISHES = ['middle', 'aisle', 'stage'] as const;
export type Wish = (typeof WISHES)[number];

const MIDDLE = { row: 3.5, number: (SEATS_IN_ROW + 1) / 2 };

/** The lower, the better a group of seats is for this wish. */
const DISTANCE: Record<Wish, (group: Seat[]) => number> = {
  middle: (group) => distanceToMiddle(group),
  aisle: (group) => (group.some(isAtAisle) ? 0 : 100) + distanceToMiddle(group),
  stage: (group) => group[0]!.row * 100 + distanceToMiddle(group),
};

function distanceToMiddle(group: Seat[]): number {
  const number = group.reduce((total, seat) => total + seat.number, 0) / group.length;
  return Math.abs(group[0]!.row - MIDDLE.row) * 2 + Math.abs(number - MIDDLE.number);
}

/** The best free seats next to each other. Only a group too large for one side sits across the aisle. The best group comes first, and no seat comes twice. */
export function findTogether(free: ReadonlySet<string>, people: number, wish: Wish = 'middle'): Seat[][] {
  const groups = SEATS.flatMap((_, start) => {
    const group = SEATS.slice(start, start + people);
    const isTogether = group.length === people && group.every(({ row }) => row === group[0]!.row);
    const hasAisleBetween = people <= AISLE_AFTER && group[0]!.number <= AISLE_AFTER && group.at(-1)!.number > AISLE_AFTER;
    return isTogether && !hasAisleBetween && group.every(({ id }) => free.has(id)) ? [group] : [];
  });
  groups.sort((one, other) => DISTANCE[wish](one) - DISTANCE[wish](other));
  const used = new Set<Seat>();
  return groups.filter((group) => {
    if (group.some((seat) => used.has(seat))) return false;
    group.forEach((seat) => used.add(seat));
    return true;
  });
}

const list = new Intl.ListFormat('en-US');
export const nameSeats = (ids: string[]) => list.format(ids);
export const describeGroup = (group: Seat[]) => `${nameSeats(group.map(({ id }) => id))}${group.some(isAtAisle) ? ' at the aisle' : ''}`;
