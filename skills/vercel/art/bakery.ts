import { box, cast, onLeft, onRight, onTop, place, plate, project, rect, shape, type Point } from './iso';
import { frontMark, tree } from './objects';
import { person } from './people';

/** The drawing's size, and where the back corner of the room is in it. */
export const SCENE = { width: 1360, height: 800 };
const [LEFT, TOP, SCALE] = [850, 334, 1.05];

const ROOM = { width: 318, depth: 262, height: 148 };
const GROUND = { margin: 16, front: 112, height: 18 };
const OVEN = { x: 128, width: 164, depth: 92, height: 112 };
const FRIDGE = { y: 192, width: 52, depth: 58, height: 112 };
const TABLE = { x: 98, y: 124, width: 136, depth: 62, height: 34 };
const COUNTER = { x: 66, y: 222, width: 216, depth: 36, height: 40 };

/** Where the dough can be, each a place on something. */
export const SPOTS = {
  table: project([TABLE.x + 40, TABLE.y + 30, TABLE.height]),
  fridge: project([FRIDGE.width - 6, FRIDGE.y + 31, 44]),
  counter: project([COUNTER.x + 44, COUNTER.y + 18, COUNTER.height + 2]),
  oven: project([OVEN.x + 66, OVEN.depth - 4, 34]),
  tray: project([COUNTER.x + 158, COUNTER.y + 18, COUNTER.height + 3]),
};
export type Spot = keyof typeof SPOTS;

const seams = (count: number, step: number, draw: (at: number) => string) => Array.from({ length: count }, (_, index) => draw(index * step)).join('');

function floor(): string {
  const side = 26;
  const [across, down] = [Math.ceil(ROOM.width / side), Math.ceil(ROOM.depth / side)];
  const tiles = Array.from({ length: across * down }, (_, index) => {
    const [column, row] = [index % across, Math.floor(index / across)];
    if ((column + row) % 2) return '';
    const [x, y] = [column * side, row * side];
    return rect('tile-dark', x, y, Math.min(side, ROOM.width - x), Math.min(side, ROOM.depth - y));
  });
  return onTop(0, rect('tile-light', 0, 0, ROOM.width, ROOM.depth), ...tiles);
}

const bricks = (width: number, height: number) => {
  const rows = Array.from({ length: Math.floor(height / 10) }, (_, row) => `M0 ${row * 10}H${width}${seams(Math.ceil(width / 20), 20, (at) => `M${Math.min(width, at + (row % 2 ? 10 : 0))} ${row * 10}v10`)}`);
  return `<path class="mortar" d="${rows.join('')}"/>`;
};

/** The books and jars on the wall. The large book is the recipe book: the skills. */
function shelf(): string {
  const board = (y: number, z: number, length: number) => place([0, y, z], box(16, length, 4, 'wood'));
  const jar = (y: number, z: number, look: string) => place([8, y, z], `<path class="jar ${look}" d="M-7 0v-15q0 -3 3 -3h8q3 0 3 3v15a7 3 0 0 1 -14 0z"/><rect class="jar-lid" x="-6" y="-22" width="12" height="5" rx="1.500"/>`);
  return [
    board(18, 62, 158),
    jar(30, 66, 'jam'),
    jar(48, 66, 'flour'),
    place([2, 70, 66], '<g class="book">', box(10, 52, 62, 'cover'), onRight(10, 52, 62, rect('cover-line', 6, 6, 40, 50, 2), '<path class="ear" d="M26 40V16M26 23q-8 -1 -8 -8q8 1 8 8q0 -7 8 -8q0 7 -8 8M26 32q-8 -1 -8 -8q8 1 8 8q0 -7 8 -8q0 7 -8 8"/><text class="cover-text" x="26" y="52">RECIPES</text>'), '</g>'),
    jar(138, 66, 'grain'),
    jar(156, 66, 'jam'),
  ].join('');
}

