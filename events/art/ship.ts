import type { Pose } from './course';
import { project, type Point } from './iso';

/**
 * A ship that can look any way. The other drawings stand still, so they are drawn once.
 * This one is drawn again for every step it makes: each part says where it is on the ship, and `drawShip` turns it.
 */
type Spot = readonly [along: number, across: number];

interface Solid {
  kind: 'solid';
  color: string;
  /** Its outline on the deck, once around. It has no dents. */
  outline: Spot[];
  up: [number, number];
}

interface Drum {
  kind: 'drum';
  color: string;
  at: Spot;
  radius: number;
  up: [number, number];
}

/** A mast with a flag or a sail. Cloth hangs from it to the back. */
interface Mast {
  kind: 'mast';
  at: Spot;
  up: [number, number];
  cloth: { color: string; from: number; to: number; length: number; hasSkull?: boolean };
}

type Part = Solid | Drum | Mast;

export interface Ship {
  length: number;
  /** How high its label stands. Less than nothing is under the ship. */
  label: number;
  hull: Part[];
  load: Part[];
}

const hullOf = (length: number, half: number): Spot[] => [
  [-length / 2, -half * 0.8],
  [-length / 2 + 4, -half],
  [length * 0.16, -half],
  [length * 0.3, -half * 0.82],
  [length * 0.42, -half * 0.42],
  [length / 2, 0],
  [length * 0.42, half * 0.42],
  [length * 0.3, half * 0.82],
  [length * 0.16, half],
  [-length / 2 + 4, half],
  [-length / 2, half * 0.8],
];

const block = (color: string, [from, to]: [number, number], half: number, up: [number, number]): Solid => ({
  kind: 'solid',
  color,
  outline: [[from, -half], [to, -half], [to, half], [from, half]],
  up,
});
const drum = (color: string, at: Spot, radius: number, up: [number, number]): Drum => ({ kind: 'drum', color, at, radius, up });

const shrink = (outline: Spot[], share: number) => outline.map(([along, across]): Spot => [along * share, across * share]);

const hull = (color: string, length: number, half: number, height: number): Part[] => {
  const outline = hullOf(length, half);
  return [
    { kind: 'solid', color: 'dark', outline: shrink(outline, 0.95), up: [0, 4] },
    { kind: 'solid', color, outline, up: [4, height] },
    { kind: 'solid', color: 'deck', outline: shrink(outline, 0.9), up: [height, height] },
  ];
};

const cabin = (color: string, floor: number): Part[] => [
  block('top', [-42, -22], 10.5, [floor, floor + 15]),
  block('windows', [-41.4, -22.6], 10.7, [floor + 6, floor + 11]),
  block('top', [-39, -25], 8, [floor + 15, floor + 26]),
  block('windows', [-38.4, -25.6], 8.2, [floor + 18, floor + 23]),
  block(color, [-41, -23], 9.5, [floor + 26, floor + 28]),
  drum(color, [-36, 0], 3.6, [floor + 28, floor + 39]),
];

/** Carries crates. */
export const freighter = (color: string): Ship => ({
  length: 112,
  label: 66,
  hull: hull(color, 112, 17, 17),
  load: [
    ...cabin(color, 17),
    block('crate', [-16, -3], 11, [17, 29]),
    block('crate', [0, 13], 11, [17, 29]),
    block('crate', [-9, 4], 8, [29, 40]),
    block('crate', [16, 27], 9, [17, 27]),
  ],
});

/** Carries barrels. */
export const cutter = (color: string): Ship => ({
  length: 104,
  label: 80,
  hull: hull(color, 104, 16, 16),
  load: [
    ...cabin(color, 16),
    ...[-12, 0, 12, 24].flatMap((along) => [drum('barrel', [along, -6], 5.4, [16, 28]), drum('barrel', [along, 6], 5.4, [16, 28])]),
    drum('barrel', [0, 0], 5.4, [28, 39]),
  ],
});

/** Small, dark, and up to no good. */
export const pirateBoat: Ship = {
  length: 76,
  label: -56,
  hull: hull('timber', 76, 13, 13),
  load: [
    block('timber', [-34, -20], 9, [13, 20]),
    { kind: 'mast', at: [2, 0], up: [13, 78], cloth: { color: 'black-sail', from: 30, to: 70, length: 34, hasSkull: true } },
  ],
};

const round = (value: number) => Math.round(value * 100) / 100;
const toText = (point: Point) => {
  const [x, y, z = 0] = point;
  return `${round(x - y)} ${round((x + y) / 2 - z)}`;
};
const path = (className: string, points: Point[], opacity?: number) =>
  `<path class="${className}" d="M${points.map(toText).join('L')}Z"${opacity === undefined ? '' : ` opacity="${round(opacity)}"`}/>`;

