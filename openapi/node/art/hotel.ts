import { box, cast, onLeft, onRight, onTop, place, rect, shape } from './iso';

/** The hotel's size on the ground, with the tower at its right end. */
export const HOTEL = { width: 252, depth: 84 };
const [WALL, RISE, BODY] = [108, 44, 200];

const halo = (room: string, x: number, y: number, radius: number) => `<circle class="halo-of ${room}" cx="${x}" cy="${y}" r="${radius}"/>`;
const pane = (room: string, x: number, y: number, width: number, height: number) =>
  halo(room, x + width / 2, y + height / 2, Math.max(width, height)) + rect(`room ${room}`, x, y, width, height, 2);

/** A small hotel. Each of its rooms has a window of its own, lit when `data-lit` on the drawing names the room. */
export function hotel(): string {
  const { depth } = HOTEL;
  const hedge = [26, 40, 54, 68].map((x) => place([x, depth + 9], '<ellipse class="leaf" cy="-5" rx="9" ry="8"/>')).join('');
  const roof = [
    shape('teal', [-6, depth + 7, WALL - 7], [BODY, depth + 7, WALL - 7], [BODY, depth / 2, WALL + RISE], [-6, depth / 2, WALL + RISE]),
    ...[0.25, 0.5, 0.75].map((share) => {
      const [y, z] = [depth + 7 - (depth / 2 + 7) * share, WALL - 7 + (RISE + 7) * share];
      return shape('tile', [-6, y, z], [BODY, y, z]);
    }),
  ];
  const front = onLeft(
    depth,
    WALL,
    rect('left', 0, 0, BODY, WALL),
    '<path class="slat" d="M0 60H200"/>',
    pane('garden', 20, 70, 44, 38),
    '<path class="frame" d="M42 70v38"/>',
    rect('door teal', 88, 74, 22, 34, 2),
    '<circle class="knob" cx="105" cy="92" r="1.6"/>',
    pane('studio', 138, 72, 26, 20),
    `${halo('library', 42, 38, 30)}<path class="room library" d="M26 54V32a16 13 0 0 1 32 0V54Z"/><path class="frame" d="M42 20v34M26 38h32"/>`,
    pane('harbor', 128, 22, 46, 26),
    '<path class="frame" d="M151 22v26"/>',
    `<text class="sign" x="99" y="69" text-anchor="middle">HOTEL</text>`,
  );
  const balcony = place([122, depth, WALL - 52], box(58, 12, 4), shape('rail', [0, 12, 4], [58, 12, 4], [58, 12, 16], [0, 12, 16]));
  const dormer = place([78, 40, WALL + 6], box(40, 34, 26), onLeft(34, 26, pane('attic', 8, 6, 24, 16)), shape('teal', [-4, 38, 24], [44, 38, 24], [44, 17, 38], [-4, 17, 38]), shape('right', [40, 0, 26], [40, 34, 26], [40, 17, 36]));
  const tower = place(
    [BODY, 8],
    box(52, 60, 156),
    onLeft(60, 156, pane('tower', 14, 18, 24, 34), '<path class="frame" d="M26 18v34"/>', rect('glass', 16, 84, 18, 16, 2), rect('glass', 16, 118, 18, 16, 2)),
    onRight(52, 60, 156, halo('tower', 30, 35, 26), rect('room tower', 18, 18, 24, 34, 2), '<path class="frame" d="M30 18v34"/>', rect('glass', 20, 84, 18, 16, 2), rect('glass', 20, 118, 18, 16, 2)),
    shape('teal', [-6, 66, 154], [58, 66, 154], [26, 30, 206]),
    shape('teal', [58, 66, 154], [58, -6, 154], [26, 30, 206]),
    shape('shade-right', [58, 66, 154], [58, -6, 154], [26, 30, 206]),
    '<path class="mast" d="M-4 -178v-22"/><path class="flag" d="M-4 -200l20 6l-20 7z"/>',
  );
  return [cast(BODY + 52, depth, 18), front, ...roof, dormer, balcony, tower, hedge].join('');
}

export type Method = 'GET' | 'POST' | 'DELETE';

/** One operation of the API, as a crate with its method and a short name on it. */
export const CRATE = { width: 62, depth: 40, height: 36 };
const PAINT: Record<Method, string> = { GET: 'blue', POST: 'violet', DELETE: 'rust' };

export function crate(method: Method, name: string): string {
  const { width, depth, height } = CRATE;
  const ribs = [10, 20, 30].map((x) => `<path class="rib" d="M${x} 4v${height - 8}"/>`).join('');
  return [
    box(width, depth, height, PAINT[method]),
    onTop(height, `<path class="rib" d="M4 ${depth / 2}H${width - 4}"/>`),
    onRight(width, depth, height, ribs),
    onLeft(depth, height, `<text class="stencil" x="${width / 2}" y="16" text-anchor="middle">${method}</text><text class="stencil small" x="${width / 2}" y="28" text-anchor="middle">${name}</text>`),
  ].join('');
}

/** The crane that carries crates across the water, drawn around the middle of one column. */
export function crane(): string {
  const leg = (x: number, y: number) => place([x, y], box(7, 7, 112, 'teal'));
  const tie = (y: number, z: number) => place([-41, y, z], box(82, 7, 7, 'teal'));
  return [
    leg(-41, -47), leg(34, -47), tie(-47, 112),
    leg(-41, 11), leg(34, 11), tie(11, 112),
    place([-6, -108, 119], box(12, 206, 9, 'teal')),
  ].join('');
}
