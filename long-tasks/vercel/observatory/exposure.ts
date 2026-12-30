import { noiseFrom, randomFrom } from './random';
import { lightOf } from './sky';
import type { TargetId } from './targets';

export const EXPOSURES = 12;
/** Pixels on each side. */
export const SIZE = 224;

/** A dark sky is not 0, so the noise can go both ways. */
export const DARK = 86;
const BRIGHTEST = 218;
const NOISE = 56;

/** One exposure: the light of the target, under a lot of noise. Every pixel is a number from 0 to 255. */
export function expose(target: TargetId, seed: number): Uint8Array {
  const random = randomFrom(seed);
  const light = lightOf(target, SIZE);
  return Uint8Array.from(light, (share) => Math.min(255, Math.max(0, Math.round(DARK + share * (BRIGHTEST - DARK) + noiseFrom(random) * NOISE))));
}

/** The average of all exposures so far. The light stays, and the noise cancels itself out. */
export function addToStack(stack: Uint8Array | undefined, exposure: Uint8Array, count: number): Uint8Array {
  if (!stack) return exposure;
  return exposure.map((value, pixel) => Math.round(stack[pixel]! + (value - stack[pixel]!) / count));
}
