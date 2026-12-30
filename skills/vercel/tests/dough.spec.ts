import { expect, it } from 'vitest';

import { isFull, unwrap, wrap } from '@/bakery/dough';

import { RECIPE } from './helpers/app';

const pack = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');

it('gives back the steps that went in', () => {
  expect(unwrap(wrap(RECIPE))).toEqual(RECIPE);
});

it.each([
  ['nothing', ''],
  ['words', 'a nice dough'],
  ['no steps', pack([])],
  ['no list', pack({ do: 'mix' })],
  ['a flour of gold', pack([{ do: 'mix', flour: 'gold', waterGrams: 540 }])],
  ['a step nobody knows', pack([{ do: 'freeze' }])],
  ['one field more', pack([{ do: 'fold', times: 1, note: '<script>' }])],
  ['text for a number', pack([{ do: 'fold', times: '1' }])],
  ['a hundred folds', pack([{ do: 'fold', times: 100 }])],
  ['half a gram', pack([{ do: 'mix', flour: 'wheat', waterGrams: 540.5 }])],
  ['41 steps', pack(Array(41).fill({ do: 'fold', times: 1 }))],
  ['a very deep list', Buffer.from('['.repeat(5_000)).toString('base64url')],
])('takes no dough made of %s', (_name, text) => {
  expect(unwrap(text)).toBeUndefined();
});

it('is full after 40 steps', () => {
  expect(isFull(Array(40).fill(RECIPE[1]))).toBe(true);
  expect(isFull(RECIPE)).toBe(false);
});
