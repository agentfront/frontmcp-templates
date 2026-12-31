import type { ShowId } from '@/theater/shows';
import { AISLE_AFTER, ROWS, SEATS } from '@/theater/seats';

import { box, cast, onLeft, onRight, onTop, place, plate, project, rect, shape, type Point } from './iso';
import { frontMark, tree } from './objects';
import { person, sitter } from './people';
import { OPENING, SETS } from './sets';

/** The drawing's size, and where the back corner of the hall is in it. */
export const SCENE = { width: 1360, height: 800 };
const [LEFT, TOP, SCALE] = [934, 238, 1.1];

const SEAT = { across: 25, back: 27, aisle: 24, first: { x: 22, y: 118 } };
const HALL = { width: 318, depth: 344, height: 140 };
/** The stage, its floor above the hall, and the wall in front of it with the opening. */
const STAGE = { depth: 84, floor: 20 };
const FRAME = { left: (HALL.width - OPENING.width) / 2, top: HALL.height - STAGE.floor - OPENING.height };
const GROUND = { margin: 14, height: 16 };
const BOX = { x: 176, y: HALL.depth + 66, width: 96, depth: 60, height: 70 };
const YARD = { x: 118, y: HALL.depth + GROUND.margin + 4, width: 226, depth: 148 };

const cornerOf = ({ row, number }: { row: number; number: number }): Point => [
  SEAT.first.x + (number - 1) * SEAT.across + (number > AISLE_AFTER ? SEAT.aisle : 0),
  SEAT.first.y + row * SEAT.back,
];

/** Places inside the drawing, where a light falls and where paper flies. */
export const SPOTS = {
  seat(id: string) {
    const [x, y] = cornerOf(SEATS.find((seat) => seat.id === id)!);
    return project([x + 9, y + 10, 16]);
  },
  lamp: project([6, 206, 122]),
  boxOffice: project([BOX.x + 48, BOX.y + BOX.depth + 4, 34]),
  chat: [-424, 200] as [number, number],
};

/** One chair, seen from behind. Its back hides most of who sits in it. */
function seat({ id, row, number }: (typeof SEATS)[number], index: number): string {
  return place(
    cornerOf({ row, number }),
    `<g class="seat" data-seat="${id}">`,
    box(18, 15, 8, 'velvet'),
    `<g transform="translate(${project([9, 9, 6]).join(' ')})">${sitter(index)}</g>`,
    place([0, 14], box(18, 4, 21, 'velvet back'), onLeft(4, 21, rect('piping', 3, 3, 12, 12, 3), '<path class="reserved" d="M4 4h10v10h-10z"/><path class="reserved-line" d="M6.500 7.500h5M6.500 10.500h3"/>')),
    '</g>',
  );
}

/** What is painted on the boards, seen through the opening of the wall. */
function stage(): string {
  const { width, height } = OPENING;
  const boards = (Object.keys(SETS) as ShowId[]).map((show) => {
    const layers = SETS[show].map(({ y, draw }) => place([FRAME.left, y, STAGE.floor + height], `<g transform="matrix(1 .5 0 1 0 0)">${draw}</g>`));
    return `<g class="set" data-set="${show}">${layers.join('')}</g>`;
  });
  return [
    `<g clip-path="url(#stage-opening)">`,
    onLeft(0, HALL.height, rect('stage-back', 0, 0, HALL.width, HALL.height)),
    place([0, 0, STAGE.floor], onTop(0, rect('stage-floor', 0, 0, HALL.width, STAGE.depth))),
    ...boards,
    onLeft(STAGE.depth, STAGE.floor + height, `<g transform="translate(${FRAME.left} 0)">
      ${curtain('left', 0)}${curtain('right', width / 2)}
      <g class="iron">${rect('iron-sheet', 0, 0, width, height)}<g class="iron-text"></g></g>
      <path class="valance" d="M0 0h${width}v9${Array.from({ length: 10 }, () => `q-13 13 -26 0`).join('')}z"/>
    </g>`),
    '</g>',
  ].join('');
}

function curtain(side: 'left' | 'right', from: number): string {
  const half = OPENING.width / 2;
  const folds = Array.from({ length: 9 }, (_, index) => `M${from + 8 + index * 14.5} 0V${OPENING.height}`).join('');
  return `<g class="curtain ${side}">${rect('velvet-cloth', from, 0, half, OPENING.height)}<path class="fold" d="${folds}"/>${rect('hem', from, OPENING.height - 5, half, 5)}</g>`;
}

const seams = (width: number, depth: number) => `<path class="roof-seam" d="${Array.from({ length: Math.ceil(width / 20) - 1 }, (_, index) => `M${(index + 1) * 20} 0V${depth}`).join('')}"/>`;
const skylight = (x: number, y: number) => rect('skylight', x, y, 44, 34, 3) + `<path class="roof-seam" d="M${x + 22} ${y}v34M${x} ${y + 17}h44"/>`;