/** Walls that look down to the left lie in the shade, as on every other drawing. */
const shadeOf = (towardsLeft: number) => 0.08 + 0.2 * Math.max(0, towardsLeft) ** 2;

/** The ship as it looks in this place. `size` 1 is a freighter of 112. */
export function drawShip(ship: Ship, { x, y, angle }: Pose, size = 1): string {
  const [ahead, aside] = [Math.cos(angle), Math.sin(angle)];
  /** A point of the ship: so far to its front, and so far to its right. */
  const at = ([along, across]: Spot, z = 0): Point => [x + (ahead * along - aside * across) * size, y + (aside * along + ahead * across) * size, z * size];

  function drawSolid({ color, outline, up: [low, high] }: Solid): string {
    const walls = outline.map((spot, index) => {
      const [from, to] = [at(spot), at(outline[(index + 1) % outline.length]!)];
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
      const [outX, outY] = [(to[1] - from[1]) / length, (from[0] - to[0]) / length];
      return { spot, next: outline[(index + 1) % outline.length]!, outX, outY };
    });
    const seen = high > low ? walls.filter(({ outX, outY }) => outX + outY > 0.001) : [];
    const drawn = seen.map(({ spot, next, outY }) => {
      const wall = [at(spot, low), at(next, low), at(next, high), at(spot, high)];
      return path(color, wall) + path('shadow', wall, shadeOf(outY));
    });
    return drawn.join('') + (color === 'windows' ? '' : path(color, outline.map((spot) => at(spot, high))));
  }

  function drawDrum({ color, at: spot, radius, up: [low, high] }: Drum): string {
    const [left, bottom] = project(at(spot, low));
    const [wide, height] = [radius * size, (high - low) * size];
    return `<g class="${color}" transform="translate(${left} ${bottom})"><path d="M${-wide} ${-height}V0A${wide} ${wide / 2} 0 0 0 ${wide} 0V${-height}Z"/><path class="shadow" opacity=".2" d="M${-wide} ${-height}V0A${wide} ${wide / 2} 0 0 0 0 ${wide / 2}V${-height}Z"/><ellipse class="lid" cy="${-height}" rx="${wide}" ry="${wide / 2}"/></g>`;
  }

  function drawMast({ at: spot, up: [low, high], cloth }: Mast): string {
    const [along] = spot;
    const [[left, bottom], [, top]] = [project(at(spot, low)), project(at(spot, high))];
    const pole = `<path class="mast" d="M${left} ${bottom}V${top}"/>`;
    const corners = [at([along, 0], cloth.to), at([along - cloth.length, 0], cloth.to - 6), at([along - cloth.length * 0.8, 0], cloth.from + 4), at([along, 0], cloth.from)];
    const [middleX, middleY] = project(at([along - cloth.length * 0.46, 0], (cloth.from + cloth.to) / 2 + 1));
    const skull = `<g class="skull" transform="translate(${middleX} ${middleY})"><circle r="6.4" cy="-2"/><rect x="-3.6" y="2" width="7.2" height="5" rx="1.6"/><circle class="eye" cx="-2.4" cy="-2" r="1.6"/><circle class="eye" cx="2.4" cy="-2" r="1.6"/></g>`;
    return path(cloth.color, corners) + pole + (cloth.hasSkull ? skull : '');
  }

  const draw = (part: Part) => (part.kind === 'solid' ? drawSolid(part) : part.kind === 'drum' ? drawDrum(part) : drawMast(part));
  const placeOf = (part: Part): Spot => (part.kind === 'solid' ? [middle(part.outline, 0), middle(part.outline, 1)] : part.at);
  const depthOf = (part: Part) => {
    const [groundX, groundY] = at(placeOf(part));
    return groundX + groundY + (part.kind === 'mast' ? 0 : part.up[0] * 4);
  };
  const [shadowX, shadowY] = [x + 7, y + 7];
  const shadow = hullOf(ship.length, 17).map(([along, across]): Point => [shadowX + (ahead * along - aside * across) * size, shadowY + (aside * along + ahead * across) * size]);
  return path('on-water', shadow) + ship.hull.map(draw).join('') + [...ship.load].sort((one, other) => depthOf(one) - depthOf(other)).map(draw).join('');
}

const middle = (outline: Spot[], side: 0 | 1) => outline.reduce((total, spot) => total + spot[side], 0) / outline.length;
