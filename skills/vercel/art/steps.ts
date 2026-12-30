import { cube } from './blocks';
import { drawCroissant } from './croissant';
import { box, onLeft, onTop, place, plate, rect, shape } from './iso';
import { server } from './objects';

/** The small drawings of the steps, each 320 by 236 around its middle. */
const ground = (...content: string[]) =>
  `<ellipse class="ground" cy="62" rx="140" ry="38"/><g transform="translate(0 -46)">${plate(150, 150, 12, 16)}</g><g transform="translate(0 -58)">${content.join('')}</g>`;

const smallServer = (x: number, y: number, size: number) => place([x, y], `<g transform="scale(${size})">${server()}</g>`);
const lifted = (x: number, y: number, size: number, content: string) => `<g class="lifts"><g transform="translate(${x} ${y}) scale(${size})">${content}</g></g>`;

const GOLDEN = { kind: 'croissants', crust: 'golden', brown: 0.5, height: 1, layers: 27, butterLost: 0, cracks: 0 } as const;
/** `id` keeps the colors of the drawings apart. */
const croissant = (x: number, y: number, size: number, id: string) => lifted(x, y, size, drawCroissant(GOLDEN, `step-${id}`));

/** A page of a recipe, standing. The line that matters is in the accent color. */
const sheet = (marked: number) =>
  `<g class="paper"><rect class="sheet" x="-22" y="-28" width="44" height="56" rx="4"/>${[0, 1, 2, 3, 4].map((line) => `<path class="sheet-line${line === marked ? ' marked' : ''}" d="M-15 ${-18 + line * 9}h${line === 0 ? 16 : line === marked ? 30 : 24 + (line % 2) * 5}"/>`).join('')}</g>`;

/** The code goes up, and the server runs. */
export const ship = () =>
  ground(
    smallServer(70, 8, 0.46),
    place([14, 70], shape('screen', [0, 0, 5], [70, 0, 5], [70, 0, 50], [0, 0, 50])),
    place([14, 70, 50], '<g transform="matrix(1 .5 0 1 0 0)"><path class="code-line" d="M8 10h22M8 19h36M16 28h28"/></g>'),
    place([14, 70], box(70, 46, 5), onTop(5, rect('slot', 8, 6, 54, 22, 3), rect('slot', 26, 33, 18, 7, 2))),
    '<path class="up" d="M-26 -4C-14 -50 40 -56 58 -8"/><path class="up-head" d="M58 -8l3 -12M58 -8l-10 -7"/>',
  );

/** One line of the recipe changes. */
export const changeLine = () => ground(lifted(-42, 48, 1.9, sheet(3)), croissant(52, 66, 0.34, 'change'));

/** One more recipe beside the others. */
export const ownRecipe = () => ground(lifted(-64, 34, 1.5, sheet(-1)), lifted(-8, 60, 1.5, sheet(-1)), `<g class="lifts">${place([112, 58], box(44, 44, 30, 'teal'), onTop(30, '<path class="plus" d="M22 11v22M11 22h22"/>'))}</g>`);

/** The recipes come out of the server. */
export const serveRecipes = () => ground(smallServer(54, 2, 0.66), lifted(-66, 56, 1.7, sheet(0)));

/** The bread as a page in the chat. */
export const showBread = () => ground(smallServer(58, -4, 0.6), `<g class="lifts">${place([10, 92], box(104, 6, 70), onLeft(6, 70, rect('soft', 6, 6, 92, 58, 5), `<g transform="translate(52 28) scale(.25)">${drawCroissant(GOLDEN, 'step-show')}</g>`))}</g>`);

/** Many chats, side by side. */
export const measure = () => ground(place([10, 20], box(128, 116, 5, 'steel')), ...[[-34, 30], [30, 30], [-66, 62], [0, 62], [-34, 94]].map(([x, y], index) => croissant(x!, y! - 6, 0.19, `tray-${index}`)));

/** A plugin and an adapter beside the server. */
export const addParts = () => ground(smallServer(44, 4, 0.62), place([6, 74], `<g class="lifts">${cube('cache')}</g>`), place([80, 96], `<g class="lifts">${cube('openapi')}</g>`));
