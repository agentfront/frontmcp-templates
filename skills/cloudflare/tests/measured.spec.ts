import { expect, it } from 'vitest';

import { unwrap, wrap } from '@/bakery/dough';
import { bake } from '@/bakery/kitchen';
import { countWays, measured } from '@/bakery/measured';

it('has chats from both sides for the first question, and only steps that the server takes', () => {
  const [first] = measured.chats;
  const same = measured.chats.filter(({ question, model }) => question === first!.question && model === first!.model);
  expect(new Set(same.map(({ withRecipe }) => withRecipe))).toEqual(new Set([true, false]));
  for (const { steps, date, dialCelsius, minutes, withRecipe, opened } of measured.chats) {
    expect(unwrap(wrap(steps))).toEqual(steps);
    expect(date).toMatch(/^\d{4}-\d\d-\d\d$/);
    expect(bake(steps, { dialCelsius, minutes }).brown).toBeGreaterThan(0);
    if (!withRecipe) expect(opened).toEqual([]);
  }
});

it('is marked as a small sample while it is one', () => {
  if (measured.chats.length < 20) expect(measured.isSample).toBe(true);
});

it('counts different ways, and not different chats', () => {
  const [first, second] = measured.chats;
  expect(countWays([first!, { ...first!, costUsd: 1 }])).toBe(1);
  expect(countWays([first!, second!])).toBe(2);
});
