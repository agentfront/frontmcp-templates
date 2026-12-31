import type { Point } from './iso';

/** A place on the water, and where a ship looks there. 0 runs along `x`, 90 degrees along `y`. */
export interface Pose {
  x: number;
  y: number;
  angle: number;
}

const STEP = 2;
const SAMPLES = 40;

/** A soft curve through some places, measured, so a ship can keep one speed on it. */
export class Course {
  private readonly places: [number, number][] = [];
  readonly length: number;

  constructor(points: Point[]) {
    const dense = curveThrough(points);
    let toNext = 0;
    this.places.push(dense[0]!);
    for (const [index, [x, y]] of dense.slice(1).entries()) {
      const [fromX, fromY] = dense[index]!;
      const distance = Math.hypot(x - fromX, y - fromY);
      for (let at = STEP - toNext; at <= distance; at += STEP) {
        const share = at / distance;
        this.places.push([fromX + (x - fromX) * share, fromY + (y - fromY) * share]);
      }
      toNext = (toNext + distance) % STEP;
    }
    this.length = (this.places.length - 1) * STEP;
  }

  at(distance: number): Pose {
    const place = Math.max(0, Math.min(this.places.length - 1.001, distance / STEP));
    const index = Math.floor(place);
    const [from, to] = [this.places[index]!, this.places[index + 1]!];
    const share = place - index;
    return { x: from[0] + (to[0] - from[0]) * share, y: from[1] + (to[1] - from[1]) * share, angle: this.angleAt(distance) };
  }

  /** Looks a little ahead and back, so the ship turns softly. */
  private angleAt(distance: number): number {
    const reach = 14 / STEP;
    const index = Math.round(distance / STEP);
    const at = (place: number) => this.places[Math.max(0, Math.min(this.places.length - 1, place))]!;
    const [[fromX, fromY], [toX, toY]] = [at(index - reach), at(index + reach)];
    return Math.atan2(toY - fromY, toX - fromX);
  }
}

/** A Catmull-Rom curve: it goes through every point. */
function curveThrough(points: Point[]): [number, number][] {
  const at = (index: number) => points[Math.max(0, Math.min(points.length - 1, index))]!;
  const mix = (before: number, from: number, to: number, after: number, share: number) =>
    0.5 * (2 * from + (to - before) * share + (2 * before - 5 * from + 4 * to - after) * share ** 2 + (3 * from - before - 3 * to + after) * share ** 3);
  const curve = points.slice(1).flatMap((_, index) =>
    Array.from({ length: SAMPLES }, (_unused, sample): [number, number] => {
      const [before, from, to, after] = [at(index - 1), at(index), at(index + 1), at(index + 2)];
      const share = sample / SAMPLES;
      return [mix(before[0], from[0], to[0], after[0], share), mix(before[1], from[1], to[1], after[1], share)];
    }),
  );
  const [lastX, lastY] = points.at(-1)!;
  return [...curve, [lastX, lastY]];
}
