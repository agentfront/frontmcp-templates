import { box, onLeft, onTop, place, rect, shape } from './iso';

/** One room, cut open at the front. The front is `depth` away from its back wall. */
export const ROOM = { width: 128, depth: 46, height: 82 };
/** What can be seen of the back wall: the ceiling hides the rest. */
const WALL = ROOM.height - ROOM.depth;

const wall = (...content: string[]) => onLeft(0, WALL, ...content);
const at = (x: number, y: number, z: number, ...content: string[]) => place([x, y, z], ...content);
const rug = (color: string, x: number, y: number, width: number, depth: number) => onTop(0, rect(`rug ${color}`, x, y, width, depth, 4), rect('rug-line', x + 4, y + 4, width - 8, depth - 8, 3));

const plant = (size = 1) =>
  `<g transform="scale(${size})">${at(-6, -6, 0, box(12, 12, 11, 'clay'))}<path class="leaf" d="M0 -10C-12 -14 -15 -25 -12 -31C-4 -28 0 -20 0 -10C0 -23 6 -31 14 -32C15 -23 9 -13 0 -10Z"/><path class="leaf" d="M0 -10C-5 -22 -3 -34 1 -40C6 -32 5 -20 0 -10Z"/></g>`;
const lamp = () => '<ellipse class="dark-foot" cy="0" rx="6" ry="3"/><path class="lamp-pole" d="M0 0V-42"/><path class="lamp-shade" d="M-10 -40L-6 -54H6L10 -40A10 4 0 0 1 -10 -40Z"/>';
const books = (x: number, top: number, colors: string[]) => colors.map((color, index) => rect(color, x + index * 5, top + (index % 3), 4, 11 - (index % 3), 0.5)).join('');

/** What the caretaker needs: a workbench, and every key of the house on the wall. */
const workshop = () =>
  [
    wall(rect('board', 26, 5, 54, 23, 2), [33, 43, 53, 63, 73].map((x) => `<g class="hook-key" transform="translate(${x} 10)"><circle r="2.600"/><path d="M0 2.600v9M0 8h3"/></g>`).join('')),
    rug('rug-soft', 26, 18, 62, 22),
    at(6, 10, 0, box(15, 30, 20, 'wood'), onTop(20, rect('tool', 3, 5, 4, 18, 1), rect('tool red', 9, 9, 4, 12, 1))),
    at(92, 26, 0, box(20, 13, 12, 'red'), place([7, 4, 12], box(6, 5, 4, 'dark'))),
  ].join('');

const livingRoom = () =>
  [
    wall(rect('picture', 34, 6, 20, 15, 1), '<path class="picture-hill" d="M35 20l6 -8l5 5l3 -3l4 6z"/>', rect('picture', 60, 9, 12, 12, 1)),
    rug('rug-violet', 26, 16, 66, 24),
    at(8, 4, 0, box(8, 34, 27, 'violet'), place([8, 0], box(17, 6, 16, 'violet')), place([8, 6], box(17, 22, 9, 'violet')), place([8, 28], box(17, 6, 16, 'violet'))),
    at(88, 16, 0, lamp()),
    at(114, 38, 0, plant(0.7)),
  ].join('');

/** Records, and two loud speakers. */
const musicRoom = () =>
  [
    wall(rect('shelf', 26, 18, 52, 2), books(29, 6, ['blue', 'amber', 'teal', 'red', 'violet', 'blue', 'teal', 'amber', 'red'])),
    at(104, 26, 0, box(16, 15, 34, 'dark'), onLeft(15, 34, '<circle class="cone" cx="8" cy="10" r="4.500"/><circle class="cone" cx="8" cy="23" r="6"/>')),
    rug('rug-blue', 34, 20, 58, 20),
    at(6, 6, 0, box(16, 15, 34, 'dark'), onLeft(15, 34, '<circle class="cone" cx="8" cy="10" r="4.500"/><circle class="cone" cx="8" cy="23" r="6"/>')),
    at(34, 2, 0, box(44, 14, 14, 'wood'), onTop(14, '<circle class="disc" cx="13" cy="7" r="5.500"/>', rect('blue', 26, 3, 12, 8, 1))),
  ].join('');

/** Nobody is at home: the sofa sleeps under a sheet. */
const awayRoom = () =>
  [
    wall(rect('picture', 16, 7, 22, 14, 1), rect('picture', 50, 7, 14, 14, 1)),
    at(18, 8, 0, box(58, 22, 11, 'sheet'), place([0, 0, 11], box(58, 7, 11, 'sheet')), '<path class="sheet-fold" d="M-10 8v10M6 16v10M22 24v10"/>'),
    at(100, 28, 0, box(14, 11, 19, 'wood'), onLeft(11, 19, rect('tape', 0, 4, 14, 2), rect('tape', 0, 13, 14, 2))),
  ].join('');

/** Somebody orders many seeds. */
const greenRoom = () =>
  [at(16, 10, 0, plant(0.9)), at(40, 8, 0, plant(0.75)), at(64, 10, 0, plant(1)), at(30, 32, 0, plant(0.65)), at(56, 34, 0, plant(0.55)), at(92, 20, 0, plant(0.8)), at(114, 38, 0, plant(0.7))].join('');

/** The stairs, and a door that is drawn only for the caretaker. */
const hall = () =>
  [
    [0, 1, 2, 3].map((step) => at(3 + step * 8, 4, 0, box(8, 18, 28 - step * 7))).join(''),
    '<g class="extra-door">',
    wall(rect('extra-halo', 42, -2, 36, 38, 3), rect('extra-frame', 46, 0, 28, 36, 2), rect('extra-leaf', 49, 3, 22, 33, 1), '<circle class="keyhole" cx="66" cy="20" r="2.200"/>'),
    onTop(0, rect('extra-light', 46, 0, 28, 26)),
    '</g>',
    rug('rug-soft', 82, 18, 42, 22),
  ].join('');

const CONTENT: Record<string, () => string> = { 1: workshop, 2: livingRoom, 3: awayRoom, 4: musicRoom, 5: greenRoom, hall };

export type RoomName = 'hall' | '1' | '2' | '3' | '4' | '5';

/** A room with its walls and what is in it. Without light, the evening lies over it. */
export function room(name: RoomName): string {
  const { width, depth, height } = ROOM;
  return `<g class="room" data-room="${name}">
    ${onLeft(0, height, rect('room-wall', 0, 0, width, height))}
    ${shape('room-side', [0, 0, 0], [0, depth, 0], [0, depth, height], [0, 0, height])}
    ${onTop(0, rect('room-floor', 0, 0, width, depth), '<path class="floor-line" d="M0 11.500h128M0 23h128M0 34.500h128"/>')}
    ${CONTENT[name]!()}
    <g class="tenant" transform="translate(${[70 - 34, (70 + 34) / 2].join(' ')})"></g>
    ${onLeft(depth, height, rect('evening', 0, 0, width, height), rect('warm-light', 0, 0, width, height))}
  </g>`;
}
