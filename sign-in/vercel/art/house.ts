import { box, cast, onLeft, onRight, onTop, place, plate, project, rect, type Point } from './iso';
import { frontMark, tree } from './objects';
import { ROOM, room, type RoomName } from './rooms';

/** The drawing's size, and where the back corner of the house is in it. */
export const SCENE = { width: 1360, height: 800 };
const [LEFT, TOP, SCALE] = [838, 330, 1.1];

const GROUND = { left: -28, back: -22, width: 400, depth: 262, height: 16 };
const HOUSE = { width: ROOM.width * 2, depth: 132, height: ROOM.height * 3 };
const BACK = HOUSE.depth - ROOM.depth;

/** The rooms from the ground up. */
const PLAN: [left: RoomName, right: RoomName][] = [
  ['1', 'hall'],
  ['3', '2'],
  ['4', '5'],
];

const DOOR = { from: 10, width: 28, height: 56 };
const MAILBOXES = { x: 6, y: 196, width: 26, depth: 15, height: 34, legs: 15 };

const roomAt = (name: RoomName): Point => {
  const floor = PLAN.findIndex((rooms) => rooms.includes(name));
  return [PLAN[floor]![0] === name ? 0 : ROOM.width, BACK, floor * ROOM.height];
};
const boxAt = (apartment: number) => MAILBOXES.x + (apartment - 1) * MAILBOXES.width;

/** Places inside the drawing, where people stand and letters fly. */
export const SPOTS = {
  /** In front of the door, on the step. */
  door: project([HOUSE.width + 26, HOUSE.depth - DOOR.from - DOOR.width / 2]),
  bell: project([HOUSE.width + 4, HOUSE.depth - 54, 50]),
  /** Where a person waits who is not at home. */
  waiting: { olive: project([318, 160]), mia: project([344, 98]), theo: project([344, 34]) },
  away: project([470, 96]),
  mailbox: (apartment: number) => project([boxAt(apartment) + MAILBOXES.width / 2, MAILBOXES.y + MAILBOXES.depth, MAILBOXES.legs + 20]),
  room(apartment: number) {
    const [x, y, z = 0] = roomAt(String(apartment) as RoomName);
    return project([x + 78, y + 34, z + 40]);
  },
};

const toScreen = ([left, top]: readonly [number, number]): [number, number] => [LEFT + left * SCALE, TOP + top * SCALE];
/** A place of the drawing, as shares of its size, for a label on top of it. */
export const share = (spot: readonly [number, number]) => {
  const [left, top] = toScreen(spot);
  return { x: Number((left / SCENE.width).toFixed(4)), y: Number((top / SCENE.height).toFixed(4)) };
};

/** Where the walls were cut, as on the plan of an architect. */
function cutWalls(): string {
  const { width, height } = HOUSE;
  const floors = [1, 2].map((floor) => rect('cut', 0, height - floor * ROOM.height - 3, width, 6));
  const walls = [0, ROOM.width - 3, width - 5].map((x) => rect('cut', x, 0, x === ROOM.width - 3 ? 6 : 5, height));
  return onLeft(HOUSE.depth, height, ...floors, ...walls, rect('cut', 0, height - 4, width, 4));
}

/** A window of the wall beside the door. It belongs to a room, and shows its light. */
const window = (name: RoomName, x: number, top: number, width = 26, height = 32) =>
  `<g class="window" data-window="${name}">${rect('window-halo', x - 9, top - 9, width + 18, height + 18, 12)}${rect('pane', x, top, width, height, 2)}<path class="frame" d="M${x + width / 2} ${top}v${height}M${x} ${top + height * 0.42}h${width}"/>${rect('sill', x - 3, top + height, width + 6, 4, 1)}</g>`;

