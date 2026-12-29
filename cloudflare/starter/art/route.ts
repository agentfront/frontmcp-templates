import { place, plate } from './iso';
import { house, parcel, shop, truck, warehouse } from './objects';

/** The route in the widget: one small island for each step, in a 640 by 176 drawing. */
export const ROUTE = { width: 640, height: 176 };
const CENTERS = [80, 240, 400, 560];
const MIDDLE = 104;

const buildings = [
  { draw: shop, width: 88, depth: 70, scale: 0.6 },
  { draw: warehouse, width: 104, depth: 84, scale: 0.52 },
  { draw: () => truck().replace('<g class="load"></g>', `<g class="load">${place([18, 7, 13], parcel())}</g>`), width: 84, depth: 34, scale: 0.72 },
  { draw: house, width: 80, depth: 70, scale: 0.62 },
];

/** The parcel beside the shop, the warehouse and the door. On the way it rides on the truck. */
const PARCEL_SPOTS = [
  [74, 122],
  [232, 124],
  [394, 104],
  [548, 124],
];

export function route(): string {
  const islands = buildings.map(({ draw, width, depth, scale }, step) => {
    const [left, top] = [-((width - depth) / 2) * scale, -((width + depth) / 4) * scale];
    return `<g class="island island-${step}" transform="translate(${CENTERS[step]} ${MIDDLE})">
      <ellipse class="ground" cx="0" cy="22" rx="66" ry="20"/>
      ${`<g transform="translate(0 -29)">${plate(66, 66, 8, 10)}</g>`}
      <g class="building" transform="translate(${left} ${top - 8}) scale(${scale})">${draw()}</g>
    </g>`;
  });
  const lanes = [0, 1, 2].map((step) => `<path class="lane lane-${step}" d="M${CENTERS[step]! + 72} ${MIDDLE + 4}H${CENTERS[step + 1]! - 72}"/>`);
  return `${lanes.join('')}${islands.join('')}<g class="parcel-at"><g transform="scale(.95)">${parcel()}</g></g>`;
}

export const routeCss = PARCEL_SPOTS.map(([x, y], step) => `[data-at="${step}"] .parcel-at { transform: translate(${x}px, ${y}px); }`).join('\n');
