import { bird, letter } from './bird';
import { Course } from './course';
import { box, cast, onLeft, onTop, place, plate, project, rect, type Point } from './iso';
import { server, tree } from './objects';

/** The drawing's size, and where the back corner of the server's shore is in it. */
export const SCENE = { width: 1360, height: 800 };
const [LEFT, TOP, SCALE] = [872, 200, 0.93];
const HEIGHT = 16;
const SHORE = { width: 250, depth: 210 };
const CHAT: Point = [70, 372];
const CHAT_PLATE = { width: 256, depth: 152 };
const PIER = { x: 244, y: 97, width: 142, depth: 26 };
/** What is behind the pier is drawn before it. */
export const PIER_DEPTH = PIER.x + PIER.y + (PIER.width + PIER.depth) / 2;

const LIGHTHOUSE = { x: 41.5, y: 41.5, floor: 61, height: 112 };

/** Ways over the water, from where nobody sees a ship to where it stays. */
export const COURSES = {
  /** Ends at the front of the pier. The ship waits outside on the way. */
  front: new Course([[392, -330], [342, -230], [306, -130], [342, -40], [404, 40], [426, 108], [384, 150], [318, 152], [300, 152]]),
  /** Ends behind the pier. */
  back: new Course([[392, -330], [342, -230], [306, -130], [340, -46], [394, 4], [406, 46], [372, 70], [318, 70], [304, 70]]),
  pirates: new Course([[775, 745], [610, 585], [525, 492], [452, 420], [396, 398], [362, 397]]),
};
/** Where a ship waits for the visitor. */
export const WAITS_AT = 214;

/** A spot of the ground as a spot of the drawing inside the scaled group. */
const lampSpot = project([LIGHTHOUSE.x, LIGHTHOUSE.y, LIGHTHOUSE.floor + LIGHTHOUSE.height + 9]);
const onChat = (x: number, y: number, z = 0): Point => [CHAT[0] + x, CHAT[1] + y, z];

/** Places inside the drawing, where things fly from and to. */
export const SPOTS = {
  lamp: lampSpot,
  /** Where the gull lives: a corner of the server. */
  nest: project([118, 26, 62]),
  /** Where a letter gets its seal: over the server. */
  desk: project([96, 96, 112]),
  phone: project(onChat(196, 112, 46)),
  /** Over the phone, for what the app says about a seal. */
  verdict: project(onChat(170, 138, 84)),
  /** On the mast of the pirates, where their parrot sits. */
  pirates: project([364, 397, 74]),
  /** The middle of the server's roof. */
  roof: project([86, 86, 61]),
  /** Where a refused letter falls into the water. */
  splash: project([318, 326, 0]),
};

const toScreen = ([left, top]: readonly [number, number]): [number, number] => [LEFT + left * SCALE, TOP + (top - HEIGHT) * SCALE];
/** A place of the drawing, as shares of its size, for a label on top of it. */
const share = ([left, top]: readonly [number, number]) => ({ x: Number((left / SCENE.width).toFixed(4)), y: Number((top / SCENE.height).toFixed(4)) });

const waiting = COURSES.front.at(WAITS_AT);
/** Above the ship that waits, for the question to the visitor. */
export const OUTSIDE = share(toScreen(project([waiting.x, waiting.y, 84])));
/** On the free water beside the shore of the chat, for its words. */
export const TALK = share([950, 474]);

