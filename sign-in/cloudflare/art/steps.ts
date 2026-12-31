import { box, onLeft, onTop, place, plate, rect, shape } from './iso';
import { key } from './key';
import { server } from './objects';
import { person } from './people';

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

/** A key that floats in front of the server. */
export const useKey = () => ground(smallServer(54, 2, 0.66), `<g class="lifts of-mia" transform="translate(-86 4)">${key()}</g>`);

/** A wall with two doors, and one of them only a few can see. */
export const hideTool = () =>
  ground(
    smallServer(60, 0, 0.6),
    place([14, 84], box(96, 14, 52), onLeft(14, 52, rect('door teal', 14, 14, 24, 38, 2), '<circle class="knob" cx="33" cy="34" r="2"/>', '<rect class="slot-ring" x="56" y="14" width="24" height="38" rx="2"/>')),
  );

/** A tool block that drops into its place beside the server. */
export const addTool = () =>
  ground(
    smallServer(6, 6, 0.8),
    place([18, 116], box(22, 22, 16)),
    place([54, 116], box(22, 22, 16)),
    shape('slot-ring', [90, 114], [116, 114], [116, 140], [90, 140]),
    place([92, 116], `<g class="lifts">${box(22, 22, 18, 'teal')}${onTop(18, '<path class="plus" d="M11 5v12M5 11h12"/>')}</g>`),
  );

/** Your own people. */
export const listPeople = () =>
  ground(
    smallServer(54, 2, 0.6),
    ...([['theo', 30, 78], ['mia', 48, 110], ['olive', 100, 118]] as const).map(([who, x, y]) => place([x, y], `<g class="lifts" transform="scale(.7)">${person(who)}</g>`)),
  );

/** Another building says who somebody is. */
export const askProvider = () =>
  ground(
    smallServer(6, 6, 0.56),
    place([88, 78], `<g class="lifts">${box(44, 44, 40, 'blue')}${onTop(40, '<path class="glyph" d="M22 21a6.500 6.500 0 1 0 0 -.1M11 35c0 -7 5 -10 11 -10s11 3 11 10"/>')}</g>`),
    '<path class="up" d="M-34 6C-20 34 -4 40 12 34"/>',
  );
