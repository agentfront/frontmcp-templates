import { cube } from './blocks';
import { box, onTop, place, plate, rect, shape } from './iso';
import { crate, hotel } from './hotel';
import { server, tree } from './objects';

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

/** The hotel of the page, as your own API. */
export const yourApi = () => ground(place([10, 24], `<g class="lifts" transform="scale(.5)">${hotel()}</g>`), place([116, 116], tree(0.6)), place([20, 120], tree(0.5)));

/** Three crates, one of them on its way up. */
export const choose = () =>
  ground(
    place([14, 18], crate('GET', '')),
    place([82, 18], crate('DELETE', '')),
    place([46, 92], `<g class="lifts"><g transform="translate(0 -26)">${crate('GET', '')}</g></g>`),
    shape('slot-ring', [46, 92], [108, 92], [108, 132], [46, 132]),
  );

/** The key goes with every call. */
export const addKey = () =>
  ground(
    place([34, 48], `<g transform="scale(1.35)">${cube('key')}</g>`),
    place([112, 20], box(22, 22, 16)),
    place([20, 122], box(22, 22, 16, 'blue')),
  );
