import { box, onLeft, place, plate, project, shape, type Point } from '@/art/iso';
import { house, parcel, person, pin, server, shop, tree, truck, warehouse } from '@/art/objects';

/** The drawing's size, and where the town's back corner is in it. */
export const TOWN = { width: 1360, height: 800 };
const GROUND = 16;
const ROAD = { from: 172, to: 224 };

/** Where the parcel, the truck and the pin are at each step: ordered, packed, shipped, delivered. */
const PARCEL: Point[] = [[104, 122], [166, 124], [270, 190, 13], [462, 128]];
const TRUCK_X = [246, 246, 330, 436];
const STOPS = [72, 200, 372, 482];
const PIN: Point[] = [[113, 131, 26], [175, 133, 26], [372, 200, 52], [471, 137, 26]];

const SERVER_TOP: [number, number] = [1180, 176];
const QUESTION: [number, number] = [580, 330];

const toScreen = ([x, y, z = 0]: Point): [number, number] => {
  const [left, top] = project([x, y, z + GROUND]);
  return [left + 760, top + 300];
};

/** Places of the labels on the page, as shares of the drawing. */
export const LABELS = {
  pins: PIN.map((point) => toShare(toScreen([point[0], point[1], (point[2] ?? 0) + 54]))),
  question: toShare([548, 322]),
  tool: toShare([1180, 96]),
};

function toShare([left, top]: [number, number]) {
  return { left: `${((left / TOWN.width) * 100).toFixed(2)}%`, top: `${((top / TOWN.height) * 100).toFixed(2)}%` };
}

const translate = (point: Point) => `translate(${project(point).join('px, ')}px)`;

/** The moving parts, as CSS for each step. The page sets `data-at` to the step the story has reached. */
export const townCss = [0, 1, 2, 3]
  .map((step) => {
    const at = `.town[data-at="${step}"]`;
    return [
      `${at} .parcel-at { transform: ${translate(PARCEL[step]!)}; }`,
      `${at} .truck-at { transform: ${translate([TRUCK_X[step]! - 246, 0])}; }`,
      `${at} .pin-at { transform: ${translate(PIN[step]!)}; }`,
      `${at} .way { stroke-dashoffset: ${100 - (100 * (STOPS[step]! - STOPS[0]!)) / (STOPS[3]! - STOPS[0]!)}; }`,
    ].join('\n');
  })
  .join('\n');


function arc([fromX, fromY]: [number, number], [toX, toY]: [number, number]): string {
  const [middleX, middleY] = [(fromX + toX) / 2, Math.min(fromY, toY) - Math.abs(toX - fromX) * 0.22];
  return `M${fromX} ${fromY}Q${middleX} ${middleY} ${toX} ${toY}`;
}

/** The way of the answer: from the server to the parcel, for each step. */
export const ANSWER_ARCS = PIN.map((point) => arc(SERVER_TOP, toScreen(point)));

