import { onLeft, onTop, place, plate, rect } from './iso';
import { person } from './people';
import { boxOffice, BOX_CORNER } from './theater';

const at = (x: number, y: number, ...content: string[]) => place([x - BOX_CORNER[0], y - BOX_CORNER[1]], ...content);

/** The box office from close by. `data-lamp` is `red` when it said no. */
export const counter = () => `
<ellipse class="pool" cx="0" cy="30" rx="250" ry="120" fill="url(#art-gold)"/>
<g transform="translate(-24 -44) scale(1.28)">
  ${place([-34, -24, -12], plate(172, 158, 12, 18), onLeft(158, 12, '<text class="plate-text" x="22" y="9.500">YOUR MCP SERVER</text>'))}
  ${at(0, 0, boxOffice())}
  ${place([20, 22, 81], '<circle class="lamp-halo" cy="-9" r="17"/><path class="lamp-foot" d="M-6 0v-7a6 6 0 0 1 12 0v7z"/><circle class="lamp-light" cy="-9" r="5"/>')}
  ${onTop(0, rect('carpet', 18, 84, 62, 40, 4))}
  ${place([44, 104], `<g transform="scale(.6)">${person('guest')}</g>`)}
</g>`;
