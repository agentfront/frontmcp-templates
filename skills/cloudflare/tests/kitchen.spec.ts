import { readFileSync } from 'node:fs';

import { expect, it } from 'vitest';

import { bake, lookAt, type Step } from '@/bakery/kitchen';

import { RECIPE } from './helpers/app';

const mix = (flour: 'wheat' | 'rye', waterGrams: number): Step => ({ do: 'mix', flour, waterGrams });
const rise = (minutes: number): Step => ({ do: 'rest', place: 'counter', minutes });

it('bakes golden croissants with 27 layers from the steps of the recipe', () => {
  expect(bake(RECIPE, { dialCelsius: 170, minutes: 18 })).toMatchObject({ kind: 'croissants', crust: 'golden', height: 1, layers: 27, butterLost: 0, cracks: 0 });
  expect(lookAt(RECIPE)).toBe('27 layers, the butter is soft, 90 minutes risen');
});

it.each([
  ['a light crust', 160, 17, 0.4],
  ['the usual', 170, 18, 0.5],
  ['a dark crust', 180, 20, 0.62],
])('bakes %s as the page about the oven says', (_name, dialCelsius, minutes, brown) => {
  expect(bake(RECIPE, { dialCelsius, minutes }).brown).toBeCloseTo(brown, 1);
});

it('bakes both loaves golden, the rye bread and the white bread of the guide', () => {
  expect(bake([mix('rye', 780), rise(120)], { dialCelsius: 205, minutes: 45 })).toMatchObject({ kind: 'loaf', crust: 'golden', height: 1, cracks: 0 });
  expect(bake([mix('wheat', 540), rise(120)], { dialCelsius: 195, minutes: 48 })).toMatchObject({ kind: 'loaf', crust: 'golden', height: 1, cracks: 0 });
});

it('goes wrong as a real dough does', () => {
  expect(bake([mix('wheat', 540), { do: 'fold', times: 3 }, rise(90)], { dialCelsius: 170, minutes: 18 }).butterLost).toBe(1);
  expect(bake(RECIPE, { dialCelsius: 230, minutes: 18 }).crust).toBe('burned');
  expect(bake([mix('wheat', 450)], { dialCelsius: 170, minutes: 18 }).cracks).toBe(1);
  expect(bake(RECIPE.slice(0, -1), { dialCelsius: 170, minutes: 18 }).height).toBeLessThan(0.45);
});

it('never knows if a recipe was read: it uses no other file, and only gets steps', () => {
  expect(readFileSync('bakery/kitchen.ts', 'utf8')).not.toMatch(/\bimport\b|require\(/);
});
