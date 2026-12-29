import { box, cast, onLeft, onTop, place, plate, project, rect, shape, type Point } from './iso';
import { person, server, tree } from './objects';

/** The drawing's size, and where the back corner of the farm is in it. */
export const SCENE = { width: 1360, height: 800 };
const [LEFT, TOP, SCALE] = [836, 164, 0.93];
const FARM = { width: 556, depth: 404, height: 16 };
const FIELD = { size: 82, gap: 10, x: 154, y: 66 };
const CHAT: Point = [272, 572];
const CHAT_PLATE = { width: 246, depth: 118, height: 12 };
const SHEET = { width: 34, depth: 26, height: 3 };
/** Where the model's two piles of paper stand on its plate: what it read one by one, and with the script. */
const PILES = { plain: [142, 22], code: [202, 22] } as const;

export interface Plot {
  id: string;
  name: string;
  crop: string;
}

const COLUMNS = 4;
/** Row by row, every other row backwards: the drone passes the fields in the order the script reads them. */
const plotAt = (index: number): Point => {
  const [row, step] = [Math.floor(index / COLUMNS), index % COLUMNS];
  const column = row % 2 ? COLUMNS - 1 - step : step;
  return [FIELD.x + column * (FIELD.size + FIELD.gap), FIELD.y + row * (FIELD.size + FIELD.gap)];
};

const toScreen = (point: Point): [number, number] => {
  const [left, top] = project(point);
  return [Math.round(LEFT + left * SCALE), Math.round(TOP + top * SCALE)];
};

/** Where the drone hovers for each place on the farm, and where it starts from. */
export const SPOTS = {
  chat: toScreen([CHAT[0] + 20, CHAT[1] + 40, 112]),
  server: toScreen([78, 332, 128]),
  weather: toScreen([78, 60, 134]),
  tank: toScreen([80, 184, 118]),
};
export const plotSpot = (index: number) => {
  const [x, y] = plotAt(index);
  return toScreen([x + FIELD.size / 2, y + FIELD.size / 2, 40]);
};

const AISLE = 146;
const SERVER_DOOR = [AISLE - 16, 322] as const;
/** The way of a call on the ground: from the server along the aisle, and between the fields to the one it asks. It is drawn in `.routes`. */
export const routeToPlot = (index: number) => {
  const [x, y] = plotAt(index);
  const lane = y + FIELD.size + FIELD.gap / 2;
  const middle = x + FIELD.size / 2;
  return [SERVER_DOOR, [AISLE, SERVER_DOOR[1]] as const, [AISLE, lane] as const, [middle, lane] as const, [middle, y + FIELD.size / 2, 8] as const].map(project);
};
export const ROUTES = {
  weather: [SERVER_DOOR, [AISLE, SERVER_DOOR[1]] as const, [AISLE, 60] as const, [90, 60] as const].map(project),
  tank: [SERVER_DOOR, [AISLE, SERVER_DOOR[1]] as const, [AISLE, 184] as const, [124, 184] as const].map(project),
};

/** Puts a pile in the drawing, and one sheet of paper on it. */
export const pilePlace = (way: keyof typeof PILES) => {
  const [x, y] = PILES[way];
  return `translate(${toScreen([CHAT[0] + x, CHAT[1] + y, CHAT_PLATE.height]).join(' ')}) scale(${SCALE})`;
};
export const sheet = (index: number) => {
  const slip = [0, 1, -1, 0.5][index % 4]!;
  return place([slip, -slip, index * SHEET.height], box(SHEET.width, SHEET.depth, SHEET.height), onTop(SHEET.height, '<path class="ink-lines" d="M6 7H28M6 12H24M6 17H27"/>'));
};
export const topOfPile = (sheets: number) => project([SHEET.width / 2, SHEET.depth / 2, sheets * SHEET.height]);