/** The wall in front of the stage: a hole in a golden frame, and the name of the show above it. */
function stageWall(): string {
  const { left, top } = FRAME;
  const { width, height } = OPENING;
  const bulbs = Array.from({ length: 21 }, (_, index) => `<circle class="bulb" cx="${left + 6 + index * 12.4}" cy="${top + height + 5}" r="1.900"/>`).join('');
  return [
    onLeft(
      STAGE.depth,
      HALL.height,
      `<path class="wall-front" fill-rule="evenodd" d="M0 0H${HALL.width}V${HALL.height}H0ZM${left} ${top}h${width}v${height}h${-width}z"/>`,
      rect('gold-frame', left - 2.5, top - 2.5, width + 5, height + 5, 2),
      rect('apron', left - 6, top + height + 1, width + 12, HALL.height - top - height - 1),
      bulbs,
      `<g class="marquee">${rect('marquee-board', HALL.width / 2 - 98, 3, 196, 19, 4)}<text class="marquee-text" x="${HALL.width / 2}" y="16.500"></text></g>`,
    ),
    onRight(HALL.width, STAGE.depth, HALL.height, rect('right', 0, 0, STAGE.depth, HALL.height), rect('door', 46, HALL.height - 48, 24, 48, 2), '<circle class="knob" cx="51" cy="116" r="2"/>', rect('bill', 12, 58, 24, 34, 1), '<path class="bill-star" d="M24 66l2.400 5l5.500 .7l-4 3.800l1 5.500l-4.900 -2.700l-4.900 2.700l1 -5.500l-4 -3.800l5.500 -.7z"/>'),
    place([-3, -3, HALL.height], box(HALL.width + 6, STAGE.depth + 6, 4, 'gold')),
    place([-3, -3, HALL.height + 4], box(HALL.width + 6, STAGE.depth + 6, 5, 'roof'), onTop(5, seams(HALL.width + 6, STAGE.depth + 6), skylight(118, 26), skylight(178, 26))),
    place([20, 14, HALL.height + 9], box(60, 44, 20)),
    place([18, 12, HALL.height + 29], box(64, 48, 4, 'roof'), onTop(4, seams(64, 48))),
    place([262, 34, HALL.height + 9], '<path class="pole" d="M0 0V-44"/><path class="roof-flag" d="M0 -44q12 -6 22 0t20 0v17q-10 5 -20 0t-22 0z"/>'),
  ].join('');
}

/** The wall on the left, with two boxes where people watch from above. */
function sideWall(): string {
  const { depth, height } = HALL;
  const length = depth - STAGE.depth;
  const loge = (y: number) =>
    place([0, y, 62], shape('loge-inside', [0, 0, 0], [0, 52, 0], [0, 52, 40], [0, 0, 40]), place([0, 0, 0], box(17, 52, 5, 'gold')), `<g transform="translate(${project([7, 18]).join(' ')})">${sitter(y)}</g><g transform="translate(${project([7, 36]).join(' ')})">${sitter(y + 4)}</g>`, place([13, 0], box(4, 52, 14, 'velvet'), place([0, 0, 14], box(5, 52, 2, 'gold'))));
  return [
    onRight(0, depth, height, rect('hall-wall', 0, 0, length, height), Array.from({ length: 12 }, (_, index) => rect('wall-stripe', index * 22 + 8, 0, 7, height)).join(''), rect('wainscot', 0, height - 30, length, 30), rect('cut', 0, 0, length, 4)),
    loge(118),
    loge(192),
    place([0, 262], onRight(0, 40, 62, rect('exit', 4, 6, 28, 56, 2), rect('exit-sign', 9, -5, 18, 7, 1.5))),
  ].join('');
}

function floor(): string {
  const { width, depth } = HALL;
  const aisle = SEAT.first.x + AISLE_AFTER * SEAT.across - 1;
  const letters = ROWS.map((name, row) => `<text class="row-letter" x="${aisle + SEAT.aisle / 2 - 2}" y="${SEAT.first.y + row * SEAT.back + 13}">${name}</text>`).join('');
  return onTop(0, rect('hall-floor', 0, STAGE.depth, width, depth - STAGE.depth), rect('carpet', aisle, STAGE.depth, SEAT.aisle - 4, depth - STAGE.depth), rect('carpet', 0, STAGE.depth, width, 24), rect('carpet', 0, depth - 14, width, 14), letters);
}

/** Where the walls were cut, as on the plan of an architect. */
const cutWalls = () => place([0, HALL.depth - 4], box(HALL.width, 4, 9, 'cut-wall')) + place([HALL.width - 4, STAGE.depth], box(4, HALL.depth - STAGE.depth, 9, 'cut-wall'));

export const BOX_CORNER = [BOX.x, BOX.y] as const;

