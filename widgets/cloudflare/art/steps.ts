import { cube } from './blocks';
import { box, onLeft, onTop, place, plate, rect, shape } from './iso';
import { server } from './objects';
import { page, ticket } from './papers';
import { poster } from './posters';

/** The small drawings of the steps, each 320 by 236 around its middle. */
const ground = (...content: string[]) =>
  `<ellipse class="ground" cy="62" rx="140" ry="38"/><g transform="translate(0 -46)">${plate(150, 150, 12, 16)}</g><g transform="translate(0 -58)">${content.join('')}</g>`;

const smallServer = (x: number, y: number, size: number) => place([x, y], `<g transform="scale(${size})">${server()}</g>`);
const lifted = (x: number, y: number, size: number, content: string) => `<g class="lifts"><g transform="translate(${x} ${y}) scale(${size})">${content}</g></g>`;

/** The code goes up, and the server runs. */
export const ship = () =>
  ground(
    smallServer(70, 8, 0.46),
    place([14, 70], shape('screen', [0, 0, 5], [70, 0, 5], [70, 0, 50], [0, 0, 50])),
    place([14, 70, 50], '<g transform="matrix(1 .5 0 1 0 0)"><path class="code-line" d="M8 10h22M8 19h36M16 28h28"/></g>'),
    place([14, 70], box(70, 46, 5), onTop(5, rect('slot', 8, 6, 54, 22, 3), rect('slot', 26, 33, 18, 7, 2))),
    '<path class="up" d="M-26 -4C-14 -50 40 -56 58 -8"/><path class="up-head" d="M58 -8l3 -12M58 -8l-10 -7"/>',
  );

/** An answer in words. */
export const answerInWords = () => ground(smallServer(54, 2, 0.66), lifted(-62, 58, 2.6, '<path class="bubble" d="M-17 -12h34a5 5 0 0 1 5 5v12a5 5 0 0 1 -5 5h-24l-8 7v-7h-2a5 5 0 0 1 -5 -5v-12a5 5 0 0 1 5 -5z"/><path class="bubble-line" d="M-13 -5h26M-13 1h20M-13 7h12" transform="translate(0 -2)"/>'));

/** An answer that is a page. */
export const answerWithPage = () => ground(smallServer(54, 2, 0.66), lifted(-62, 58, 2.1, page()));

/** The page gets another color. */
export const changePage = () => ground(lifted(-34, 44, 2.7, page()), place([112, 44], box(22, 22, 20, 'velvet')), place([112, 78], box(22, 22, 20, 'gold')), place([112, 112], box(22, 22, 20, 'teal')));

/** The page asks for a ticket. */
export const askServer = () => ground(smallServer(54, 2, 0.66), lifted(-62, 58, 2.5, ticket()));

/** A widget of your own: the poster of a show. */
export const ownWidget = () =>
  ground(smallServer(60, 0, 0.6), `<g class="lifts">${place([14, 92], box(92, 6, 70), onLeft(6, 70, '<svg x="5" y="5" width="82" height="60" viewBox="0 0 112 78" preserveAspectRatio="xMidYMid slice">', poster('dream'), '</svg>'))}</g>`);

/** A plugin and an adapter beside the server. */
export const addParts = () => ground(smallServer(44, 4, 0.62), place([6, 74], `<g class="lifts">${cube('cache')}</g>`), place([80, 96], `<g class="lifts">${cube('openapi')}</g>`));
