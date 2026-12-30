import { box, cast, onLeft, onRight, onTop, place, plate, project, rect, shape, type Point } from './iso';
import { person, server, tree } from './objects';
import { rails, Track, type Pose } from './track';

/** The drawing's size, and where the back corner of the railway is in it. */
export const SCENE = { width: 1360, height: 800 };
const [LEFT, TOP, SCALE] = [800, 182, 0.93];
const LAND = { width: 600, depth: 340, height: 16 };
const CHAT: Point = [142, 404];
const CHAT_PLATE = { width: 212, depth: 116 };

const NORTH = -Math.PI / 2;
const CURVE = 60;
/** The wall the trains come out of, and the wall they go into. */
const WINDOW = { x: 210, y: 462, width: 80, height: 86 };
const OFFICE = { x: 422, y: 0, width: 168, depth: 72, wall: 70, rise: 38 };
const ARCH = { half: 21, wall: 32, height: 55 };
const START: Pose = { x: WINDOW.x + WINDOW.width / 2, y: WINDOW.y + 160, angle: NORTH };

/** The two ways to the cash office. `alone` is for refunds the AI makes by itself. `asks` passes the signal. */
const DOORS = { alone: 548, asks: 464 };
/** How far the rails go on behind the wall of the cash office. */
const INSIDE = 60;
const LANES = { alone: 264, asks: 172 };
export type Way = keyof typeof LANES;

function layTrack(way: Way): Track {
  const [door, lane] = [DOORS[way], LANES[way]];
  return new Track(START)
    .straight(START.y - lane - CURVE)
    .turn(CURVE, 1)
    .straight(door - START.x - 2 * CURVE)
    .turn(CURVE, -1)
    .straight(lane - CURVE + INSIDE);
}

export const TRACKS: Record<Way, Track> = { alone: layTrack('alone'), asks: layTrack('asks') };

const SIGNAL_X = 400;
/** Distances from the start, for the front of a train. */
export const STOPS = {
  /** Behind the chat window, where nobody sees it. */
  home: START.y - WINDOW.y,
  signal: START.y - LANES.asks - CURVE + (CURVE * Math.PI) / 2 + SIGNAL_X - START.x - CURVE,
  /** Inside the cash office, where nobody sees it. */
  office: (way: Way, trainLength: number) => TRACKS[way].length - INSIDE - OFFICE.depth + trainLength + 10,
};

const FORK = START.y - LANES.alone - CURVE;
/** Up to here both ways are the same. A train waits here while the server has not answered yet. */
export const FORK_STOP = FORK - 4;

/** Which door hides a part of a wagon: the chat window it comes out of, or the arch it goes into. */
export function visibleIn(way: Way, front: number, length: number): string {
  if (front - length < STOPS.home) return 'url(#out-of-chat)';
  const isInTheLastCurve = front - length / 2 < TRACKS[way].length - INSIDE - (LANES[way] - CURVE);
  return isInTheLastCurve ? 'none' : `url(#into-office-${way})`;
}

const toScreen = (point: Point): [number, number] => {
  const [left, top] = project(point);
  return [Math.round(LEFT + left * SCALE), Math.round(TOP + (top - LAND.height) * SCALE)];
};

/** A place of the drawing, as shares of its size, for a label on top of it. */
const share = ([left, top]: readonly [number, number]) => ({
  left: `${((left / SCENE.width) * 100).toFixed(2)}%`,
  top: `${((top / SCENE.height) * 100).toFixed(2)}%`,
});

export const TALK = share([474, 594]);
export const YOU = share(toScreen([292, 104, 104]));
export const SERVER_SPOT = project([88, 100, 70]);

/** What can be seen of a train in a door: the opening, and everything in front of it. */
function seenThrough(opening: Point[], [byX, byY]: [number, number]): string {
  const moved = opening.map(([x, y, z]): Point => [x + byX, y + byY, z]);
  return `M${outlineOf([...opening, ...moved].map(project)).map((spot) => spot.join(' ')).join('L')}Z`;
}

