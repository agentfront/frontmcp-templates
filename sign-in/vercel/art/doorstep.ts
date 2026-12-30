import type { Attack } from '@/house/attacks';

import { box, cast, onLeft, onTop, place, plate, rect } from './iso';
import { person, type Figure } from './people';
import { tricks } from './tricks';

const WALL = { width: 250, depth: 26, height: 150 };

const lamp = (x: number, y: number) => `<circle class="lamp-halo" cx="${x}" cy="${y}" r="20"/><circle class="door-lamp" cx="${x}" cy="${y}" r="6"/>`;
const door = (x: number, className: string) =>
  `${rect('door-frame', x - 6, 46, 56, 104, 3)}${rect('doorway', x, 52, 44, 98)}<g class="${className}">${rect('leaf-front', x, 52, 44, 98, 1)}${rect('leaf-pane', x + 9, 64, 26, 30, 2)}<circle class="knob" cx="${x + 37}" cy="106" r="3.200"/></g>`;
const bells = (x: number) => rect('bell-panel', x, 66, 30, 58, 3) + [0, 1, 2, 3, 4].map((row) => `<circle class="bell" cx="${x + 7}" cy="${74 + row * 10.5}" r="2.600"/>${rect('bell-name', x + 13, 72 + row * 10.5, 12, 4, 1)}`).join('');

/** The front door from near by. */
const frontDoor = () => [door(110, 'near-leaf'), lamp(132, 30), bells(174), rect('pane', 28, 50, 48, 50, 2), '<path class="frame" d="M52 50v50M28 72h48"/>', rect('sill', 22, 100, 60, 6, 1)].join('');

const boxes = () =>
  [1, 2, 3, 4, 5]
    .map((apartment, index) => {
      const x = 16 + index * 44;
      const isMine = apartment === 2;
      return `<g class="${apartment === 4 ? 'box-wanted' : ''}">${rect('mailbox-inside', x, 56, 40, 52, 3)}${rect(`mailbox-front${isMine ? ' mine' : ''}`, x, 56, 40, 52, 3)}${rect('mailbox-slot', x + 7, 65, 26, 4, 2)}<text class="box-number large" x="${x + 20}" y="96">${apartment}</text></g>`;
    })
    .join('') + lamp(168, 34);

/** A wall where the caretaker sees a door. */
const blankWall = () => `<path class="ghost-door" d="M108 150V52h48v98"/><text class="ghost-question" x="132" y="112">?</text>${lamp(132, 30)}`;

const FACES: Partial<Record<Attack, () => string>> = { neighbor: boxes, 'hidden-tool': blankWall };

/** Somebody at the door with a trick. `data-lamp` on the drawing says what the server answered. It is 520 by 320. */
export function doorstep(attack: Attack | undefined, who: Figure): string {
  const { width, depth, height } = WALL;
  const visitor = attack === 'no-key' ? 'stranger' : who;
  const bubble = attack ? `<g transform="translate(-196 -152)"><rect class="thought" width="132" height="86" rx="20"/><path class="thought" d="M84 84l22 22l2 -24z"/><g transform="translate(18 11)">${tricks[attack]}</g></g>` : '';
  return `
<ellipse class="pool" cx="260" cy="176" rx="260" ry="140" fill="url(#art-dusk)"/>
<g transform="translate(222 122) scale(.84)">
  ${place([-14, -10, -12], plate(width + 40, 150, 12, 20))}
  ${place([0, 0], cast(width, depth, 20), box(width, depth, height), onLeft(depth, height, (attack && FACES[attack]?.()) ?? frontDoor()), place([-4, -4, height], box(width + 8, depth + 8, 7, 'teal')))}
  ${onTop(0, rect('stone', 108, 44, 48, 26, 5), rect('stone', 108, 78, 48, 26, 5))}
  ${place([92, 92], `<g class="visitor">${person(visitor)}</g>${bubble}`)}
</g>`;
}

/** For the sign-in page: the three who may come in stand at the door. It is 520 by 320. */
export const signInArt = () => `
<ellipse class="pool" cx="260" cy="176" rx="260" ry="140" fill="url(#art-dusk)"/>
<g transform="translate(222 122) scale(.84)" data-door="open">
  ${place([-14, -10, -12], plate(WALL.width + 40, 150, 12, 20))}
  ${place([0, 0], cast(WALL.width, WALL.depth, 20), box(WALL.width, WALL.depth, WALL.height), onLeft(WALL.depth, WALL.height, frontDoor()), place([-4, -4, WALL.height], box(WALL.width + 8, WALL.depth + 8, 7, 'teal')))}
  ${onTop(0, rect('stone', 108, 44, 48, 26, 5), rect('stone', 108, 78, 48, 26, 5))}
  ${([['mia', 34, 78], ['theo', 88, 106], ['olive', 176, 104]] as const).map(([who, x, y]) => place([x, y], person(who))).join('')}
</g>`;
