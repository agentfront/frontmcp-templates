import { randomFrom } from '@/observatory/random';

import { box, cast, onLeft, onRight, onTop, place, plate, project, rect, shape, type Point } from './iso';
import { frontMark, tree } from './objects';
import { person } from './people';

/** The drawing's size, and where the back corner of the hill is in it. */
export const SCENE = { width: 1360, height: 800 };
const [LEFT, TOP, SCALE] = [868, 282, 1.06];

/** The night, as one looks at it through a round window. */
const NIGHT = { x: 880, y: 336, radius: 310 };

const HILL = { width: 272, depth: 272, height: 34 };
const BASE = { x: 22, y: 22, side: 156, height: 34 };
const DRUM = { radius: 88, height: 50 };
const FLOOR = HILL.height;

/** The place of the person and the chat is a place of its own. It is not part of the server. */
const CAMP: Point = [62, 330];
const CAMP_PLATE = { width: 246, depth: 158, height: 14 };
const inCamp = (x: number, y: number, z = 0): Point => [CAMP[0] + x, CAMP[1] + y, CAMP_PLATE.height + z];

const middle: Point = [BASE.x + BASE.side / 2, BASE.y + BASE.side / 2, FLOOR + BASE.height];
const TABLE = inCamp(158, 26);
const TENT = inCamp(28, 26);

const toScene = ([left, top]: readonly [number, number]) => [LEFT + left * SCALE, TOP + top * SCALE] as const;
const [domeLeft, domeTop] = toScene(project(middle));

/** Places inside the drawing: where a person stands, and where the light comes in. */
export const SPOTS = {
  chat: project(inCamp(178, 104)),
  way: project(inCamp(136, 96)),
  tent: project(inCamp(108, 60)),
  lens: [domeLeft + 116 * SCALE, domeTop - (DRUM.height + 118) * SCALE] as const,
};

function stars(): string {
  const random = randomFrom(20);
  return Array.from({ length: 74 }, (_, index) => {
    const [turn, far] = [random() * Math.PI * 2, Math.sqrt(random()) * (NIGHT.radius - 14)];
    const [x, y] = [NIGHT.x + Math.cos(turn) * far, NIGHT.y + Math.sin(turn) * far];
    return `<circle class="star star-${index % 4}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.8 + random() ** 3 * 2).toFixed(1)}"/>`;
  }).join('');
}

const cloud = (x: number, y: number, size: number, look: string) =>
  `<g transform="translate(${x} ${y}) scale(${size})"><path class="cloud ${look}" d="M-92 24a24 24 0 0 1 4 -47a40 40 0 0 1 74 -17a30 30 0 0 1 49 14a26 26 0 0 1 49 12a19 19 0 0 1 2 38z"/></g>`;

const moon = () => `<g transform="translate(${NIGHT.x - 196} ${NIGHT.y - 176})"><circle class="moon-halo" r="58"/><path class="moon" d="M9 -28a30 30 0 1 0 21 40a24 24 0 0 1 -21 -40z"/></g>`;

const night = () => `
  <circle class="night" cx="${NIGHT.x}" cy="${NIGHT.y}" r="${NIGHT.radius}"/>
  <g clip-path="url(#night-window)">
    <ellipse class="milky" cx="${NIGHT.x + 30}" cy="${NIGHT.y - 60}" rx="400" ry="74" transform="rotate(-34 ${NIGHT.x} ${NIGHT.y})"/>
    ${stars()}
    ${moon()}
  </g>`;

const clouds = () => `<g class="clouds" clip-path="url(#night-window)">${cloud(NIGHT.x - 86, NIGHT.y - 236, 0.95, 'far from-left')}${cloud(NIGHT.x + 190, NIGHT.y - 60, 1.15, 'far from-right')}${cloud(NIGHT.x + 88, NIGHT.y - 178, 1.25, 'from-right')}</g>`;

/** A round wall. 0 is the middle of its floor. */
function drum(radius: number, height: number, className: string): string {
  const [across, down] = [radius, radius / 2];
  const wall = `M${-across} ${-height}V0A${across} ${down} 0 0 0 ${across} 0V${-height}A${across} ${down} 0 0 1 ${-across} ${-height}Z`;
  const shade = `M${-across} ${-height}V0A${across} ${down} 0 0 0 -14 ${down * 0.987}V${down * 0.987 - height}A${across} ${down} 0 0 1 ${-across} ${-height}Z`;
  return `<path class="${className}" d="${wall}"/><path class="shade-left" d="${shade}"/>`;
}

const onDrum = (turn: number, up: number) => [Math.cos(turn) * DRUM.radius, Math.sin(turn) * (DRUM.radius / 2) - up] as const;