function lighthouse(): string {
  const { height } = LIGHTHOUSE;
  const [wide, slim] = [21, 13.5];
  const at = (part: number) => ({ radius: wide + (slim - wide) * part, z: -height * part });
  const ring = (from: number, to: number, className: string) => {
    const [low, high] = [at(from), at(to)];
    const side = `M${-high.radius} ${high.z}L${-low.radius} ${low.z}A${low.radius} ${low.radius / 2} 0 0 0 ${low.radius} ${low.z}L${high.radius} ${high.z}A${high.radius} ${high.radius / 2} 0 0 1 ${-high.radius} ${high.z}Z`;
    return `<path class="${className}" d="${side}"/>`;
  };
  const [low, high] = [at(0), at(1)];
  const shade = `<path class="shade-left" d="M${-high.radius} ${high.z}L${-low.radius} 0A${low.radius} ${low.radius / 2} 0 0 0 -3 ${low.radius / 2}L-2 ${high.z + high.radius / 2}A${high.radius} ${high.radius / 2} 0 0 1 ${-high.radius} ${high.z}Z"/>`;
  const top = high.z;
  return [
    `<ellipse class="cast" cx="-9" cy="6" rx="26" ry="12"/>`,
    ring(0, 0.2, 'tower'),
    ring(0.2, 0.4, 'teal'),
    ring(0.4, 0.6, 'tower'),
    ring(0.6, 0.8, 'teal'),
    ring(0.8, 1, 'tower'),
    shade,
    `<path class="glass" d="M3 -32v-13a4.5 4.5 0 0 1 9 -1.5v13z"/><path class="glass" d="M2 -78v-10a3.6 3.6 0 0 1 7.200 -1.200v10z"/>`,
    `<path class="teal" d="M-20 ${top}v4a20 10 0 0 0 40 0v-4z"/><path class="shade-left" d="M-20 ${top}v4a20 10 0 0 0 18 10v-4z"/><ellipse class="top" cy="${top}" rx="20" ry="10"/>`,
    `<ellipse class="lamp-halo" cy="${top - 10}" rx="44" ry="40"/>`,
    `<path class="lamp-room" d="M-10 ${top - 18}v18a10 5 0 0 0 20 0v-18z"/><path class="frame" d="M-4 ${top - 17}v21M4 ${top - 17}v21"/>`,
    `<path class="teal" d="M-14 ${top - 18}a14 7 0 0 0 28 0L0 ${top - 38}z"/><path class="shade-left" d="M-14 ${top - 18}a14 7 0 0 0 12 6.900L0 ${top - 38}z"/><circle class="teal" cy="${top - 39}" r="2.6"/>`,
    railing(top),
  ].join('');
}

const railing = (top: number) =>
  `<path class="railing" d="M-18 ${top - 8}a18 9 0 0 0 36 0${[-18, -12, -5, 5, 12, 18].map((x) => `M${x} ${top - 8 + Math.sqrt(Math.max(0, 1 - (x / 18) ** 2)) * 9}v9`).join('')}"/>`;

function pier(): string {
  const { width, depth } = PIER;
  const posts = (y: number) => [18, 62, 106, 136].map((x) => place([x, y], '<path class="post" d="M0 -14V6"/>')).join('');
  const planks = Array.from({ length: 13 }, (_, index) => `<path class="plank" d="M${11 * index + 6} 0v${depth}"/>`).join('');
  return `<path class="on-water" d="M${[[6, depth + 6], [width + 6, depth + 6], [width + 6, 6], [width, 0], [6, 0]].map(([x, y]) => project([x!, y!]).join(' ')).join('L')}Z"/>${posts(2)}<g transform="translate(0 -8)">${box(width, depth, 6, 'planks')}${onTop(6, planks)}</g>${posts(depth)}`;
}

const lampPost = () => '<path class="pole" d="M0 0V-34"/><circle class="lit-ball" cy="-38" r="5"/>';

const bollard = () => '<path class="dark" d="M-4 -9V0a4 2 0 0 0 8 0v-9z"/><ellipse class="dark" cy="-9" rx="5.500" ry="2.800"/>';

/** A palm. `lean` bends it to one side. */
function palm(size: number, lean: number): string {
  const [x, y] = [lean, -74];
  const leaf = (turn: number, length: number) =>
    `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${length})"><path class="leaf" d="M0 0C12 -13 30 -13 42 4C30 -3 14 -1 0 0Z"/><path class="leaf-shade" d="M0 0C14 -6 30 -7 42 4C30 -3 14 -1 0 0Z"/></g>`;
  const leaves = [[-168, 0.9], [-14, 0.9], [150, 0.95], [28, 0.95], [-120, 0.82], [-62, 0.82], [92, 0.62]].map(([turn, length]) => leaf(turn!, length!));
  return `<g transform="scale(${size})"><ellipse class="cast" cx="-10" cy="4" rx="28" ry="10"/><path class="palm-trunk" d="M0 0Q${lean * 0.1} -42 ${x} ${y}"/><g class="palm-leaves">${leaves.join('')}</g><circle class="wood" cx="${x - 3}" cy="${y + 4}" r="3.400"/><circle class="wood" cx="${x + 4}" cy="${y + 5}" r="3.400"/></g>`;
}