/** The recipe book, open beside the dough. */
const openBook = () =>
  place(
    [TABLE.x + 98, TABLE.y + 30, TABLE.height],
    '<g class="open-book" transform="scale(1.3)"><path class="book-back" d="M-30 -2L-2 -16L30 0L2 14Z"/><path class="book-page" d="M-27 -4Q-16 -14 -1 -15L0 9Q-14 2 -27 -4Z"/><path class="book-page" d="M-1 -15Q14 -10 27 -1Q14 4 0 9Z" /><path class="book-text" d="M-19 -5l12 -5M-15 -2l12 -5M-10 1l8 -3M6 -8l12 5M5 -3l10 4"/></g>',
  );

function oven(): string {
  const { width, depth, height } = OVEN;
  return place(
    [OVEN.x, 0],
    cast(width, depth, 14),
    box(width, depth, height, 'brick'),
    onLeft(depth, height, bricks(width, height), rect('oven-arch', 24, 34, 86, 56, 12), '<path class="oven-mouth" d="M32 84V62a35 24 0 0 1 70 0v22z"/><path class="oven-fire" d="M38 84c0 -14 8 -14 9 -24c8 6 7 12 11 14c2 -10 10 -14 9 -24c12 8 9 18 13 22c3 -2 4 -7 4 -10c8 7 9 14 9 22z"/>', rect('oven-sill', 26, 84, 82, 6, 2), '<circle class="dial" cx="136" cy="48" r="13"/><path class="dial-marks" d="M127 57l2 -2M125 48h3M127 39l2 2M136 36v3M145 39l-2 2M147 48h-3"/><g class="needle"><path d="M136 48V39"/></g>'),
    onRight(width, depth, height, bricks(depth, height)),
    place([-4, -4, height], box(width + 8, depth + 8, 7, 'stone')),
    place([54, 18, height + 7], box(48, 48, 34, 'brick'), onLeft(48, 34, bricks(48, 34)), onRight(48, 48, 34, bricks(48, 34)), place([-4, -4, 34], box(56, 56, 7, 'stone'))),
    `<g class="smoke" transform="translate(${project([78, 42, height + 56]).join(' ')})"><circle r="9"/><circle cx="7" cy="-19" r="12"/><circle cx="-3" cy="-42" r="15"/></g>`,
  );
}

function fridge(): string {
  const { y, width, depth, height } = FRIDGE;
  return place(
    [0, y],
    cast(width, depth, 10),
    box(width, depth, height, 'steel'),
    onRight(width, depth, height, rect('steel-door', 4, 5, depth - 8, 34, 4), rect('steel-door', 4, 43, depth - 8, height - 50, 4), rect('handle', 9, 24, 3.5, 12, 1.5), rect('handle', 9, 48, 3.5, 24, 1.5), '<path class="flake" d="M38 13v16M31 17l14 8M45 17l-14 8"/>'),
  );
}

function table(): string {
  const { x, y, width, depth, height } = TABLE;
  return place(
    [x, y],
    cast(width, depth, 12),
    ...[[4, 4], [width - 12, 4], [4, depth - 12], [width - 12, depth - 12]].map(([left, down]) => place([left!, down!], box(8, 8, height - 6, 'wood'))),
    place([0, 0, height - 6], box(width, depth, 6, 'wood')),
    onTop(height, '<ellipse class="flour-dust" cx="40" cy="31" rx="31" ry="21"/>'),
    place([14, 10, height], `<g transform="rotate(-27)"><rect class="pin" x="-20" y="-7" width="40" height="8" rx="4"/><path class="pin-grip" d="M-27 -3h7M20 -3h7"/></g>`),
  );
}

function counter(): string {
  const { x, y, width, depth, height } = COUNTER;
  const panels = seams(4, 53, (at) => rect('panel', 6 + at, 9, 45, height - 15, 3));
  return place(
    [x, y],
    cast(width, depth, 14),
    box(width, depth, height, 'cream'),
    onLeft(depth, height, panels),
    place([-3, -3, height], box(width + 6, depth + 6, 4, 'teal')),
    onTop(height + 4, rect('tray', 122, 5, 76, 26, 4)),
  );
}