/** The smallest shape without a dent around some spots. */
function outlineOf(spots: [number, number][]): [number, number][] {
  const sorted = [...spots].sort((one, other) => one[0] - other[0] || one[1] - other[1]);
  const half = (ordered: [number, number][]) => {
    const kept: [number, number][] = [];
    for (const [x, y] of ordered) {
      while (kept.length > 1) {
        const [[fromX, fromY], [toX, toY]] = [kept.at(-2)!, kept.at(-1)!];
        if ((toX - fromX) * (y - fromY) > (toY - fromY) * (x - fromX)) break;
        kept.pop();
      }
      kept.push([x, y]);
    }
    return kept.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.toReversed())];
}

const archPoints = (middle: number, y: number): Point[] => {
  const { half, wall, height } = ARCH;
  const curve = Array.from({ length: 13 }, (_, index) => {
    const turn = (index / 12) * Math.PI;
    return [middle + Math.cos(turn) * half, y, wall + Math.sin(turn) * (height - wall)] as const;
  });
  return [[middle + half, y, 0], ...curve, [middle - half, y, 0]];
};

function cashOffice(): string {
  const { width, depth, wall, rise } = OFFICE;
  const arch = (door: number) => {
    const middle = door - OFFICE.x;
    const { half, wall: straight, height } = ARCH;
    const outline = `M${middle - half} ${wall}V${wall - straight}A${half} ${height - straight} 0 0 1 ${middle + half} ${wall - straight}V${wall}Z`;
    return `<path class="arch" d="${outline}"/>`;
  };
  return [
    cast(width, depth, 18),
    onLeft(depth, wall, rect('left', 0, 0, width, wall), arch(DOORS.asks), arch(DOORS.alone)),
    shape('right', [width, 0], [width, depth], [width, depth, wall], [width, depth / 2, wall + rise], [width, 0, wall]),
    onRight(width, depth, wall, rect('glass warm', 12, 18, 16, 22, 2), rect('glass warm', 42, 18, 16, 22, 2), '<circle class="clock" cx="35" cy="-8" r="9"/><path class="hands" d="M35 -14v6h5"/>'),
    shape('teal', [-6, depth + 7, wall - 7], [width + 6, depth + 7, wall - 7], [width + 6, depth / 2, wall + rise], [-6, depth / 2, wall + rise]),
    ...[0.25, 0.5, 0.75].map((part) => {
      const [y, z] = [depth + 7 - (depth / 2 + 7) * part, wall - 7 + (rise + 7) * part];
      return shape('tile', [-6, y, z], [width + 6, y, z]);
    }),
    shape('ridge', [width + 6, -7, wall - 7], [width + 6, depth / 2, wall + rise], [width + 6, depth + 7, wall - 7], [width + 6, depth + 7, wall - 11], [width + 6, depth / 2, wall + rise - 5], [width + 6, -7, wall - 11]),
    place([width / 2, depth / 2 + 4, wall + rise - 4], '<circle class="sign-back" cx="3" cy="-24" r="24"/><circle class="sign" cy="-24" r="24"/><path class="sign-euro" d="M8 -34a12 12 0 1 0 0 20M-13 -28h15M-13 -20h15"/>'),
  ].join('');
}

function signalBox(): string {
  return [
    cast(64, 44, 16),
    box(64, 44, 34),
    onLeft(44, 34, rect('door teal', 8, 8, 14, 26, 2), rect('glass', 32, 10, 22, 12, 2)),
    place([-3, -3, 34], box(70, 50, 4, 'teal')),
    place([2, 2, 38], box(60, 40, 26), onLeft(40, 26, rect('glass warm', 4, 4, 16, 15, 2), rect('glass warm', 23, 4, 16, 15, 2), rect('glass warm', 42, 4, 14, 15, 2)), onRight(60, 40, 26, rect('glass warm', 4, 4, 14, 15, 2), rect('glass warm', 22, 4, 14, 15, 2))),
    place([-5, -5, 64], box(74, 54, 5, 'blue')),
  ].join('');
}

/** The lever a person pulls. `data-signal` on the scene moves it. */
const lever = () =>
  `<ellipse class="cast" cx="-5" cy="4" rx="17" ry="7"/>${place([-9, -7], box(18, 14, 8, 'dark'))}<g class="lever"><path class="pole" d="M0 -8V-46"/><circle class="grip" cy="-48" r="6"/></g>`;