/** Between two palms, someone sleeps. `from` and `to` are the ends of the ropes. */
function hammock([fromX, fromY]: readonly [number, number], [toX, toY]: readonly [number, number]): string {
  const at = (part: number, down = 0) => `${fromX + (toX - fromX) * part} ${fromY + (toY - fromY) * part + down}`;
  return `
    <path class="rope" d="M${at(0)}L${at(0.12, 10)}M${at(1)}L${at(0.9, 10)}"/>
    <path class="hammock-back" d="M${at(0.12, 10)}Q${at(0.5, 44)} ${at(0.9, 10)}Q${at(0.5, 22)} ${at(0.12, 10)}Z"/>
    <g class="sleeper">
      <path class="sleeper-body" d="M${at(0.42, 15)}Q${at(0.56, 23)} ${at(0.72, 17)}"/>
      <circle class="head" cx="${fromX + (toX - fromX) * 0.3}" cy="${fromY + (toY - fromY) * 0.3 + 7}" r="11.5"/>
      <path class="hat" d="M${at(0.17, 6)}q6 -16 27 -5q-11 9 -27 5z"/>
    </g>
    <path class="hammock" d="M${at(0.12, 10)}Q${at(0.52, 42)} ${at(0.9, 10)}Q${at(0.54, 84)} ${at(0.12, 10)}Z"/>
    <path class="hammock-stripe" d="M${at(0.2, 21)}Q${at(0.53, 66)} ${at(0.83, 19)}M${at(0.16, 15)}Q${at(0.53, 52)} ${at(0.87, 14)}"/>`;
}

/** The AI app on the shore: a window that sleeps until a letter comes. */
function chatWindow(): string {
  const [width, height] = [82, 88];
  return [
    cast(width, 8, 16),
    box(width, 8, height),
    onLeft(
      8,
      height,
      rect('window-bar', 0, 0, width, 13),
      '<circle class="led" cx="8" cy="6.5" r="2.2"/><circle class="led blue" cx="15" cy="6.5" r="2.2"/><circle class="led violet" cx="22" cy="6.5" r="2.2"/>',
      rect('said teal first', 30, 20, 44, 14, 7),
      rect('said grey first', 8, 40, 48, 14, 7),
      rect('said teal news', 8, 60, 60, 14, 7),
    ),
  ].join('');
}

const zzz = '<g class="zzz"><text x="0" y="0">z</text><text x="11" y="-13">z</text><text x="25" y="-29">z</text></g>';

const phone = () =>
  `${place([-13, -11], cast(26, 22, 8), box(26, 22, 20, 'wood'))}<g transform="translate(0 -20)"><ellipse class="phone-halo" cy="-22" rx="46" ry="42"/><g class="phone-body"><rect class="phone-back" x="-13" y="-45" width="26" height="45" rx="5"/><rect class="phone-screen" x="-10" y="-41" width="20" height="34" rx="2.500"/><g class="phone-news"><rect x="-7" y="-36" width="14" height="5" rx="2.500"/><rect x="-7" y="-28" width="10" height="4" rx="2"/><rect x="-7" y="-21" width="12" height="4" rx="2"/></g></g></g>`;

const buoy = () =>
  '<ellipse class="on-water" cx="3" cy="4" rx="14" ry="6"/><g class="bobs"><path class="buoy" d="M-9 0L-4 -20H4L9 0A9 4.500 0 0 1 -9 0Z"/><path class="tape" d="M-6.500 -10L-5.200 -15.500H5.200L6.500 -10A6.500 3 0 0 1 -6.500 -10Z"/><circle class="lit-ball" cy="-24" r="4"/></g>';

const crab = () => '<g class="crab"><ellipse rx="7" ry="4.500"/><path d="M-7 -2q-5 -2 -4 -6M7 -2q5 -2 4 -6M-5 4l-3 3M0 4.500v3.500M5 4l3 3"/><circle class="eye" cx="-2.500" cy="-5" r="1.200"/><circle class="eye" cx="2.500" cy="-5" r="1.200"/></g>';

const WAVES: Point[] = [[300, 262], [470, 200], [520, 60], [430, -190], [250, -70], [180, -160], [560, 300], [430, 510], [330, 600], [130, 270], [20, 300], [-60, 370], [590, 160], [490, -60], [246, 322], [160, 610]];
const waves = () => WAVES.map((at, index) => place(at, `<path class="wave wave-${index % 3}" d="M-17 0q8.500 -5 17 0t17 0"/>`)).join('');

/** The colors that run into each other. The layout draws them once, for every drawing on the page. */
export const artDefs = `<defs>
  <linearGradient id="art-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="stop-blue"/><stop offset="1" class="stop-teal"/></linearGradient>
  <linearGradient id="art-sleeper" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="stop-violet"/><stop offset="1" class="stop-blue"/></linearGradient>
  <linearGradient id="art-mark" x1="0" y1="0" x2="1" y2="1"><stop offset=".2" class="stop-teal"/><stop offset="1" class="stop-blue"/></linearGradient>
  <linearGradient id="art-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="stop-light" stop-opacity=".85"/><stop offset="1" class="stop-light" stop-opacity="0"/></linearGradient>
  <radialGradient id="art-glow"><stop offset="0" class="stop-teal" stop-opacity=".5"/><stop offset="1" class="stop-teal" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-light"><stop offset="0" class="stop-light" stop-opacity=".9"/><stop offset="1" class="stop-light" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-water"><stop offset=".35" class="stop-water" stop-opacity="1"/><stop offset=".78" class="stop-water" stop-opacity=".5"/><stop offset="1" class="stop-water" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-pool-violet"><stop offset="0" class="stop-violet" stop-opacity=".13"/><stop offset="1" class="stop-violet" stop-opacity="0"/></radialGradient>
</defs>`;

