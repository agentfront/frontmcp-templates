import { crane, crate, CRATE, hotel, type Method } from './hotel';
import { box, onLeft, place, plate, project, type Point } from './iso';
import { person, server, tree } from './objects';

/** The drawing's size, and where the harbor's middle is in it. */
export const SCENE = { width: 1360, height: 800 };
const [LEFT, TOP, SCALE] = [672, 338, 0.94];
const [COLUMN, FIRST] = [77, 12];
const [HOME, QUAY] = [-94, 26];
export const DECK = 16;

const toScreen = (point: Point): [number, number] => {
  const [left, top] = project(point);
  return [Math.round(LEFT + left * SCALE), Math.round(TOP + top * SCALE)];
};
/** A place of the drawing, as shares of its size, for a label on top of it. */
const share = (left: number, top: number) => ({ left: `${((left / SCENE.width) * 100).toFixed(2)}%`, top: `${((top / SCENE.height) * 100).toFixed(2)}%` });

export interface Cargo {
  method: Method;
  /** What stands on the crate. */
  name: string;
}

const columnAt = (index: number) => FIRST + index * COLUMN;
const middleOf = (index: number) => columnAt(index) + CRATE.width / 2;

/** From a crate's place on the quay back to its place at the API. */
export const CROSSING = project([0, HOME - QUAY]);
/** Where the crane stands for each column, and its trolley on each shore. */
export const craneAt = (index: number) => project([middleOf(index), 0]);
export const TROLLEY = { api: project([0, HOME + CRATE.depth / 2]), quay: project([0, QUAY + CRATE.depth / 2]) };
export const IDLE_COLUMN = 2;
export const labelOf = (index: number) => share(...toScreen([middleOf(index), QUAY + CRATE.depth / 2, DECK + CRATE.height + 14]));
export const API_LABEL = share(...toScreen([196, -196, DECK + 194]));
/** Where the person's phone is, and the two bubbles of the chat. */
const PHONE = toScreen([352, 190, DECK + 40]);
export const QUESTION = share(792, 532);
export const ANSWER = share(560, 618);

const arc = ([fromX, fromY]: [number, number], [toX, toY]: [number, number], rise: number) =>
  `M${fromX} ${fromY}Q${(fromX + toX) / 2} ${Math.min(fromY, toY) - rise} ${toX} ${toY}`;
const topOf = (index: number) => toScreen([middleOf(index), QUAY + CRATE.depth / 2, DECK + CRATE.height]);

/** The two ways a question travels: from the chat to a tool, and from the tool to the API. */
export const askArc = (index: number) => arc(PHONE, topOf(index), 30);
export const callArc = (index: number) => arc(topOf(index), toScreen([176, -146, DECK + 60]), 70);

export function harbor(cargo: Cargo[]): string {
  const home = cargo.map(({ method, name }, index) => place([columnAt(index), HOME], `<g class="home home-${index}">${crate(method, name)}</g>`));
  const slots = cargo.map((_, index) => place([columnAt(index), QUAY], `<path class="slot-ring" d="M${[[0, 0], [CRATE.width, 0], [CRATE.width, CRATE.depth], [0, CRATE.depth]].map(([x, y]) => project([x!, y!]).join(' ')).join('L')}Z"/>`));
  const tools = cargo.map(({ method, name }, index) => place([columnAt(index), QUAY], `<g class="tool tool-${index}"><g class="lift">${crate(method, name)}</g></g>`));
  const waves = [[40, -20], [250, -14], [420, -22], [-26, 60], [-30, -120], [500, -60], [130, -12]].map((at) => place(at as [number, number], '<path class="wave" d="M-16 0q8 -5 16 0t16 0"/>'));

  return `
<defs>
  <linearGradient id="art-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="stop-blue"/><stop offset="1" class="stop-teal"/></linearGradient>
  <linearGradient id="art-mark" x1="0" y1="0" x2="1" y2="1"><stop offset=".2" class="stop-teal"/><stop offset="1" class="stop-blue"/></linearGradient>
  <radialGradient id="art-glow"><stop offset="0" class="stop-teal" stop-opacity=".5"/><stop offset="1" class="stop-teal" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-lamp"><stop offset="0" class="stop-lit" stop-opacity=".75"/><stop offset="1" class="stop-lit" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-water"><stop offset=".45" class="stop-water" stop-opacity=".95"/><stop offset=".8" class="stop-water" stop-opacity=".45"/><stop offset="1" class="stop-water" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-pool-violet"><stop offset="0" class="stop-violet" stop-opacity=".14"/><stop offset="1" class="stop-violet" stop-opacity="0"/></radialGradient>
</defs>
<ellipse cx="640" cy="640" rx="330" ry="190" fill="url(#art-pool-violet)"/>
<ellipse cx="900" cy="420" rx="640" ry="330" fill="url(#art-water)"/>
<g transform="translate(${LEFT} ${TOP}) scale(${SCALE})">
  ${waves.join('')}
  <g transform="translate(${project([0, -246]).join(' ')})">${plate(484, 200, DECK, 22)}</g>
  <text class="plate-text" transform="matrix(1 .5 0 1 46 -23)" x="26" y="12.5">YOUR API</text>
  <g transform="translate(0 -${DECK})">
    ${place([40, -210], tree(0.9))}
    ${place([400, -214], tree(1))}
    ${place([446, -176], tree(0.8))}
    ${place([78, -232], `<g class="api">${hotel()}</g>`)}
    ${place([28, -150], tree(0.75))}
    ${home.join('')}
  </g>
  <g class="quay">${plate(484, 224, DECK, 22)}</g>
  ${onLeft(224, DECK, '<text class="plate-text" x="26" y="12.5">YOUR MCP SERVER</text>')}
  <g transform="translate(0 -${DECK})">
    ${slots.join('')}
    <g class="crane-at" transform="translate(${craneAt(IDLE_COLUMN).join(' ')})">${crane()}<g class="trolley"><path class="cable" d="M0 -112V-68"/><path class="hook" d="M-9 -66h18"/>${place([-9, -11, 110], box(18, 22, 9))}</g></g>
    ${tools.join('')}
    ${place([26, 112], `<g class="machine" transform="scale(.8)">${server()}</g>`)}
    ${place([452, 140], tree(0.8))}
    ${place([340, 190], `<g class="asker">${person()}</g>`)}
  </g>
</g>`;
}
