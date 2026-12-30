import { expect, it } from 'vitest';

import type { Step } from '@/bakery/kitchen';
import { connectInProcess } from '@/lib/server-tools';
import { askOnce, countDifferent } from '@/measure/ask';

import { RECIPE } from './helpers/app';
import { bakerModel } from './helpers/model';

const QUESTION = 'Bake a batch of croissants for me, please.';
const GUESS: Step[] = [{ do: 'mix', flour: 'wheat', waterGrams: 550 }, { do: 'fold', times: 3 }];

it('writes down what a model did, and gives it the recipe only on one side', async () => {
  const client = await connectInProcess();
  const [guess, recipe] = [bakerModel(GUESS, 200, 18), bakerModel(RECIPE, 170, 18)];
  const without = await askOnce(guess, client, QUESTION, false);
  const withRecipe = await askOnce(recipe, client, QUESTION, true);

  expect(without).toMatchObject({ opened: [], calls: ['mix_dough(wheat, 550)', 'fold_dough(3)', 'bake(200, 18)'], baked: { steps: GUESS, dialCelsius: 200, minutes: 18 }, says: 'Here you are.' });
  expect(withRecipe.opened).toEqual(['bake-croissants/SKILL.md']);
  expect(withRecipe.baked).toEqual({ steps: RECIPE, dialCelsius: 170, minutes: 18 });
  expect(countDifferent([without, withRecipe, withRecipe])).toBe(2);

  const first = (model: typeof guess) => JSON.stringify(model.doGenerateCalls[0]);
  expect(first(recipe)).toContain('open_recipe');
  expect(first(recipe)).toContain('This server has 2 skills');
  expect(first(guess)).not.toMatch(/recipe|skill/i);
});