/** The two walls that are left, and where the others were cut. */
function walls(): string {
  const { width, depth, height } = ROOM;
  const stripe = (length: number) => rect('wall-base', 0, height - 34, length, 34) + rect('wall-rail', 0, height - 37, length, 4);
  return [
    onLeft(0, height, rect('wall-right', 0, 0, width, height), stripe(width), '<g transform="translate(34 28)"><rect class="window-frame" x="-3" y="-3" width="62" height="58" rx="4"/><rect class="window-light" width="56" height="52" rx="2"/><path class="window-bars" d="M28 0v52M0 26h56"/></g>'),
    onRight(0, depth, height, rect('wall-left', 0, 0, depth, height), stripe(depth)),
    place([-7, -7, 0], shape('wall-cut', [0, 0, height], [width + 7, 0, height], [width + 7, 7, height], [7, 7, height], [7, depth + 7, height], [0, depth + 7, height])),
    onRight(width, 0, height, rect('wall-cut', 0, 0, 7, height)),
    onLeft(depth, height, `<g transform="translate(-7 -3.500)">${rect('wall-cut', 0, 0, 7, height)}</g>`),
  ].join('');
}

const stool = (x: number, y: number) => place([x, y], '<ellipse class="cast" cx="-4" cy="2" rx="13" ry="5"/>', '<path class="sack" d="M-15 0c-4 -14 -1 -24 4 -29q11 5 22 0c6 6 8 17 4 29q-15 9 -30 0z"/><path class="sack-tie" d="M-11 -28q11 6 22 0"/><path class="ear" d="M0 -5v-14M0 -13q-6 0 -6 -6q6 0 6 6q0 -6 6 -6q0 6 -6 6"/>');

/** The colors that run into each other. The layout draws them once, for every drawing on the page. */
export const artDefs = `<defs>
  <linearGradient id="art-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="stop-blue"/><stop offset="1" class="stop-teal"/></linearGradient>
  <linearGradient id="art-mark" x1="0" y1="0" x2="1" y2="1"><stop offset=".2" class="stop-teal"/><stop offset="1" class="stop-blue"/></linearGradient>
  <radialGradient id="art-glow"><stop offset="0" class="stop-teal" stop-opacity=".5"/><stop offset="1" class="stop-teal" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-warmth"><stop offset="0" class="stop-warmth" stop-opacity=".75"/><stop offset="1" class="stop-warmth" stop-opacity="0"/></radialGradient>
  <linearGradient id="art-fire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd36e"/><stop offset="1" stop-color="#e8622c"/></linearGradient>
</defs>`;

/** The dough, before it is baked. The page shows a line for every fold. */
export const dough = () =>
  '<g class="dough"><ellipse class="cast" cx="-3" cy="3" rx="21" ry="8"/><path class="dough-body" d="M-22 0c-1 -11 9 -19 22 -19s24 8 22 19c-4 8 -40 8 -44 0z"/><path class="dough-light" d="M-12 -11q6 -5 13 -5"/><path class="dough-layers" d="M-20 -4q20 8 40 0M-20 0q20 8 40 0M-18 -8q18 7 36 0"/></g>';

/** Everything that stands still. The page moves the dough, the book and the bread. */
export function bakery(): string {
  const { width, depth } = ROOM;
  const { margin, front, height } = GROUND;
  const customer: Point = [COUNTER.x + 116, COUNTER.y + 92];
  return `
<ellipse class="pool" cx="880" cy="430" rx="560" ry="350" fill="url(#art-warmth)"/>
<g transform="translate(${LEFT} ${TOP}) scale(${SCALE})">
  ${place([-margin, -margin, -height], plate(width + margin * 2, depth + margin + front, height, 22))}
  ${onLeft(depth + front, 0, '<text class="plate-text" x="30" y="12">YOUR MCP SERVER</text>')}
  ${floor()}
  ${walls()}
  ${shelf()}
  ${oven()}
  ${fridge()}
  ${place([TABLE.x + 44, TABLE.y - 16], `<g transform="scale(.82)">${person('baker')}</g>`)}
  ${table()}
  ${openBook()}
  ${stool(290, 132)}
  <g class="behind"></g>
  ${counter()}
  <g class="out"></g>
  <g class="traveller" transform="translate(${SPOTS.table.join(' ')})">${dough()}</g>
  ${place([width - 26, depth + 62], tree(0.8))}
  ${place([22, depth + 62], frontMark(0.46))}
  ${place(customer, `<g transform="scale(.82)">${person('guest')}</g>`)}
</g>`;
}