/** A place of the drawing, as shares of its size, for a label on top of it. */
export const share = ([left, top]: readonly [number, number]) => ({
  left: `${((left / SCENE.width) * 100).toFixed(2)}%`,
  top: `${((top / SCENE.height) * 100).toFixed(2)}%`,
});
export const QUESTION = share(toScreen([CHAT[0] + 142, CHAT[1] + 74, 158]));
export const ANSWER = share(toScreen([CHAT[0] + 280, CHAT[1] + 26, 26]));

function plot({ id, crop, name }: Plot, index: number): string {
  const { size } = FIELD;
  const rows = Array.from({ length: 8 }, (_, row) => `<path class="furrow" d="M4 ${8 + row * 9.6}H${size - 4}"/>`).join('');
  const height = { wheat: 9, barley: 7, potatoes: 5, carrots: 5, lentils: 4 }[crop] ?? 5;
  return place(
    plotAt(index),
    `<g class="plot plot-${id}"><g class="lift">${box(size, size, height, `crop ${crop}`)}${onTop(height, rows, `<text class="plot-name" x="7" y="${size - 8}">${name}</text>`)}</g><g class="mark-of">${place([size / 2, size / 2, height + 12], '<ellipse class="mark-shadow" cy="12" rx="13" ry="6"/><path class="drop" d="M0 -30C9 -17 14 -10 14 -2a14 14 0 0 1 -28 0C-14 -10 -9 -17 0 -30Z"/><path class="coin" d="M-14 -8a14 14 0 1 1 28 0a14 14 0 1 1 -28 0"/><path class="euro" d="M5 -14a7 7 0 1 0 0 12M-7 -10h9M-7 -6h9"/>')}</g></g>`,
  );
}

const drum = (radius: number, height: number, color: string, top: string) =>
  `<path class="${color}" d="M${-radius} ${-height}V0A${radius} ${radius / 2} 0 0 0 ${radius} 0V${-height}Z"/><path class="shade-left" d="M${-radius} ${-height}V0A${radius} ${radius / 2} 0 0 0 0 ${radius / 2}V${-height}Z"/><ellipse class="${top}" cy="${-height}" rx="${radius}" ry="${radius / 2}"/>`;

const tank = () =>
  `<ellipse class="cast" cx="-14" cy="10" rx="50" ry="22"/><g class="tank">${drum(40, 56, 'side-panel', 'rim')}<path class="water" d="M-40 -34V0A40 20 0 0 0 40 0V-34A40 20 0 0 1 -40 -34Z"/><ellipse class="rim-hole" cy="-56" rx="33" ry="16"/></g>`;

const silo = (color: string) =>
  `<ellipse class="cast" cx="-10" cy="7" rx="34" ry="15"/>${drum(25, 84, 'side-panel', 'rim')}<path class="${color}" d="M-25 -84C-25 -112 25 -112 25 -84A25 12.5 0 0 1 -25 -84Z"/><path class="hoop" d="M-25 -28A25 12.5 0 0 0 25 -28M-25 -56A25 12.5 0 0 0 25 -56"/>`;

const mast = () =>
  '<ellipse class="cast" cx="-6" cy="3" rx="16" ry="7"/><path class="pole" d="M0 0V-104"/><path class="pole thin" d="M-20 -78H20"/><g class="cups"><circle class="cup" cx="-20" cy="-78" r="6"/><circle class="cup" cx="20" cy="-78" r="6"/></g><path class="vane" d="M0 -104L26 -112V-96Z"/>';

function tractor(): string {
  const wheel = (x: number, radius: number) => `<g transform="matrix(1 .5 0 1 ${x - 26} ${(x + 26) / 2 - radius})"><circle class="tire" r="${radius}"/><circle class="hub" r="${radius * 0.4}"/></g>`;
  return [cast(54, 26, 10), place([0, 0, 10], box(54, 26, 12, 'blue')), place([2, 1, 22], box(22, 24, 20, 'blue'), onLeft(24, 20, rect('glass', 4, 3, 14, 11, 2))), place([42, 8, 22], box(4, 4, 12)), wheel(12, 12), wheel(45, 8)].join('');
}