const signal = () =>
  `<ellipse class="cast" cx="-5" cy="3" rx="14" ry="6"/>${place([-6, -6], box(12, 12, 6))}<path class="post" d="M0 -3V-112"/>
  <g transform="translate(0 -74) matrix(1 -.5 0 1 0 0)"><g class="signal-arm"><rect class="arm-red" x="-42" y="-6" width="46" height="12" rx="2"/><rect class="arm-white" x="-34" y="-6" width="6" height="12"/></g></g>
  <g transform="translate(0 -122)"><rect class="lamps" x="-13" y="-24" width="26" height="48" rx="13"/><circle class="halo red" cy="-11" r="22"/><circle class="halo green" cy="11" r="22"/><circle class="light-red" cy="-11" r="8"/><circle class="light-green" cy="11" r="8"/></g>`;

/** The signal alone, for a desk where nothing waits. */
export const smallSignal = signal();

const waterTower = () =>
  `<ellipse class="cast" cx="-8" cy="6" rx="30" ry="13"/><path class="pole" d="M-15 0V-34M15 0V-34M0 7V-28"/><path class="blue" d="M-22 -62V-32A22 11 0 0 0 22 -32V-62Z"/><path class="shade-left" d="M-22 -62V-32A22 11 0 0 0 0 -21V-62Z"/><ellipse class="top" cy="-62" rx="22" ry="11"/>`;

/** The chat the refunds come from: a window that stands on its plate, with the trains behind it. */
function chatWindow(): string {
  const { width, height } = WINDOW;
  return [
    cast(width, 8, 16),
    box(width, 8, height),
    onLeft(8, height, rect('window-bar', 0, 0, width, 13), '<circle class="led" cx="8" cy="6.5" r="2.2"/><circle class="led blue" cx="15" cy="6.5" r="2.2"/><circle class="led violet" cx="22" cy="6.5" r="2.2"/>', rect('said teal', 28, 20, 44, 14, 7), rect('said grey', 8, 40, 50, 14, 7), rect('said teal', 40, 60, 32, 14, 7)),
  ].join('');
}

const suitcase = () => box(12, 22, 20, 'amber') + onRight(12, 22, 20, rect('tape', 4, 0, 2.5, 20), rect('tape', 15, 0, 2.5, 20)) + '<path class="handle" d="M-9 -18v-6h8v2"/>';

function bridge(): string {
  const [from, to] = [LAND.depth - 6, CHAT[1] + 6];
  return place([START.x - 18, from], box(36, to - from, 7));
}

const track = (way: Way, from: number) => rails(TRACKS[way], from, TRACKS[way].length - INSIDE);
/** The colors that run into each other. The layout draws them once, for every drawing on the page. */
export const artDefs = `<defs>
  <linearGradient id="art-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="stop-blue"/><stop offset="1" class="stop-teal"/></linearGradient>
  <linearGradient id="art-mark" x1="0" y1="0" x2="1" y2="1"><stop offset=".2" class="stop-teal"/><stop offset="1" class="stop-blue"/></linearGradient>
  <linearGradient id="art-you" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="stop-violet"/><stop offset="1" class="stop-blue"/></linearGradient>
  <radialGradient id="art-glow"><stop offset="0" class="stop-teal" stop-opacity=".5"/><stop offset="1" class="stop-teal" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-pool-blue"><stop offset="0" class="stop-blue" stop-opacity=".17"/><stop offset="1" class="stop-blue" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-pool-violet"><stop offset="0" class="stop-violet" stop-opacity=".13"/><stop offset="1" class="stop-violet" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-pool-teal"><stop offset="0" class="stop-teal" stop-opacity=".16"/><stop offset="1" class="stop-teal" stop-opacity="0"/></radialGradient>
  <radialGradient id="light-red"><stop offset="0" class="stop-red" stop-opacity=".7"/><stop offset="1" class="stop-red" stop-opacity="0"/></radialGradient>
  <radialGradient id="light-green"><stop offset="0" class="stop-green" stop-opacity=".7"/><stop offset="1" class="stop-green" stop-opacity="0"/></radialGradient>
</defs>`;