export function town(): string {
  const [first, last] = [STOPS[0]!, STOPS[3]!];
  const road = [
    shape('road', [0, ROAD.from], [560, ROAD.from], [560, ROAD.to], [0, ROAD.to]),
    `<path class="way-bed" d="M${project([first, 198]).join(' ')}L${project([last, 198]).join(' ')}"/>`,
    `<path class="way" pathLength="100" d="M${project([first, 198]).join(' ')}L${project([last, 198]).join(' ')}"/>`,
    ...STOPS.map((x, step) => place([x, 198], `<ellipse class="stop stop-${step}" rx="13" ry="6.5"/>`)),
  ];
  const tools = [
    place([14, 134, 18], `<g class="tool-block">${box(22, 22, 18, 'teal')}</g>`),
    place([44, 134, 18], box(22, 22, 12)),
  ];

  return `
<defs>
  <linearGradient id="art-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="stop-blue"/><stop offset="1" class="stop-teal"/></linearGradient>
  <linearGradient id="art-mark" x1="0" y1="0" x2="1" y2="1"><stop offset=".2" class="stop-teal"/><stop offset="1" class="stop-blue"/></linearGradient>
  <radialGradient id="art-glow"><stop offset="0" class="stop-teal" stop-opacity=".5"/><stop offset="1" class="stop-teal" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-pool"><stop offset="0" class="stop-teal" stop-opacity=".2"/><stop offset="1" class="stop-teal" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-pool-blue"><stop offset="0" class="stop-blue" stop-opacity=".16"/><stop offset="1" class="stop-blue" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-pool-violet"><stop offset="0" class="stop-violet" stop-opacity=".14"/><stop offset="1" class="stop-violet" stop-opacity="0"/></radialGradient>
  <radialGradient id="art-shadow"><stop offset="0" class="stop-line" stop-opacity=".95"/><stop offset=".6" class="stop-line" stop-opacity=".45"/><stop offset="1" class="stop-line" stop-opacity="0"/></radialGradient>
  <pattern id="art-grid" width="56" height="28" patternUnits="userSpaceOnUse" x="4" y="6"><path class="gridline" d="M0 14L28 0L56 14L28 28Z"/></pattern>
  <radialGradient id="art-fade" cx=".54" cy=".5" r=".46"><stop offset=".25" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>
  <mask id="art-grid-mask"><rect width="1360" height="800" fill="url(#art-fade)"/></mask>
</defs>
<rect width="1360" height="800" fill="url(#art-grid)" mask="url(#art-grid-mask)"/>
<ellipse cx="900" cy="480" rx="520" ry="330" fill="url(#art-pool)"/>
<ellipse cx="560" cy="610" rx="330" ry="210" fill="url(#art-pool-violet)"/>
<ellipse cx="1180" cy="250" rx="320" ry="230" fill="url(#art-pool-blue)"/>
<ellipse class="floor" cx="880" cy="650" rx="430" ry="120" fill="url(#art-shadow)"/>
<ellipse class="floor" cx="1180" cy="400" rx="190" ry="52" fill="url(#art-shadow)"/>
<g transform="translate(760 300)">
  ${plate(560, 300, GROUND, 26)}
  <text class="plate" transform="matrix(1 .5 0 1 -300 150)" x="34" y="13">YOUR SHOP</text>
  <g transform="translate(0 -${GROUND})">
    ${road.join('')}
    ${place([330, 34], tree(1.05))}
    ${place([36, 34], tree(0.8))}
    ${place([392, 60], tree(0.85))}
    ${place([34, 42], `<g class="spot spot-0">${shop()}</g>`)}
    ${place([336, 96], tree(0.9))}
    ${place([156, 28], `<g class="spot spot-1">${warehouse()}</g>`)}
    ${place([530, 40], tree(0.8))}
    ${place([428, 42], `<g class="spot spot-3">${house()}</g>`)}
    <g class="parcel-at"><g class="hop">${parcel()}</g></g>
    <g class="truck-at">${place([246, 182], truck().replace('<g class="load"></g>', `<g class="load">${place([18, 7, 13], parcel())}</g>`))}</g>
    ${place([540, 262], tree(0.95))}
    ${place([170, 268], tree(0.75))}
    ${place([60, 262], `<g class="asker">${person()}</g>`)}
  </g>
</g>
<g transform="translate(1180 190)">
  ${box(170, 170, 18)}
  ${onLeft(170, 18, '<text class="plate" x="20" y="13">YOUR MCP SERVER</text>')}
  ${place([25, 8, 18], `<g class="machine">${server()}</g>`)}
  ${tools.join('')}
</g>
<path class="arc question-arc" d="${arc(QUESTION, SERVER_TOP)}"/>
<path class="arc answer-arc" d="${ANSWER_ARCS[2]}"/>
<g class="mover ask"><circle class="halo" r="15"/><circle class="dot" r="6.5"/></g>
<g class="mover reply"><circle class="halo" r="15"/><circle class="dot" r="6.5"/></g>
<g transform="translate(760 ${300 - GROUND})"><g class="pin-at"><ellipse class="cast" rx="9" ry="4.5"/><g class="bob">${pin()}</g></g></g>
<circle class="mote" cx="700" cy="180" r="3"/><circle class="mote blue" cx="980" cy="120" r="2.5"/><circle class="mote violet" cx="640" cy="690" r="3"/><circle class="mote" cx="1290" cy="560" r="2.5"/><circle class="mote violet" cx="1320" cy="130" r="2"/>`;
}

/** The road, the moving parts and the light of the town. */
export const townBaseCss = `
.town .road { fill: var(--art-bg-2); }
.town .way-bed { fill: none; stroke: var(--art-panel); stroke-width: 5; stroke-linecap: round; }
.town .way { fill: none; stroke: var(--art-teal); stroke-width: 5; stroke-dasharray: 100; stroke-linecap: round; transition: stroke-dashoffset 700ms ease-in-out; }
.town .stop { fill: var(--art-panel); stroke: var(--art-line); stroke-width: 2; transition: fill 300ms, stroke 300ms; }
.town .plate { fill: var(--art-muted); font: 600 11px var(--font-mono); letter-spacing: 2px; }
.town .gridline { fill: none; stroke: var(--art-grid); stroke-width: 1.5; }
.town .floor { mix-blend-mode: multiply; }
.stop-violet { stop-color: var(--art-violet); }
.stop-line { stop-color: var(--art-line); }

.town:is([data-at='0'], [data-at='1'], [data-at='2'], [data-at='3']) .stop-0,
.town:is([data-at='1'], [data-at='2'], [data-at='3']) .stop-1,
.town:is([data-at='2'], [data-at='3']) .stop-2,
.town[data-at='3'] .stop-3 { fill: var(--art-teal); stroke: var(--art-panel); }

.town .parcel-at { transition: transform 600ms cubic-bezier(0.4, 0, 0.2, 1), opacity 120ms linear; }
.town .truck-at { transition: transform 900ms cubic-bezier(0.45, 0, 0.2, 1) 350ms; }
.town .pin-at { transition: transform 700ms cubic-bezier(0.4, 0, 0.2, 1); }
.town .load { opacity: 0; transition: opacity 80ms linear; }
.town[data-at='2'] .load { opacity: 1; }
.town[data-at='2'] .parcel-at { opacity: 0; }

.town .arc { fill: none; stroke: var(--art-teal); stroke-width: 2.4; stroke-linecap: round; stroke-dasharray: 1 8; opacity: 0.6; }
.town .answer-arc { transition: d 700ms cubic-bezier(0.4, 0, 0.2, 1); }
.town .mover { opacity: 0; }
.town .halo { fill: var(--art-teal); opacity: 0.22; }
.town .dot { fill: var(--art-teal); stroke: var(--art-panel); stroke-width: 2; }
.town .mote { fill: var(--art-teal); opacity: 0.8; }
.town .mote.blue { fill: var(--art-blue); }
.town .mote.violet { fill: var(--art-violet); }
`;