/** A window that follows the round wall. */
function drumWindow(from: number, to: number): string {
  const [a, b, c, d] = [onDrum(from, 16), onDrum(to, 16), onDrum(to, 36), onDrum(from, 36)];
  return `<path class="lit" d="M${a.join(' ')}L${b.join(' ')}L${c.join(' ')}L${d.join(' ')}Z"/>`;
}

function dome(): string {
  const radius = DRUM.radius + 5;
  const rib = (bend: number) => `<path class="rib" d="M${bend * radius} ${Math.sqrt(1 - bend ** 2) * (radius / 2)}Q${bend * radius * 1.04} ${-radius * 0.72} 0 ${-radius * 0.985}"/>`;
  return `
    <g transform="translate(0 ${-DRUM.height})">
      <g transform="translate(0 4)">${drum(radius, 9, 'dome-ring')}</g>
      <g transform="translate(0 -5)">
        <path class="dome" d="M${-radius} 0A${radius} ${radius * 0.985} 0 0 1 ${radius} 0A${radius} ${radius / 2} 0 0 1 ${-radius} 0Z"/>
        <path class="dome-shade" d="M${-radius} 0A${radius} ${radius * 0.985} 0 0 1 -6 ${-radius * 0.985}Q-52 ${-radius * 0.5} -30 ${radius * 0.473}A${radius} ${radius / 2} 0 0 1 ${-radius} 0Z"/>
        ${rib(-0.86)}${rib(-0.52)}${rib(-0.1)}${rib(0.94)}
        <path class="slit" d="M-7 ${-radius * 0.985}Q16 ${-radius * 1.04} 38 ${-radius * 0.9}Q82 ${-radius * 0.5} 80 ${radius * 0.2}L30 ${radius * 0.42}Q34 ${-radius * 0.5} -7 ${-radius * 0.985}Z"/>
        <path class="slit-light" d="M36 ${radius * 0.02}Q34 ${-radius * 0.4} 22 ${-radius * 0.62}Q60 ${-radius * 0.46} 74 ${-radius * 0.02}L74 ${radius * 0.17}L33 ${radius * 0.35}Z"/>
        <g class="telescope" transform="translate(44 -22) rotate(-52)">
          <rect class="tube-dark" x="-26" y="-9" width="22" height="18" rx="4"/>
          <rect class="tube" x="-8" y="-15" width="102" height="30" rx="5"/>
          <rect class="tube-shade" x="-8" y="3" width="102" height="12" rx="5"/>
          <rect class="teal" x="12" y="-15.500" width="9" height="31"/>
          <rect class="teal" x="66" y="-15.500" width="9" height="31"/>
          <rect class="tube-dark" x="88" y="-18" width="12" height="36" rx="4"/>
          <ellipse class="lens" cx="100" rx="5" ry="15"/>
        </g>
        <path class="slit-edge" d="M30 ${radius * 0.42}Q34 ${-radius * 0.5} -7 ${-radius * 0.985}"/>
        <path class="slit-edge" d="M80 ${radius * 0.2}Q82 ${-radius * 0.5} 38 ${-radius * 0.9}"/>
      </g>
    </g>`;
}

/** The observatory is the MCP server: a machine room below, and the telescope on top. */
export function observatory(): string {
  const { side, height } = BASE;
  const lights = '<circle class="led" cx="112" cy="17" r="2.800"/><circle class="led blue" cx="123" cy="17" r="2.800"/><circle class="led violet" cx="134" cy="17" r="2.800"/>';
  const steps = [0, 1, 2].map((step) => place([side + step * 9, 58, (2 - step) * 9], box(9, 40, 9))).join('');
  return [
    cast(side, side, 20),
    box(side, side, height),
    onLeft(side, height, rect('teal', 0, 0, side, 5), rect('shade-left', 0, 0, side, 5), rect('slot', 14, 13, 74, 9, 2), lights),
    onRight(side, side, height, rect('teal', 0, 0, side, 5), rect('shade-right', 0, 0, side, 5)),
    steps,
    place([side / 2, side / 2, height], drum(DRUM.radius, DRUM.height, 'wall'), `<path class="wall-foot" d="M${-DRUM.radius} 0A${DRUM.radius} ${DRUM.radius / 2} 0 0 0 ${DRUM.radius} 0"/>`, drumWindow(2.55, 2.33), drumWindow(2.16, 1.96), drumWindow(1.8, 1.61), roundDoor(), dome()),
  ].join('');
}

function roundDoor(): string {
  const [a, b] = [onDrum(0.92, 0), onDrum(0.62, 0)];
  return `<path class="door-frame" d="M${a.join(' ')}L${b.join(' ')}V${b[1] - 34}Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 - 48} ${a[0]} ${a[1] - 34}Z"/>`;
}

