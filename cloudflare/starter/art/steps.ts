import { cube } from './blocks';
import { box, onTop, place, plate, rect, shape } from './iso';
import { server } from './objects';

/** The small drawings of the steps, each 320 by 236 around its middle. */
const ground = (...content: string[]) =>
  `<ellipse class="ground" cy="62" rx="140" ry="38"/><g transform="translate(0 -46)">${plate(150, 150, 12, 16)}</g><g transform="translate(0 -58)">${content.join('')}</g>`;

/** A tool block that drops into its place beside the server. */
export const addTool = () =>
  ground(
    place([6, 6], `<g transform="scale(.8)">${server()}</g>`),
    place([18, 116], box(22, 22, 16)),
    place([54, 116], box(22, 22, 16)),
    shape('slot-ring', [90, 114], [116, 114], [116, 140], [90, 140]),
    place([92, 116], `<g class="lifts">${box(22, 22, 18, 'teal')}${onTop(18, '<path class="plus" d="M11 5v12M5 11h12"/>')}</g>`),
  );

/** The code goes up, and the server runs. */
export const ship = () =>
  ground(
    place([70, 8], `<g transform="scale(.46)">${server()}</g>`),
    place([14, 70], shape('screen', [0, 0, 5], [70, 0, 5], [70, 0, 50], [0, 0, 50])),
    place([14, 70, 50], '<g transform="matrix(1 .5 0 1 0 0)"><path class="code-line" d="M8 10h22M8 19h36M16 28h28"/></g>'),
    place([14, 70], box(70, 46, 5), onTop(5, rect('slot', 8, 6, 54, 22, 3), rect('slot', 26, 33, 18, 7, 2))),
    '<path class="up" d="M-26 -4C-14 -50 40 -56 58 -8"/><path class="up-head" d="M58 -8l3 -12M58 -8l-10 -7"/>',
  );

/** An answer drawn as bars. */
export const drawAnswer = () =>
  ground(
    ...[
      { x: 12, height: 30, color: 'teal' },
      { x: 46, height: 54, color: 'blue' },
      { x: 80, height: 78, color: 'violet' },
      { x: 114, height: 42, color: 'teal' },
    ].map(({ x, height, color }) => place([x, 58], `<g class="lifts">${box(24, 34, height, color)}</g>`)),
  );

/** A plugin that goes onto the server. */
export const plugIn = () =>
  ground(place([44, 4], `<g transform="scale(.7)">${server()}</g>`), place([8, 82], `<g class="lifts"><g transform="scale(1.05)">${cube('cache')}</g></g>`));

/** An API, and the tools it turns into. */
export const wrapApi = () =>
  ground(
    place([12, 46], `<g transform="scale(1.1)">${cube('openapi')}</g>`),
    ...[18, 60, 102].map((y) => place([106, y], `<g class="lifts">${box(26, 26, 18, 'teal')}</g>`)),
  );