function sideWall(): string {
  const { width, depth, height } = HOUSE;
  const { height: floor } = ROOM;
  const doorTop = height - DOOR.height;
  const bells = [0, 1, 2, 3, 4].map((row) => `<circle class="bell" data-bell="${row + 1}" cx="67" cy="${height - 54 + row * 7.500}" r="1.900"/>${rect('bell-name', 71, height - 56 + row * 7.5, 9, 3.4, 1)}`).join('');
  return onRight(
    width,
    depth,
    height,
    rect('right', 0, 0, depth, height),
    `<path class="story-line" d="M0 ${floor}H${depth}M0 ${floor * 2}H${depth}"/>`,
    [12, 52, 92].map((x) => window('5', x, 26)).join(''),
    [12, 52, 92].map((x) => window('2', x, floor + 26)).join(''),
    window('hall', 98, floor * 2 + 26),
    rect('door-frame', DOOR.from - 4, doorTop - 4, DOOR.width + 8, DOOR.height + 4, 3),
    rect('doorway', DOOR.from, doorTop, DOOR.width, DOOR.height),
    `<g class="door-leaf">${rect('leaf-front', DOOR.from, doorTop, DOOR.width, DOOR.height, 1)}${rect('leaf-pane', DOOR.from + 6, doorTop + 7, DOOR.width - 12, 17, 2)}<circle class="knob" cx="${DOOR.from + DOOR.width - 5}" cy="${doorTop + 32}" r="2.200"/></g>`,
    rect('bell-panel', 62, height - 62, 22, 42, 3),
    bells,
    `<circle class="door-light" cx="${DOOR.from + DOOR.width / 2}" cy="${doorTop - 11}" r="4"/>`,
  );
}

/** The roof carries the FrontMCP mark: this house is the server. */
function roof(): string {
  const { width, depth, height } = HOUSE;
  const smoke = [0, 1, 2].map((puff) => `<circle class="smoke smoke-${puff}" cx="${puff * 3}" cy="${-34 - puff * 12}" r="${4 + puff * 2}"/>`).join('');
  return place(
    [0, 0, height],
    place([-3, -3], box(width + 6, depth + 6, 6, 'teal seam')),
    place([-3, -3, 6], box(width + 6, depth + 6, 9)),
    place([178, 66, 15], frontMark(1.12)),
    place([22, 18, 15], box(40, 40, 26), onRight(40, 40, 26, rect('door', 14, 6, 14, 20, 1))),
    place([22, 18, 41], place([-2, -2], box(44, 44, 4, 'teal'))),
    place([70, 14, 15], box(14, 14, 24), `<g transform="translate(0 7)">${smoke}</g>`),
    place([26, 104, 15], '<path class="cat" d="M-9 0C-12 -9 -6 -13 -1 -12L0 -19L3 -16H7L10 -19L11 -11C11 -6 8 -5 7 0Z"/><path class="cat-tail" d="M-9 -1C-18 1 -19 -8 -14 -10"/>'),
  );
}

/** One box for each apartment. Its door hangs open while somebody takes the letters out. */
function mailboxes(): string {
  const { width, depth, height, legs } = MAILBOXES;
  const total = width * 5;
  const doors = [1, 2, 3, 4, 5].map((apartment) => {
    const x = (apartment - 1) * width;
    return `<g class="mailbox" data-mailbox="${apartment}">${rect('mailbox-inside', x + 3, 4, width - 6, height - 8, 2)}<path class="mailbox-letters" d="M${x + 6} ${height - 5}v-12h14v12zM${x + 6} ${height - 17}l7 6l7 -6"/><g class="mailbox-door">${rect('mailbox-front', x + 3, 4, width - 6, height - 8, 2)}${rect('mailbox-slot', x + 7, 9, width - 14, 2.4, 1)}<text class="mailbox-number" x="${x + width / 2}" y="25">${apartment}</text></g></g>`;
  });
  const signs = [1, 2, 3, 4, 5].map((apartment) => place([(apartment - 0.5) * width, depth, legs + height + 15], `<g class="full-sign" data-full="${apartment}"><path d="M-5 5L0 13L5 5Z"/><circle r="9.500"/><text y="4"></text></g>`));
  return place(
    [MAILBOXES.x, MAILBOXES.y],
    cast(total, depth, 14),
    [4, total - 9].map((x) => place([x, 5], box(5, 5, legs, 'wood'))).join(''),
    place([0, 0, legs], box(total, depth, height), onLeft(depth, height, ...doors)),
    place([-3, -3, legs + height], box(total + 6, depth + 6, 4, 'teal')),
    ...signs,
  );
}

const lampPost = () => '<path class="pole" d="M0 0V-46"/><circle class="post-halo" cy="-50" r="24"/><circle class="lit-ball" cy="-50" r="6"/>';

