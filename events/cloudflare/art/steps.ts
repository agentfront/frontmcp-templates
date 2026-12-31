import { letter } from './bird';
import { box, onTop, place, plate, rect, shape } from './iso';
import { server } from './objects';

/** The small drawings of the steps, each 320 by 236 around its middle. */
const ground = (...content: string[]) =>
  `<ellipse class="ground" cy="62" rx="140" ry="38"/><g transform="translate(0 -46)">${plate(150, 150, 12, 16)}</g><g transform="translate(0 -58)">${content.join('')}</g>`;

const smallServer = (x: number, y: number, size: number) => place([x, y], `<g transform="scale(${size})">${server()}</g>`);

/** The code goes up, and the server runs. */
export const ship = () =>
  ground(
    smallServer(70, 8, 0.46),
    place([14, 70], shape('screen', [0, 0, 5], [70, 0, 5], [70, 0, 50], [0, 0, 50])),
    place([14, 70, 50], '<g transform="matrix(1 .5 0 1 0 0)"><path class="code-line" d="M8 10h22M8 19h36M16 28h28"/></g>'),
    place([14, 70], box(70, 46, 5), onTop(5, rect('slot', 8, 6, 54, 22, 3), rect('slot', 26, 33, 18, 7, 2))),
    '<path class="up" d="M-26 -4C-14 -50 40 -56 58 -8"/><path class="up-head" d="M58 -8l3 -12M58 -8l-10 -7"/>',
  );

/** An event block that drops into its place beside the server. */
export const declareEvent = () =>
  ground(
    smallServer(6, 6, 0.8),
    place([18, 116], box(22, 22, 16)),
    place([54, 116], box(22, 22, 16)),
    shape('slot-ring', [90, 114], [116, 114], [116, 140], [90, 140]),
    place([92, 116], `<g class="lifts">${box(22, 22, 18, 'teal')}${onTop(18, '<path class="plus" d="M11 5v12M5 11h12"/>')}</g>`),
  );

/** A letter that leaves the server. */
export const publishEvent = () => ground(smallServer(54, 2, 0.66), `<g class="lifts"><g transform="translate(-52 58) scale(2.100)">${letter()}</g></g>`, '<path class="up" d="M-8 34C10 6 34 4 48 22"/>');

/** A tile with a sign on it, in front of the server. */
const tile = (color: string, sign: string) => ground(smallServer(54, 2, 0.66), place([14, 84], `<g class="lifts">${box(56, 56, 14, color)}${onTop(14, `<path class="glyph" d="${sign}"/>`)}</g>`));

export const chooseReaders = () => tile('violet', 'M28 27a8 8 0 1 0 0 -.1M14 45c0 -9 6 -13 14 -13s14 4 14 13');
export const buildInbox = () => tile('blue', 'M12 30l6 -16h20l6 16v13H12zM12 30h10l3 5h6l3 -5h10');
export const setPassword = () => tile('amber', 'M15 26h26v18H15zM20 26v-6a8 8 0 0 1 16 0v6');
