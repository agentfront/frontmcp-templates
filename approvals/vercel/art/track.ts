import { project, type Point } from './iso';

/** A place on the ground, and the way a train looks there. 0 runs along `x`, -90 degrees runs against `y`. */
export interface Pose {
  x: number;
  y: number;
  angle: number;
}

interface Piece {
  length: number;
  at: (distance: number) => Pose;
}

/** Straight and curved pieces, one after the other. */
export class Track {
  private readonly pieces: Piece[] = [];
  length = 0;

  private end: Pose;

  constructor(start: Pose) {
    this.end = start;
  }

  straight(length: number): this {
    const { x, y, angle } = this.end;
    return this.add({ length, at: (distance) => ({ x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance, angle }) });
  }

  /** A quarter of a circle: 1 turns right, -1 turns left. */
  turn(radius: number, side: 1 | -1): this {
    const { x, y, angle } = this.end;
    const [middleX, middleY] = [x - Math.sin(angle) * radius * side, y + Math.cos(angle) * radius * side];
    const at = (distance: number) => {
      const turned = angle + (distance / radius) * side;
      return { x: middleX + Math.sin(turned) * radius * side, y: middleY - Math.cos(turned) * radius * side, angle: turned };
    };
    return this.add({ length: (radius * Math.PI) / 2, at });
  }

  at(distance: number): Pose {
    let left = distance;
    for (const piece of this.pieces) {
      if (left <= piece.length) return piece.at(left);
      left -= piece.length;
    }
    return this.pieces.at(-1)!.at(this.pieces.at(-1)!.length + left);
  }

  private add(piece: Piece): this {
    this.pieces.push(piece);
    this.length += piece.length;
    this.end = piece.at(piece.length);
    return this;
  }
}

const GAUGE = 8;
const SLEEPER = 12;

const beside = ({ x, y, angle }: Pose, side: number): Point => [x - Math.sin(angle) * side, y + Math.cos(angle) * side];
const line = (points: Point[]) => `M${points.map((point) => project(point).join(' ')).join('L')}`;

/** The two rails and the sleepers under them, from one distance to another. */
export function rails(track: Track, from: number, to: number): string {
  const poses = (step: number) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, index) => track.at(from + index * step));
  const sleepers = poses(SLEEPER).map((pose) => line([beside(pose, -SLEEPER), beside(pose, SLEEPER)]));
  const along = [...poses(5), track.at(to)];
  const sides = [-GAUGE, GAUGE].map((side) => line(along.map((pose) => beside(pose, side))));
  return `<path class="sleepers" d="${sleepers.join('')}"/><path class="rail" d="${sides.join('')}"/>`;
}