/** Foam around a shore. */
const foam = (width: number, depth: number, radius: number) => onTop(0, `<rect class="foam wide" x="-13" y="-13" width="${width + 26}" height="${depth + 26}" rx="${radius + 13}"/><rect class="foam" x="-6" y="-6" width="${width + 12}" height="${depth + 12}" rx="${radius + 6}"/>`);

/** Everything that stands still. The ships sail in `.ships-behind` and `.ships`, and what flies is in `.sky`. */
export function harbour(): string {
  const { width, depth } = SHORE;
  const palms = { left: project(onChat(114, 26)), right: project(onChat(234, 34)) };
  const rope = (spot: readonly [number, number], side: number) => [spot[0] + side, spot[1] - 40] as const;
  return `
<ellipse class="pool" cx="930" cy="410" rx="620" ry="370" fill="url(#art-water)"/>
<ellipse class="pool" cx="560" cy="680" rx="330" ry="190" fill="url(#art-pool-violet)"/>
<g transform="translate(${LEFT} ${TOP}) scale(${SCALE})">
  ${waves()}
  ${foam(width, depth, 26)}
  ${place(CHAT, foam(CHAT_PLATE.width, CHAT_PLATE.depth, 22))}
  ${place([505, 10], buoy())}
  ${place([240, 590], buoy())}
  <g class="wakes"></g>
  ${plate(width, depth, HEIGHT, 26)}
  ${onLeft(depth, HEIGHT, '<text class="plate-text" x="28" y="12.5">YOUR MCP SERVER</text>')}
  <g class="ships-behind"></g>
  ${place([PIER.x, PIER.y], pier())}
  <g transform="translate(0 -${HEIGHT})">
    ${place([26, 26], `<g class="machine">${server()}</g>`)}
    ${place([LIGHTHOUSE.x, LIGHTHOUSE.y, 61], lighthouse())}
    ${place([198, 40], tree(0.9))}
    ${place([222, 62], tree(0.7))}
    ${place([54, 186], tree(0.8))}
    ${place([236, 92], lampPost())}
    ${place([236, 172], bollard())}
    ${place([236, 146], bollard())}
  </g>
  ${place(CHAT, plate(CHAT_PLATE.width, CHAT_PLATE.depth, HEIGHT, 22), onLeft(CHAT_PLATE.depth, HEIGHT, '<text class="plate-text" x="22" y="12.5">AI CHAT</text>'))}
  <g transform="translate(0 -${HEIGHT})">
    ${place(onChat(14, 26), `<g class="chat-window">${chatWindow()}</g>`)}
    <g transform="translate(${project(onChat(92, 26, 104)).join(' ')})">${zzz}</g>
    ${place(onChat(114, 26), palm(1.1, 10))}
    ${hammock(rope(palms.left, 8), rope(palms.right, -2))}
    ${place(onChat(234, 34), palm(1, 12))}
    ${place(onChat(196, 112), phone())}
    ${place(onChat(40, 118), tree(0.7))}
    ${place(onChat(128, 124), crab())}
  </g>
  <g class="ships"></g>
  <g class="beams" transform="translate(0 -${HEIGHT})"></g>
  <g class="sky" transform="translate(0 -${HEIGHT})"></g>
  <g class="tags" transform="translate(0 -${HEIGHT})"></g>
</g>`;
}

/** For the sign-in page: the lighthouse, and a gull that leaves with a letter. */
export const signInArt = () => `
<ellipse class="pool" cx="-6" cy="20" rx="282" ry="150" fill="url(#art-water)"/>
<g transform="translate(40 -96)">
  ${foam(236, 236, 26)}
  ${plate(236, 236, 16, 26)}
  <g transform="translate(0 -16)">${place([28, 28], server())}${place([86, 86, 61], lighthouse())}${place([205, 40], tree(0.9))}</g>
</g>
<g transform="translate(-172 -62) scale(1.150)" class="bird has-letter" data-pose="flies"><g transform="translate(0 21)">${letter()}</g>${bird()}</g>`;