/** The person sleeps here while the work goes on. Its ridge runs along x, and its door looks at us. */
function tent(): string {
  const [length, width, height] = [74, 64, 60];
  const top = (x: number): Point => [x, width / 2, height];
  return [
    cast(length, width, 10),
    shape('tent-side', [0, width, 0], [length, width, 0], top(length), top(0)),
    shape('tent-front', [length, 0, 0], [length, width, 0], top(length)),
    shape('tent-door', [length, 17, 0], [length, width - 17, 0], [length, width / 2, height - 14]),
    shape('tent-flap', [length, width - 17, 0], [length + 9, width - 8, 0], [length, width / 2, height - 14]),
    shape('tent-flap', [length, 17, 0], [length + 9, 8, 0], [length, width / 2, height - 14]),
    `<g class="zzz" transform="translate(${project([length, width / 2, height + 16]).join(' ')})"><text>z</text><text x="-9" y="-15">z</text><text x="-2" y="-34">z</text></g>`,
  ].join('');
}

/** The AI app, on a table outside. Its window goes dark when the chat is closed. */
function chatTable(): string {
  const [width, height] = [84, 62];
  return [
    cast(64, 40, 12),
    box(64, 40, 22, 'wood'),
    place([-10, 14, 22], box(width, 6, height), onLeft(6, height, rect('chat-screen', 4, 4, width - 8, height - 8, 3), rect('said teal', 32, 12, 40, 11, 5.5), rect('said grey', 12, 28, 46, 11, 5.5), rect('said news', 12, 44, 28, 9, 4.5))),
  ].join('');
}

const lantern = () => '<ellipse class="lantern-pool" cy="2" rx="44" ry="20"/><path class="pole" d="M0 0V-34"/><circle class="lit-ball" cy="-38" r="5.500"/>';

export const artDefs = `<defs>
  <linearGradient id="art-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="stop-blue"/><stop offset="1" class="stop-teal"/></linearGradient>
  <linearGradient id="art-mark" x1="0" y1="0" x2="1" y2="1"><stop offset=".2" class="stop-teal"/><stop offset="1" class="stop-blue"/></linearGradient>
  <radialGradient id="art-glow"><stop offset="0" class="stop-teal" stop-opacity=".5"/><stop offset="1" class="stop-teal" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-light"><stop offset="0" class="stop-light" stop-opacity=".8"/><stop offset="1" class="stop-light" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-milky"><stop offset="0" class="stop-milky" stop-opacity=".5"/><stop offset="1" class="stop-milky" stop-opacity="0"/></radialGradient>
  <linearGradient id="art-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="stop-night-high"/><stop offset="1" class="stop-night-low"/></linearGradient>
  <linearGradient id="art-dome" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="stop-dome-dark"/><stop offset="1" class="stop-dome-light"/></linearGradient>
  <clipPath id="night-window"><circle cx="${NIGHT.x}" cy="${NIGHT.y}" r="${NIGHT.radius}"/></clipPath>
</defs>`;

/** Everything that stands still. The page moves the person, the clouds and the light. */
export function observatoryScene(): string {
  const { width, depth, height } = HILL;
  return `
${night()}
<g transform="translate(${LEFT} ${TOP}) scale(${SCALE})">
  <g class="hill">${plate(width, depth, height, 58)}</g>
  ${onLeft(depth, height, '<text class="plate-text" x="70" y="22">YOUR MCP SERVER</text>')}
  ${place([26, 214, FLOOR], tree(0.85))}
  ${place([214, 22, FLOOR], tree(0.95))}
  ${place([BASE.x, BASE.y, FLOOR], observatory())}
  ${place([238, 96, FLOOR], tree(0.7))}
  ${place([215, 215, FLOOR], frontMark(0.44))}
  ${place(CAMP, `<g class="hill">${plate(CAMP_PLATE.width, CAMP_PLATE.depth, CAMP_PLATE.height, 34)}</g>`, onLeft(CAMP_PLATE.depth, CAMP_PLATE.height, '<text class="plate-text" x="40" y="11">AI CHAT</text>'))}
  ${place(TENT, tent())}
  ${place(inCamp(74, 128), lantern())}
  ${place(TABLE, chatTable())}
  ${place(inCamp(24, 124), tree(0.62))}
  <g class="walker" transform="translate(${SPOTS.chat.join(' ')})">${person()}</g>
</g>
${clouds()}
<ellipse class="light-in" cx="${SPOTS.lens[0]}" cy="${SPOTS.lens[1]}" rx="44" ry="44"/>`;
}