/** The box office is the MCP server: every seat is asked for here. */
export function boxOffice(): string {
  const { width, depth, height } = BOX;
  const stripes = [0, 1, 2, 3, 4, 5].map((index) => shape(index % 2 ? 'awning-light' : 'awning', [index * 14 + 6, 0, 0], [index * 14 + 20, 0, 0], [index * 14 + 20, 12, -9], [index * 14 + 6, 12, -9])).join('');
  return place(
    [BOX.x, BOX.y],
    cast(width, depth, 16),
    box(width, depth, height),
    onLeft(depth, height, rect('window-frame', 13, 18, 62, 30, 3), rect('window-light', 16, 21, 56, 27, 2)),
    `<g clip-path="url(#box-window)"><g transform="translate(${project([44, depth, -13]).join(' ')}) scale(.66)">${person('clerk')}</g></g>`,
    onLeft(depth, height, '<path class="grille" d="M28 21v27M60 21v27"/>', rect('plate-sign', 20, 56, 48, 10, 2), '<text class="sign-text" x="44" y="63.500">TICKETS</text>'),
    place([11, depth, height - 51], box(66, 6, 3, 'wood')),
    place([0, depth, height - 7], stripes),
    onRight(width, depth, height, rect('door', 16, 22, 24, 48, 2), '<circle class="knob" cx="21" cy="47" r="2"/>'),
    place([-3, -3, height], box(width + 6, depth + 6, 4, 'teal')),
    place([-3, -3, height + 4], box(width + 6, depth + 6, 6)),
    place([width / 2, depth / 2, height + 11], frontMark(0.62)),
  );
}

const ropes = () => {
  const post = (x: number, y: number) => place([x, y], '<ellipse class="post-foot" rx="6" ry="3"/><path class="rope-post" d="M0 0V-26"/><circle class="post-top" cy="-27" r="3"/>');
  const rope = (from: Point, to: Point) => {
    const [[x1, y1], [x2, y2]] = [project(from), project(to)];
    return `<path class="rope" d="M${x1} ${y1 - 24}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 - 10} ${x2} ${y2 - 24}"/>`;
  };
  const [one, two, three]: Point[] = [[170, HALL.depth + 144], [200, HALL.depth + 144], [230, HALL.depth + 144]];
  return [one, two, three].map((at) => post(at![0], at![1])).join('') + rope(one!, two!) + rope(two!, three!);
};

const outline = (...points: Point[]) => `M${points.map((point) => project(point).join(' ')).join('L')}Z`;

/** The colors that run into each other, and what hides behind an edge. The layout draws them once, for every drawing on the page. */
export const artDefs = `<defs>
  <linearGradient id="art-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="stop-blue"/><stop offset="1" class="stop-teal"/></linearGradient>
  <linearGradient id="art-mark" x1="0" y1="0" x2="1" y2="1"><stop offset=".2" class="stop-teal"/><stop offset="1" class="stop-blue"/></linearGradient>
  <radialGradient id="art-glow"><stop offset="0" class="stop-teal" stop-opacity=".5"/><stop offset="1" class="stop-teal" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-velvet"><stop offset=".1" class="stop-velvet" stop-opacity=".5"/><stop offset="1" class="stop-velvet" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-gold"><stop offset="0" class="stop-gold" stop-opacity=".55"/><stop offset="1" class="stop-gold" stop-opacity="0"/></radialGradient>
  <linearGradient id="art-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="stop-light" stop-opacity=".85"/><stop offset="1" class="stop-light" stop-opacity=".16"/></linearGradient>
  <clipPath id="stage-opening"><path d="${outline(...([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([right, up]): Point => [FRAME.left + right * OPENING.width, STAGE.depth, STAGE.floor + up * OPENING.height]))}"/></clipPath>
  <clipPath id="box-window"><path d="${outline([16, BOX.depth, 22], [72, BOX.depth, 22], [72, BOX.depth, 49], [16, BOX.depth, 49])}"/></clipPath>
</defs>`;

/** Everything that stands still. The page moves the curtain, the lights and the people. */
export function theater(): string {
  const { margin, height } = GROUND;
  return `
<ellipse class="pool" cx="1010" cy="330" rx="520" ry="370" fill="url(#art-velvet)"/>
<ellipse class="pool" cx="760" cy="620" rx="400" ry="210" fill="url(#art-gold)"/>
<g transform="translate(${LEFT} ${TOP}) scale(${SCALE})">
  ${place([-margin, -margin, -height], plate(HALL.width + margin * 2, HALL.depth + margin * 2, height, 20))}
  ${floor()}
  ${sideWall()}
  ${stage()}
  ${stageWall()}
  <g class="audience">${SEATS.map(seat).join('')}</g>
  ${cutWalls()}
  ${place([YARD.x, YARD.y, -height], plate(YARD.width, YARD.depth, height, 20), onLeft(YARD.depth, height, '<text class="plate-text" x="26" y="12">YOUR MCP SERVER</text>'))}
  ${place([YARD.x + 206, YARD.y + 30], tree(0.8))}
  ${boxOffice()}
  ${ropes()}
  ${place([148, HALL.depth + 132], `<g transform="scale(.62)">${person('guest')}</g>`)}
  <g class="lamp">${place([0, 206, 122], '<path class="lamp-arm" d="M0 0l8 -3"/><path class="lamp-body" d="M3 -9l13 3v9l-13 3z"/>')}</g>
  <g class="beams"></g>
  <g class="sky"></g>
</g>`;
}
