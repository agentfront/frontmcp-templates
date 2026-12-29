import { drone } from '@/art/farm';

export type Spot = readonly [number, number];

export const prefersStillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const arc = ([fromX, fromY]: Spot, [toX, toY]: Spot) => `M${fromX} ${fromY}Q${(fromX + toX) / 2} ${Math.min(fromY, toY) - 40} ${toX} ${toY}`;

/** One smooth line through every spot. */
function round(spots: Spot[]): string {
  const at = (index: number) => spots[Math.min(spots.length - 1, Math.max(0, index))]!;
  const lean = (index: number, axis: 0 | 1) => (at(index + 1)[axis] - at(index - 1)[axis]) / 6;
  const bends = spots.slice(1).map(([x, y], index) => {
    const [fromX, fromY] = at(index);
    return `C${fromX + lean(index, 0)} ${fromY + lean(index, 1)} ${x - lean(index + 1, 0)} ${y - lean(index + 1, 1)} ${x} ${y}`;
  });
  return `M${spots[0]!.join(' ')}${bends.join('')}`;
}

export function clearTrails(scene: SVGSVGElement | null) {
  scene?.querySelector('.trails')?.replaceChildren();
}

interface Flight {
  spots: Spot[];
  milliseconds: number;
  /** A script's round is one solid line. A single call is a dotted one. */
  isScript?: boolean;
  /** Tells which share of the way is done. */
  onMove?: (share: number) => void;
}

/** Flies the drone past the spots, and leaves a trail behind it. */
export function fly(scene: SVGSVGElement | null, { spots, milliseconds, isScript, onMove }: Flight): Promise<void> {
  const mover = scene?.querySelector<SVGGElement>('.drone');
  const trails = scene?.querySelector('.trails');
  if (!mover || !trails) return Promise.resolve();
  const trail = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  trail.setAttribute('class', isScript ? 'trail script' : 'trail');
  trail.setAttribute('d', spots.length === 2 ? arc(spots[0]!, spots[1]!) : round(spots));
  trails.append(trail);
  const length = trail.getTotalLength();
  const put = (share: number) => {
    const { x, y } = trail.getPointAtLength(length * share);
    mover.setAttribute('transform', `translate(${x} ${y})`);
    if (isScript) trail.style.strokeDasharray = `${length * share} ${length}`;
    onMove?.(share);
  };
  if (prefersStillness()) {
    put(1);
    return Promise.resolve();
  }

  const startedAt = performance.now();
  return new Promise((resolve) => {
    const step = (now: number) => {
      const share = Math.min(1, Math.max(0, (now - startedAt) / milliseconds));
      put(share * share * (3 - 2 * share));
      if (share < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

export const droneDrawing = { __html: drone() };
