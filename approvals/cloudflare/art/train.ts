import { project, type Point } from './iso';
import type { Pose } from './track';

/**
 * A train that can look any way. The other drawings stand still, so they are drawn once.
 * This one is drawn again for every step it makes: each part says where it is on the wagon, and `drawVehicle` turns it.
 */
interface Block {
  kind: 'block';
  color: string;
  /** From the back to the front, half the width, and from the bottom to the top. */
  along: [number, number];
  half: number;
  up: [number, number];
}

interface Drum {
  kind: 'drum';
  color: string;
  at: [along: number, across: number];
  radius: number;
  up: [number, number];
  /** Lines around it, one for each coin of a pile. */
  rings?: number;
}

/** A window or a lamp on the side a visitor sees. */
interface Pane {
  kind: 'pane';
  color: string;
  along: [number, number];
  half: number;
  up: [number, number];
}

interface Wheel {
  kind: 'wheel';
  at: number;
  half: number;
  radius: number;
}

type Part = Block | Drum | Pane | Wheel;

export interface Vehicle {
  length: number;
  /** How high its load is, for the label above it. */
  height: number;
  /** Parts that belong together. The group further away is drawn first. */
  floor: Part[];
  groups: { at: number; parts: Part[] }[];
}

/** How much larger a train is than the numbers below. */
const SIZE = 1.22;

const block = (color: string, along: Block['along'], half: number, up: Block['up']): Block => ({ kind: 'block', color, along, half, up });
const drum = (color: string, at: Drum['at'], radius: number, up: Drum['up']): Drum => ({ kind: 'drum', color, at, radius, up });
const pane = (color: string, along: Pane['along'], half: number, up: Pane['up']): Pane => ({ kind: 'pane', color, along, half, up });
const wheel = (at: number, half: number, radius: number): Wheel => ({ kind: 'wheel', at, half, radius });

export const locomotive = (color: string): Vehicle => ({
  length: 46 * SIZE,
  height: 40 * SIZE,
  floor: [block('dark', [-22, 22], 9, [6, 11]), wheel(-13, 9.5, 6.5), wheel(2, 9.5, 5.5), wheel(14, 9.5, 5.5)],
  groups: [
    { at: 10, parts: [block(color, [-5, 20], 7.5, [11, 26]), pane('band', [2, 5], 7.6, [11, 26]), drum('dark', [13, 0], 3.6, [26, 38]), drum('lamp', [3, 0], 3.2, [26, 30])] },
    { at: -13, parts: [block(color, [-22, -5], 10.5, [11, 36]), pane('glass', [-18, -9], 10.6, [22, 32]), block('top', [-24, -3], 12, [36, 39])] },
  ],
});

/** Coins on a wagon, in piles from the back to the front. */
export const wagon = (color: string, piles: number[]): Vehicle => ({
  length: 38 * SIZE,
  height: (20 + Math.max(...piles) * 4) * SIZE,
  floor: [
    block('dark', [-17, 17], 8.5, [6, 10]),
    wheel(-10, 9, 5.5),
    wheel(10, 9, 5.5),
    block(color, [-18, 18], 10.5, [10, 20]),
  ],
  groups: piles.map((coins, index) => {
    const at = piles.length === 1 ? 0 : (index / (piles.length - 1) - 0.5) * 19;
    return { at, parts: [{ ...drum('coin-side', [at, 0], 8, [18, 18 + coins * 4]), rings: coins - 1 }] };
  }),
});

const round = (value: number) => Math.round(value * 100) / 100;
const path = (className: string, points: Point[], opacity?: number) =>
  `<path class="${className}" d="M${points.map(projectText).join('L')}Z"${opacity === undefined ? '' : ` opacity="${round(opacity)}"`}/>`;
const projectText = ([x, y, z = 0]: Point) => `${round(x - y)} ${round((x + y) / 2 - z)}`;

/** Walls that look down to the left lie in the shade, as on every other drawing. */
const shadeOf = (towardsLeft: number) => 0.12 + 0.14 * towardsLeft * towardsLeft;

/** One wagon or locomotive as it looks in this place. */
export function drawVehicle(vehicle: Vehicle, { x, y, angle }: Pose): string {
  const [ahead, aside] = [Math.cos(angle), Math.sin(angle)];
  /** A point of the wagon on the ground: so far to its front, and so far to its right. */
  const at = (along: number, across: number, z = 0): Point => [x + (ahead * along - aside * across) * SIZE, y + (aside * along + ahead * across) * SIZE, z * SIZE];
  const isFrontSeen = ahead + aside > 0;

  function drawPart(part: Part): string {
    switch (part.kind) {
      case 'block': {
        const { color, along: [back, front], half, up: [low, high] } = part;
        const end = isFrontSeen ? front : back;
        const side: Point[] = [at(back, half, low), at(front, half, low), at(front, half, high), at(back, half, high)];
        const face: Point[] = [at(end, half, low), at(end, -half, low), at(end, -half, high), at(end, half, high)];
        const top: Point[] = [at(back, half, high), at(front, half, high), at(front, -half, high), at(back, -half, high)];
        return path(color, side) + path('shadow', side, shadeOf(ahead)) + path(color, face) + path('shadow', face, shadeOf(aside)) + path(color, top);
      }
      case 'pane': {
        const { color, along: [back, front], half, up: [low, high] } = part;
        return path(color, [at(back, half, low), at(front, half, low), at(front, half, high), at(back, half, high)]);
      }
      case 'drum': {
        const [left, bottom] = project(at(...part.at, part.up[0]));
        const radius = part.radius * SIZE;
        const height = (part.up[1] - part.up[0]) * SIZE;
        const flat = radius / 2;
        const rings = Array.from({ length: part.rings ?? 0 }, (_, ring) => `M${-radius} ${round((-height * (ring + 1)) / (part.rings! + 1))}a${radius} ${flat} 0 0 0 ${2 * radius} 0`);
        return `<g class="${part.color}" transform="translate(${left} ${bottom})"><path d="M${-radius} ${-height}V0A${radius} ${flat} 0 0 0 ${radius} 0V${-height}Z"/><path class="shadow" opacity=".2" d="M${-radius} ${-height}V0A${radius} ${flat} 0 0 0 0 ${flat}V${-height}Z"/>${rings.length ? `<path class="rings" d="${rings.join('')}"/>` : ''}<ellipse class="lid" cy="${-height}" rx="${radius}" ry="${flat}"/></g>`;
      }
      case 'wheel': {
        const [left, bottom] = project(at(part.at, part.half, part.radius));
        return `<g transform="matrix(${round(ahead - aside)} ${round((ahead + aside) / 2)} 0 1 ${left} ${bottom})"><circle class="tire" r="${round(part.radius * SIZE)}"/><circle class="hub" r="${round(part.radius * SIZE * 0.4)}"/></g>`;
      }
    }
  }

  const half = vehicle.length / SIZE / 2;
  const ground: Point[] = [at(-half, 8), at(half, 8), at(half, 17), at(-half, 17)];
  const groups = [...vehicle.groups].sort((one, other) => (one.at - other.at) * (isFrontSeen ? 1 : -1));
  return path('cast', ground) + [...vehicle.floor, ...groups.flatMap(({ parts }) => parts)].map(drawPart).join('');
}