/** The laptop the person has the AI chat on. */
const laptop = () =>
  place([0, 0], box(52, 38, 4)) + place([0, 0, 4], shape('screen', [0, 0, 0], [0, 38, 0], [-8, 38, 34], [-8, 0, 34]), '<path class="code-line" d="M-32 6l18 -9M-32 -3l12 -6"/>');

const ROTORS = [[-19, -7], [19, -7], [-19, 7], [19, 7]] as const;

const load = (name: string) => `<g class="load ${name}"><path class="sheet" d="M-13 14L9 9L15 34L-7 39Z"/><path class="sheet-line" d="M-7 19l11 -2.6M-5.6 25l14 -3.2M-4.2 31l9 -2.1"/></g>`;

/** The drone, seen from above and in front. `data-load` says what it carries: the script, or an answer. */
export const drone = () =>
  `<g transform="scale(1.45)"><ellipse class="drone-shadow" cy="62" rx="24" ry="9"/><g class="tilt"><g class="bob">${ROTORS.map(([x, y]) => `<path class="drone-arm" d="M0 0L${x} ${y - 4}"/>`).join('')}<g transform="translate(0 4)">${place([-9, -9, -4], box(18, 18, 9, 'teal'))}</g>${ROTORS.map(([x, y]) => `<g transform="translate(${x} ${y - 7})"><ellipse class="rotor" rx="12" ry="4.6"/><path class="blade" d="M-11 0H11"/></g>`).join('')}${load('script')}${load('answer')}</g></g></g>`;

export function farm(plots: Plot[]): string {
  const { width, depth, height } = FARM;
  return `
<defs>
  <linearGradient id="art-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="stop-blue"/><stop offset="1" class="stop-teal"/></linearGradient>
  <linearGradient id="art-mark" x1="0" y1="0" x2="1" y2="1"><stop offset=".2" class="stop-teal"/><stop offset="1" class="stop-blue"/></linearGradient>
  <radialGradient id="art-glow"><stop offset="0" class="stop-teal" stop-opacity=".5"/><stop offset="1" class="stop-teal" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-sun"><stop offset="0" class="stop-sun" stop-opacity=".34"/><stop offset="1" class="stop-sun" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-pool-teal"><stop offset="0" class="stop-teal" stop-opacity=".16"/><stop offset="1" class="stop-teal" stop-opacity="0"/></radialGradient>
</defs>
<ellipse cx="1090" cy="250" rx="520" ry="330" fill="url(#art-sun)"/>
<ellipse cx="760" cy="640" rx="520" ry="230" fill="url(#art-pool-teal)"/>
<g transform="translate(${LEFT} ${TOP}) scale(${SCALE})">
  ${plate(width, depth, height, 24)}
  ${onLeft(depth, height, '<text class="plate-text" x="30" y="12.5">YOUR MCP SERVER</text>')}
  <g transform="translate(0 -${height})">
    ${place([34, 26], tree(0.85))}
    ${place([176, 24], tree(0.75))}
    ${place([214, 34], tree(0.95))}
    ${place([78, 60], mast())}
    ${place([356, 28], silo('teal'))}
    ${place([420, 28], silo('blue'))}
    ${place([500, 30], tree(0.9))}
    ${plots.map((_, index) => index).sort((one, other) => plotAt(one)[0] + plotAt(one)[1] - plotAt(other)[0] - plotAt(other)[1]).map((index) => plot(plots[index]!, index)).join('')}
    <g class="routes"></g>
    ${place([80, 184], tank())}
    ${place([26, 262], `<g class="machine" transform="scale(.88)">${server()}</g>`)}
    ${place([252, 356], tractor())}
    ${place([392, 378], tree(0.7))}
    ${place([424, 380], tree(0.85))}
    ${place([528, 372], tree(0.8))}
  </g>
  ${place(CHAT, plate(CHAT_PLATE.width, CHAT_PLATE.depth, CHAT_PLATE.height, 18), onLeft(118, 12, '<text class="plate-text" x="18" y="10">AI CHAT</text>'), `<g transform="translate(0 -12)">${place([30, 20], laptop())}${place([104, 74], `<g class="asker">${person()}</g>`)}</g>`)}
</g>`;
}
