import type { Baked, Baking, Step } from '@/bakery/kitchen';

import { callTool, resultOf } from './call-tool';
import { textOf } from './tool-info';

export interface Answer<Data> {
  data: Data;
  milliseconds: number;
}

interface DoughAnswer {
  summary: string;
  dough: string;
}

/** The server said no, or it said nothing at all. */
export class NoAnswer extends Error {}

async function ask<Data>(name: string, input: Record<string, unknown>): Promise<Answer<Data>> {
  const { call, milliseconds = 0 } = await callTool({ name }, input);
  const result = resultOf(call);
  if (!result || result.isError) throw new NoAnswer(call.errorText ?? textOf(result));
  return { data: result.structuredContent as Data, milliseconds };
}

/** The tool call that a step of a baker is. */
export function toCall(step: Step, dough?: string): { name: string; input: Record<string, unknown> } {
  switch (step.do) {
    case 'mix':
      return { name: 'mix_dough', input: { flour: step.flour, waterGrams: step.waterGrams } };
    case 'fold':
      return { name: 'fold_dough', input: { dough, times: step.times } };
    case 'rest':
      return { name: 'rest_dough', input: { dough, place: step.place, minutes: step.minutes } };
  }
}

export function makeStep(step: Step, dough?: string): Promise<Answer<DoughAnswer>> {
  const { name, input } = toCall(step, dough);
  return ask(name, input);
}

export async function bakeDough(dough: string, { dialCelsius, minutes }: Baking): Promise<Answer<{ summary: string; baked: Baked }>> {
  const answer = await ask<{ summary: string; baked: Baked }>('bake', { dough, dialCelsius, minutes });
  if (!isBaked(answer.data.baked)) throw new NoAnswer('This is no bread that the page can draw.');
  return answer;
}

export const openRecipe = (recipe: string, page: string): Promise<Answer<{ text: string }>> => ask('open_recipe', { recipe, page });

const NUMBERS = ['brown', 'height', 'layers', 'butterLost', 'cracks'] as const;

/** The page draws an answer only when it has the numbers and the words that the kitchen knows. */
export const isBaked = (value: Baked): boolean =>
  ['croissants', 'loaf'].includes(value.kind) && ['pale', 'golden', 'dark', 'burned'].includes(value.crust) && NUMBERS.every((name) => Number.isFinite(value[name]));
