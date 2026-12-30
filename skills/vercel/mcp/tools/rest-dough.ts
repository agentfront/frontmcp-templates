import { Tool, z } from '@frontmcp/sdk';

import { BakeryTool, dough, doughAnswer } from '../bakery-tool';

@Tool({
  name: 'rest_dough',
  title: 'Let the dough rest',
  description: 'Let the dough rest: cold in the fridge, or on the warm counter, where it rises.',
  inputSchema: { dough, place: z.enum(['fridge', 'counter']), minutes: z.number().int().min(1).max(2880) },
  outputSchema: doughAnswer,
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
})
export class RestDoughTool extends BakeryTool {
  async execute({ dough: text, place, minutes }: { dough: string; place: 'fridge' | 'counter'; minutes: number }) {
    return this.add(text, { do: 'rest', place, minutes });
  }
}
