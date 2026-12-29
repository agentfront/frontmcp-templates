import { drone } from '@/art/farm';

export type Spot = readonly [number, number];
type Dot = Pick<DOMPoint, 'x' | 'y'>;

/** A newer question took over the drawing. */
export class Superseded extends Error {}

/** One telling of the story: where it is drawn, and whether it still is the newest. */
export interface Stage {
  scene: SVGSVGElement | null;
  isCurrent: () => boolean;
}

const prefersStillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (share: number) => share * share * (3 - 2 * share);
/** Half as strong, so a short trip never seems to jump. */
const soften = (share: number) => (share + ease(share)) / 2;

/** Draws one movement, frame by frame, and stops as soon as a newer question takes over. */
function animate({ isCurrent }: Stage, milliseconds: number, draw: (share: number) => void): Promise<void> {
  if (!isCurrent()) return Promise.reject(new Superseded());
  if (prefersStillness()) {
    draw(1);
    return Promise.resolve();
  }
  const startedAt = performance.now();
  return new Promise((resolve, reject) => {
    const step = (now: number) => {
      if (!isCurrent()) return reject(new Superseded());
      const share = Math.min(1, Math.max(0, (now - startedAt) / milliseconds));
      draw(share);
      if (share < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

export const wait = (stage: Stage, milliseconds: number) => animate(stage, milliseconds, () => undefined);

function draw({ scene }: Stage, element: 'path' | 'circle' | 'ellipse', className: string, layer = '.trails') {
  const drawn = document.createElementNS('http://www.w3.org/2000/svg', element);
  drawn.setAttribute('class', className);
  scene?.querySelector(layer)?.append(drawn);
  return drawn;
}

export function clearTrails({ scene }: Stage) {
  for (const layer of scene?.querySelectorAll('.trails, .routes') ?? []) layer.replaceChildren();
}

const SAMPLE_EVERY = 9;
const TILT = 9;

/** Flies the drone along a line. The trail grows behind it, and it leans the way it goes. */
async function flyAlong(stage: Stage, line: string, milliseconds: number, className: string, pace: (share: number) => number) {
  const mover = stage.scene?.querySelector<SVGGElement>('.drone');
  const trail = draw(stage, 'path', className) as SVGPathElement;
  trail.setAttribute('d', line);
  const length = trail.getTotalLength();
  const samples = Array.from({ length: Math.ceil(length / SAMPLE_EVERY) }, (_, index) => trail.getPointAtLength(index * SAMPLE_EVERY));
  let last: Dot = samples[0]!;
  await animate(stage, milliseconds, (share) => {
    const distance = pace(share) * length;
    const here = pointAt(samples, distance / SAMPLE_EVERY);
    const lean = Math.max(-1, Math.min(1, (here.x - last.x) / 14)) * TILT;
    last = here;
    mover?.setAttribute('transform', `translate(${here.x} ${here.y})`);
    mover?.querySelector('.tilt')?.setAttribute('transform', `rotate(${share < 1 ? lean : 0})`);
    const passed = samples.slice(0, Math.floor(distance / SAMPLE_EVERY) + 1);
    trail.setAttribute('d', `M${[...passed, here].map(({ x, y }) => `${x} ${y}`).join('L')}`);
  });
}

function pointAt(samples: Dot[], at: number): Dot {
  const from = samples[Math.min(samples.length - 1, Math.floor(at))]!;
  const to = samples[Math.min(samples.length - 1, Math.floor(at) + 1)]!;
  const share = at % 1;
  return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
}

/** Brings the drone back from wherever a newer question found it. */
export async function flyHome(stage: Stage, [homeX, homeY]: Spot) {
  const mover = stage.scene?.querySelector<SVGGElement>('.drone');
  const { e: fromX, f: fromY } = mover?.transform.baseVal.consolidate()?.matrix ?? { e: homeX, f: homeY };
  const distance = Math.hypot(homeX - fromX, homeY - fromY);
  if (distance < 1) return;
  await animate(stage, 160 + distance * 0.6, (share) => {
    const done = ease(share);
    mover?.setAttribute('transform', `translate(${fromX + (homeX - fromX) * done} ${fromY + (homeY - fromY) * done})`);
  });
}

export function carry({ scene }: Stage, load: 'script' | 'answer' | 'nothing') {
  scene?.querySelector<SVGGElement>('.drone')?.setAttribute('data-load', load);
}

/** The middle of a curve between two spots, bent to one side by a share of the distance. */
function bend([fromX, fromY]: Spot, [toX, toY]: Spot, amount: number): string {
  return `${(fromX + toX) / 2 + (toY - fromY) * amount} ${(fromY + toY) / 2 - (toX - fromX) * amount}`;
}

/** One call: out to a place, and back with its answer on another curve. */
export async function roundTrip(stage: Stage, [home, place]: [Spot, Spot], milliseconds: number, onArrival: () => void) {
  let hasArrived = false;
  carry(stage, 'nothing');
  const line = `M${home.join(' ')}Q${bend(home, place, 0.24)} ${place.join(' ')}Q${bend(place, home, 0.1)} ${home.join(' ')}`;
  await flyAlong(stage, line, milliseconds, 'trail', (share) => {
    if (share >= 0.5 && !hasArrived) {
      hasArrived = true;
      carry(stage, 'answer');
      onArrival();
    }
    return share < 0.5 ? soften(share * 2) / 2 : 0.5 + soften(share * 2 - 1) / 2;
  });
}

export async function fly(stage: Stage, from: Spot, to: Spot, milliseconds: number) {
  await flyAlong(stage, `M${from.join(' ')}Q${bend(from, to, from[1] > to[1] ? 0.16 : 0.08)} ${to.join(' ')}`, milliseconds, 'trail script', ease);
}

/** A call the server makes by itself: a spark runs along the ground, and leaves its line. */
export async function spark(stage: Stage, route: Spot[], milliseconds: number) {
  const routes = stage.scene?.querySelector('.routes .all') ?? draw(stage, 'path', 'route all', '.routes');
  const line = draw(stage, 'path', 'route', '.routes') as SVGPathElement;
  const dot = draw(stage, 'circle', 'spark', '.routes');
  const way = `M${route.map((spot) => spot.join(' ')).join('L')}`;
  line.setAttribute('d', way);
  dot.setAttribute('r', '6');
  const length = line.getTotalLength();
  await animate(stage, milliseconds, (share) => {
    const { x, y } = line.getPointAtLength(length * share);
    dot.setAttribute('cx', String(x));
    dot.setAttribute('cy', String(y));
    line.style.strokeDasharray = `${length * share} ${length}`;
  });
  // One path holds every finished line: many on top of each other would look rough
  routes.setAttribute('d', (routes.getAttribute('d') ?? '') + way);
  line.remove();
  dot.remove();
}

/** The server works: a ring spreads from it. */
export async function ping(stage: Stage, [x, y]: Spot, milliseconds: number) {
  const ring = draw(stage, 'ellipse', 'ping');
  ring.setAttribute('cx', String(x));
  ring.setAttribute('cy', String(y));
  await animate(stage, milliseconds, (share) => {
    ring.setAttribute('rx', String(24 + share * 78));
    ring.setAttribute('ry', String(12 + share * 39));
    ring.setAttribute('opacity', String(1 - share));
  });
  ring.remove();
}

export const droneDrawing = { __html: drone() };