const bicycle = () =>
  '<g class="bicycle" transform="matrix(1 .5 0 1 0 0)"><circle cx="0" cy="-9" r="9"/><circle cx="30" cy="-9" r="9"/><path d="M0 -9L9 -23H24L30 -9M9 -23L16 -9L24 -23M16 -9H0M24 -23L22 -29H27M6 -26H12"/></g>';

const hedge = (length: number) => place([0, 0], box(length, 9, 12, 'hedge'));

const stones = () =>
  [0, 1, 2, 3].map((step) => onTop(0, rect('stone', HOUSE.width + 34 + step * 21, HOUSE.depth - DOOR.from - DOOR.width - 1, 16, 30, 4))).join('');

const step = () => place([HOUSE.width, HOUSE.depth - DOOR.from - DOOR.width - 5], box(24, DOOR.width + 10, 4));

/** A small roof over the door. */
const canopy = () => place([HOUSE.width, HOUSE.depth - DOOR.from - DOOR.width - 5, DOOR.height + 17], box(15, DOOR.width + 10, 4, 'teal'));

/** The colors that run into each other. The layout draws them once, for every drawing on the page. */
export const artDefs = `<defs>
  <linearGradient id="art-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="stop-blue"/><stop offset="1" class="stop-teal"/></linearGradient>
  <linearGradient id="art-mark" x1="0" y1="0" x2="1" y2="1"><stop offset=".2" class="stop-teal"/><stop offset="1" class="stop-blue"/></linearGradient>
  <linearGradient id="art-warm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="stop-light" stop-opacity=".55"/><stop offset="1" class="stop-light" stop-opacity=".08"/></linearGradient>
  <radialGradient id="art-glow"><stop offset="0" class="stop-teal" stop-opacity=".5"/><stop offset="1" class="stop-teal" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-light"><stop offset="0" class="stop-light" stop-opacity=".9"/><stop offset="1" class="stop-light" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-dusk"><stop offset=".1" class="stop-dusk" stop-opacity=".95"/><stop offset=".62" class="stop-dusk" stop-opacity=".5"/><stop offset="1" class="stop-dusk" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-sunset"><stop offset="0" class="stop-sunset" stop-opacity=".6"/><stop offset="1" class="stop-sunset" stop-opacity="0"/></radialGradient>
</defs>`;

const STARS: [number, number, number][] = [[612, 96, 2], [566, 330, 1.6], [700, 44, 1.6], [1160, 70, 2.2], [1262, 52, 1.6], [1318, 128, 2], [1236, 470, 1.6], [520, 430, 1.8], [1330, 392, 1.6]];

/** The house itself, with its back corner at 0. */
const building = () => `
  ${cast(HOUSE.width, HOUSE.depth, 24)}
  ${PLAN.map((rooms) => rooms.map((name) => place(roomAt(name), room(name))).join('')).join('')}
  ${cutWalls()}
  ${sideWall()}
  ${canopy()}
  ${roof()}`;

/** Everything that stands still. People walk in `.people`, and letters fly in `.sky`. */
export function house(): string {
  const { left, back, width, depth, height } = GROUND;
  return `
<ellipse class="pool" cx="930" cy="400" rx="560" ry="390" fill="url(#art-dusk)"/>
<ellipse class="pool" cx="1090" cy="600" rx="380" ry="230" fill="url(#art-sunset)"/>
${STARS.map(([x, y, size]) => `<circle class="star" cx="${x}" cy="${y}" r="${size}"/>`).join('')}
<g transform="translate(${LEFT} ${TOP}) scale(${SCALE})">
  ${place([left, back, -height], plate(width, depth, height, 24), onLeft(depth, height, '<text class="plate-text" x="26" y="12.500">YOUR MCP SERVER</text>'))}
  ${place([-12, 60], tree(0.9))}
  ${place([350, 2], tree(1.1))}
  ${place([318, -8], tree(0.8))}
  ${stones()}
  ${step()}
  ${building()}
  ${place([278, 26], hedge(40))}
  ${place([282, 60], lampPost())}
  ${place([214, 158], bicycle())}
  ${place([-14, 160], tree(0.75))}
  ${mailboxes()}
  ${place([196, 214], tree(0.8))}
  <g class="people"></g>
  <g class="sky"></g>
</g>`;
}