/** Everything that stands still. The trains drive in `.trains`, over what is behind them and under what is in front. */
export function railway(limit: string): string {
  const { width, depth, height } = LAND;
  const [chatX, chatY] = CHAT;
  const chatOpening: Point[] = [[WINDOW.x + WINDOW.width, WINDOW.y, 0], [WINDOW.x + WINDOW.width, WINDOW.y, WINDOW.height], [WINDOW.x, WINDOW.y, WINDOW.height], [WINDOW.x, WINDOW.y, 0]];
  const onChat = (x: number, y: number) => [chatX + x, chatY + y] as const;
  return `
<defs>
  <clipPath id="out-of-chat"><path d="${seenThrough(chatOpening, [0, -400])}"/></clipPath>
  ${(['alone', 'asks'] as const).map((way) => `<clipPath id="into-office-${way}"><path d="${seenThrough(archPoints(DOORS[way], OFFICE.y + OFFICE.depth), [0, 400])}"/></clipPath>`).join('')}
</defs>
<ellipse class="pool" cx="1080" cy="260" rx="520" ry="320" fill="url(#art-pool-blue)"/>
<ellipse class="pool" cx="560" cy="640" rx="380" ry="220" fill="url(#art-pool-violet)"/>
<ellipse class="pool" cx="960" cy="620" rx="460" ry="220" fill="url(#art-pool-teal)"/>
<g transform="translate(${LEFT} ${TOP}) scale(${SCALE})">
  ${plate(width, depth, height, 26)}
  ${onLeft(depth, height, '<text class="plate-text" x="28" y="12.5">YOUR MCP SERVER</text>')}
  <g transform="translate(0 -${height})">
    ${track('alone', FORK)}
    ${track('asks', START.y - depth)}
    ${onTop(0, `<text class="ground-text" x="322" y="304">UP TO ${limit}: PAID AT ONCE</text><text class="ground-text ask" x="322" y="212">MORE: WAITS FOR YOU</text>`)}
    ${place([176, 20], tree(0.85))}
    ${place([206, 40], tree(1))}
    ${place([28, 40], `<g class="machine" transform="scale(.9)">${server()}</g>`)}
    <g class="pings"></g>
    ${place([356, 30], tree(0.9))}
    ${place([OFFICE.x, OFFICE.y + 2], cashOffice())}
    ${place([232, 24], signalBox())}
    ${place([292, 104], `<g class="you">${person()}</g>`)}
    ${place([334, 112], lever())}
    ${place([SIGNAL_X + 10, 140], signal())}
    <g class="cash" transform="translate(${project([506, 94]).join(' ')})"></g>
  </g>
  ${place(CHAT, plate(CHAT_PLATE.width, CHAT_PLATE.depth, height, 18), onLeft(CHAT_PLATE.depth, height, '<text class="plate-text" x="16" y="12.5">AI CHAT</text>'))}
  <g transform="translate(0 -${height})">
    ${bridge()}
    ${rails(TRACKS.asks, STOPS.home, START.y - depth + 6)}
    <g class="trains"></g>
    ${place([WINDOW.x, WINDOW.y], chatWindow())}
    ${place(onChat(30, 56), suitcase())}
    ${place(onChat(40, 88), person())}
    ${place(onChat(184, 88), tree(0.7))}
    ${place([574, 316], tree(0.85))}
    ${place([62, 236], waterTower())}
    ${place([134, 306], tree(0.9))}
    ${place([92, 296], tree(0.7))}
    ${place([226, 322], tree(0.65))}
    <g class="tags"></g>
  </g>
</g>`;
}

/** Coins in front of the cash office, one for every ten euros that were paid. */
export function cashPiles(cents: number): string {
  const coins = Math.min(30, Math.ceil(cents / 10_00));
  const piles = [[-13, -4], [3, -10], [2, 6]].map(([x, y], index) => ({ x: x!, y: y!, coins: Math.floor((coins + 2 - index) / 3) }));
  return piles
    .map(({ x, y, coins: inPile }) => {
      const pile = Array.from({ length: inPile }, (_, coin) => `<g class="coin-side" transform="translate(0 ${-coin * 5})"><path d="M-10 -5V0A10 5 0 0 0 10 0V-5Z"/><ellipse class="lid" cy="-5" rx="10" ry="5"/></g>`);
      return `<g transform="translate(${x} ${y})">${pile.join('')}</g>`;
    })
    .join('');
}
