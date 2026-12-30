import { Tool, z } from '@frontmcp/sdk';

import { BakeryTool, dough, doughAnswer } from '../bakery-tool';

@Tool({
  name: 'fold_dough',
  title: 'Fold the dough',
  description: 'Roll the dough out with butter and fold it, so it gets layers.',
  inputSchema: { dough, times: z.number().int().min(1).max(10) },
  outputSchema: doughAnswer,
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
})
export class FoldDoughTool extends BakeryTool {
  async execute({ dough: text, times }: { dough: string; times: number }) {
    return this.add(text, { do: 'fold', times });
  }
}
