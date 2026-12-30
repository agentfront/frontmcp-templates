import { randomFrom } from './random';
import { TARGET_IDS, TARGETS, type TargetId } from './targets';

const bell = (distance: number, width: number) => Math.exp(-((distance / width) ** 2));

/** How bright each target is at a place of the picture. The middle is 0, and the edges are -1 and 1. */
const LIGHT: Record<TargetId, (x: number, y: number) => number> = {
  whirlpool(x, y) {
    const [across, down] = [x + 0.08, (y - 0.12) * 1.12];
    const radius = Math.hypot(across, down) + 0.001;
    const turn = 2 * Math.atan2(down, across) + 5.6 * Math.log(radius);
    const arms = (0.5 + 0.5 * Math.cos(turn)) ** 2.6;
    const knots = 0.72 + 0.28 * Math.sin(23 * x + 9 * y) * Math.sin(21 * y - 8 * x);
    const disk = Math.exp(-radius / 0.62) * bell(radius, 1.0);
    const companion = 0.95 * bell(Math.hypot(x - 0.47, y + 0.66), 0.085) + 0.32 * bell(Math.hypot(x - 0.47, y + 0.66), 0.21);
    return 1.05 * bell(radius, 0.085) + disk * (0.16 + 1.1 * arms * knots) + companion;
  },
  sombrero(x, y) {
    const [across, down] = [x * 0.985 + y * 0.17, y * 0.985 - x * 0.17];
    const bulge = 1.25 * Math.exp(-3.1 * Math.hypot(across / 0.72, down / 0.46));
    const disk = 0.75 * bell(across, 0.72) * bell(down - 0.05, 0.075);
    const dust = 1 - 0.86 * bell(across, 0.8) * bell(down - 0.085 + 0.05 * across ** 2, 0.032);
    return (bulge + disk) * dust;
  },
  ring(x, y) {
    const [across, down] = [x * 0.82 + y * 0.57, (y * 0.82 - x * 0.57) * 1.26];
    const radius = Math.hypot(across, down);
    const threads = 0.9 + 0.07 * Math.sin(5 * Math.atan2(down, across) + 17 * radius) + 0.05 * Math.sin(13 * Math.atan2(down, across) - 21 * radius);
    return 0.86 * bell(radius - 0.47, 0.135) * threads + 0.3 * bell(radius, 0.42) + 0.13 * bell(radius, 0.85) + 0.8 * bell(Math.hypot(x, y), 0.022);
  },
};

function starsOf(target: TargetId): { x: number; y: number; light: number; width: number }[] {
  const random = randomFrom(TARGET_IDS.indexOf(target) + 7);
  return Array.from({ length: TARGETS[target].stars }, () => {
    const size = random() ** 3;
    return { x: random() * 2 - 1, y: random() * 2 - 1, light: 0.25 + size * 0.75, width: 0.011 + size * 0.011 };
  });
}

/** The light that really arrives from a target, from 0 to 1 for every pixel. */
export function lightOf(target: TargetId, size: number): Float64Array {
  const light = new Float64Array(size * size);
  const stars = starsOf(target);
  for (let pixel = 0; pixel < light.length; pixel++) {
    const [x, y] = [((pixel % size) * 2) / size - 1, (Math.floor(pixel / size) * 2) / size - 1];
    let total = LIGHT[target](x, y);
    for (const star of stars) {
      if (Math.abs(star.x - x) < 0.08 && Math.abs(star.y - y) < 0.08) total += star.light * bell(Math.hypot(star.x - x, star.y - y), star.width);
    }
    light[pixel] = Math.min(1, total);
  }
  return light;
}
