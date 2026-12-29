/** The ships of a small, made-up harbour. Read your own system here. */
export interface Ship {
  name: string;
  from: string;
  cargo: string;
  pier: number;
}

export const SHIP_NAMES = ['Aurora', 'Marigold', 'Juniper', 'Kestrel', 'Old Betty'] as const;
export type ShipName = (typeof SHIP_NAMES)[number];

export const ships: Ship[] = [
  { name: 'Aurora', from: 'Lisbon', cargo: '40 crates of oranges', pier: 1 },
  { name: 'Marigold', from: 'Tromsø', cargo: '12 barrels of herring', pier: 2 },
  { name: 'Juniper', from: 'Oban', cargo: '600 rolls of wool', pier: 3 },
  { name: 'Kestrel', from: 'Genoa', cargo: 'a grand piano', pier: 4 },
  { name: 'Old Betty', from: 'Whitby', cargo: 'nothing but stories', pier: 5 },
];

export const findShip = (name: string) => ships.find((ship) => ship.name.toLowerCase() === name.trim().toLowerCase());
