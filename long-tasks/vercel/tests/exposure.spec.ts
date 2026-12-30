import { inflateSync } from 'node:zlib';

import { expect, it } from 'vitest';

import { develop } from '@/observatory/develop';
import { addToStack, DARK, expose, EXPOSURES, SIZE } from '@/observatory/exposure';
import { TARGET_IDS } from '@/observatory/targets';

/** How much the pixels of a dark corner differ. */
function noiseOf(picture: Uint8Array): number {
  const corner = Array.from({ length: 900 }, (_, index) => picture[Math.floor(index / 30) * SIZE + (index % 30)]!);
  const middle = corner.reduce((total, value) => total + value, 0) / corner.length;
  return Math.sqrt(corner.reduce((total, value) => total + (value - middle) ** 2, 0) / corner.length);
}

it('loses noise with the square root of the number of exposures, and keeps the light', () => {
  let stack: Uint8Array | undefined;
  const noise: number[] = [];
  for (let number = 1; number <= EXPOSURES; number++) {
    stack = addToStack(stack, expose('sombrero', 100 + number), number);
    noise.push(noiseOf(stack));
  }
  expect(noise[0]! / noise[3]!).toBeCloseTo(2, 0);
  expect(noise[0]! / noise[11]!).toBeGreaterThan(3);
  expect(noise[0]! / noise[11]!).toBeLessThan(3.8);
  const middle = stack![(SIZE / 2) * SIZE + SIZE / 2]!;
  expect(middle).toBeGreaterThan(DARK + 80);
});

it('computes the same exposure again for the same seed, so a step can run twice', () => {
  expect(expose('ring', 7)).toEqual(expose('ring', 7));
  expect(expose('ring', 7)).not.toEqual(expose('ring', 8));
});

it.each(TARGET_IDS)('develops a PNG of the %s that a browser can read', (target) => {
  const png = develop(target, expose(target, 1));
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([SIZE, SIZE]);
  const start = png.indexOf('IDAT') + 4;
  expect(inflateSync(png.subarray(start, start + png.readUInt32BE(start - 8)))).toHaveLength((SIZE + 1) * SIZE);
  expect(png.length).toBeLessThan(70_000);
});
