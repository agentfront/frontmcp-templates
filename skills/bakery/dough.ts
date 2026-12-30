import { z } from '@frontmcp/sdk';

import { lookAt, type Step } from './kitchen';

const MOST_STEPS = 40;

const step = z.discriminatedUnion('do', [
  z.strictObject({ do: z.literal('mix'), flour: z.enum(['wheat', 'rye']), waterGrams: z.number().int().min(100).max(2000) }),
  z.strictObject({ do: z.literal('fold'), times: z.number().int().min(1).max(10) }),
  z.strictObject({ do: z.literal('rest'), place: z.enum(['fridge', 'counter']), minutes: z.number().int().min(1).max(2880) }),
]);
const steps = z.array(step).min(1).max(MOST_STEPS);

/** The whole dough is in this text, so the server has nothing to remember. Nothing in it is a secret. */
export const wrap = (dough: Step[]): string => Buffer.from(JSON.stringify(dough)).toString('base64url');

/** Undefined when the text is no dough of ours. */
export function unwrap(text: string): Step[] | undefined {
  try {
    return steps.safeParse(JSON.parse(Buffer.from(text, 'base64url').toString())).data;
  } catch {
    return undefined;
  }
}

export const isFull = (dough: Step[]) => dough.length >= MOST_STEPS;
export const answerWith = (dough: Step[]) => ({ summary: `The dough: ${lookAt(dough)}.`, dough: wrap(dough) });
