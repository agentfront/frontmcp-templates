import { box, cast, onLeft, onTop, place, plate, rect } from './iso';

const CHAIN = Array.from({ length: 5 }, (_, index) => `<ellipse class="chain" cx="${index * 11}" cy="${index % 2 ? 1.500 : 0}" rx="7" ry="${index % 2 ? 2.500 : 4.500}"/>`).join('');

/** The recipe book, closed and locked. `data-lamp` is `red` when the server said no. */
export const oldBook = () => `
<ellipse class="pool" cx="0" cy="20" rx="215" ry="95" fill="url(#art-warmth)"/>
<g transform="translate(4 -58) scale(1.06)">
  ${place([-14, -14, -10], plate(176, 148, 10, 18), onLeft(148, 10, '<text class="plate-text" x="22" y="8.500">YOUR MCP SERVER</text>'))}
  ${cast(132, 104, 16)}
  ${place([8, 6], box(132, 104, 5, 'cover'), place([4, 4, 5], box(120, 92, 22, 'pages')), place([0, 0, 27], box(132, 104, 6, 'cover'), onTop(6, rect('cover-line', 10, 10, 112, 84, 5), '<path class="ear large" d="M66 78V34M66 48q-15 -2 -15 -15q15 2 15 15q0 -13 15 -15q0 13 -15 15M66 65q-15 -2 -15 -15q15 2 15 15q0 -13 15 -15q0 13 -15 15"/>')))}
  ${place([30, 112, 26], CHAIN)}
  ${place([62, 114, 20], '<path class="shackle" d="M-9 -12v-9a9 9 0 0 1 18 0v9"/><rect class="lock" x="-15" y="-13" width="30" height="25" rx="5"/><circle class="lock-light" r="4.500"/>')}
</g>`;
