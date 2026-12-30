import { cube } from './blocks';
import { box, onLeft, onTop, place, plate, rect, shape } from './iso';
import { server } from './objects';
import { observatory } from './observatory';

/** The small drawings of the steps, each 320 by 236 around its middle. */
const ground = (...content: string[]) =>
  `<ellipse class="ground" cy="62" rx="140" ry="38"/><g transform="translate(0 -46)">${plate(150, 150, 12, 16)}</g><g transform="translate(0 -58)">${content.join('')}</g>`;

const smallServer = (x: number, y: number, size: number) => place([x, y], `<g transform="scale(${size})">${server()}</g>`);
const smallObservatory = (x: number, y: number, size: number) => place([x, y], `<g transform="scale(${size})">${observatory()}</g>`);
const lifted = (x: number, y: number, size: number, content: string) => `<g class="lifts"><g transform="translate(${x} ${y}) scale(${size})">${content}</g></g>`;

const bubble = (inside: string) => `<path class="bubble" d="M-17 -12h34a5 5 0 0 1 5 5v12a5 5 0 0 1 -5 5h-24l-8 7v-7h-2a5 5 0 0 1 -5 -5v-12a5 5 0 0 1 5 -5z"/>${inside}`;
const photo = '<g class="photo"><rect class="photo-paper" x="-19" y="-22" width="38" height="45" rx="2"/><rect class="photo-sky" x="-15.500" y="-18.500" width="31" height="31"/><path class="photo-arm" d="M-2 -8c9 -2 11 9 3 11c-10 2 -15 -9 -8 -14M2 -1c-9 2 -11 -9 -3 -11c10 -2 15 9 8 14"/><circle class="photo-core" cy="-3" r="2.600"/></g>';

/** The code goes up, and the server runs. */
export const ship = () =>
  ground(
    smallServer(70, 8, 0.46),
    place([14, 70], shape('screen', [0, 0, 5], [70, 0, 5], [70, 0, 50], [0, 0, 50])),
    place([14, 70, 50], '<g transform="matrix(1 .5 0 1 0 0)"><path class="code-line" d="M8 10h22M8 19h36M16 28h28"/></g>'),
    place([14, 70], box(70, 46, 5), onTop(5, rect('slot', 8, 6, 54, 22, 3), rect('slot', 26, 33, 18, 7, 2))),
    '<path class="up" d="M-26 -4C-14 -50 40 -56 58 -8"/><path class="up-head" d="M58 -8l3 -12M58 -8l-10 -7"/>',
  );

/** The tool starts the work, and answers at once. */
export const answerAtOnce = () => ground(smallObservatory(34, -2, 0.58), lifted(-66, 62, 2.4, bubble('<path class="bubble-line" d="M-10 -1l6 6l12 -12"/>')));

/** One step after the other. */
export const workInSteps = () => ground(...[0, 1, 2, 3].map((step) => place([12 + step * 33, 86 - step * 22], step === 3 ? `<g class="lifts">${box(28, 28, 12 + step * 14, 'amber')}</g>` : box(28, 28, 12 + step * 14, 'teal'))));

/** The picture so far. */
export const showPicture = () => ground(smallObservatory(38, -6, 0.52), lifted(-52, 50, 2, photo));

/** The work asks a person. */
export const askPerson = () => ground(smallObservatory(34, -2, 0.58), lifted(-66, 62, 2.4, bubble('<path class="bubble-line" d="M-4 -5a4.500 4.500 0 1 1 5.500 4.400c-1.500 .5 -1.500 1.500 -1.500 2.600M0 6.200v.1"/>')));

/** Another long task beside this one. */
export const ownTask = () => ground(smallObservatory(20, -10, 0.46), `<g class="lifts">${place([74, 74], box(60, 60, 34, 'violet'), onTop(34, '<path class="plus" d="M30 16v28M16 30h28"/>'), onLeft(60, 34, rect('label', 12, 12, 36, 8, 4)))}</g>`);

/** A plugin and an adapter beside the server. */
export const addParts = () => ground(smallServer(44, 4, 0.62), place([6, 74], `<g class="lifts">${cube('cache')}</g>`), place([80, 96], `<g class="lifts">${cube('openapi')}</g>`));
