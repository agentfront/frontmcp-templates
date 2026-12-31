import { expect, it } from 'vitest';

import { bakery } from '@/art/bakery';
import { describe, drawBaked } from '@/art/baked';
import { oldBook } from '@/art/old-book';
import { bake, type Step } from '@/bakery/kitchen';
import { isBaked } from '@/lib/kitchen';

import { RECIPE } from './helpers/app';

const random = (most: number) => Math.floor(Math.random() * most);

/** Any dough that the server takes. */
const anyDough = (): Step[] => [
  { do: 'mix', flour: random(2) ? 'rye' : 'wheat', waterGrams: 100 + random(1_900) },
  ...Array.from({ length: random(20) }, (): Step => (random(2) ? { do: 'fold', times: 1 + random(10) } : { do: 'rest', place: random(2) ? 'fridge' : 'counter', minutes: 1 + random(2_880) })),
];

it('draws every bread the kitchen can bake, without a broken number', () => {
  for (let tries = 0; tries < 500; tries++) {
    const baked = bake(anyDough(), { dialCelsius: 50 + random(251), minutes: 1 + random(180) });
    expect(isBaked(baked)).toBe(true);
    expect(drawBaked(baked, 'test')).not.toMatch(/NaN|undefined|Infinity|null/);
  }
});

it('says what it draws to a screen reader', () => {
  const baked = bake(RECIPE, { dialCelsius: 170, minutes: 18 });
  expect(describe(baked)).toBe('golden croissants, light and high, 27 layers');
  expect(drawBaked(baked, 'test')).toContain('aria-label="golden croissants, light and high, 27 layers"');
});

it('does not draw an answer that is not from the kitchen', () => {
  const baked = bake(RECIPE, { dialCelsius: 170, minutes: 18 });
  expect(isBaked({ ...baked, crust: '"><script>' as never })).toBe(false);
  expect(isBaked({ ...baked, layers: '27' as never })).toBe(false);
  expect(isBaked({ ...baked, brown: Number.NaN })).toBe(false);
});

it('draws the scenes without a broken number', () => {
  expect(bakery() + oldBook()).not.toMatch(/NaN|undefined|Infinity/);
});
