import { Tool, z } from '@frontmcp/sdk';

import { answerWith } from '../../bakery/dough';
import type { Flour } from '../../bakery/kitchen';
import { BakeryTool, doughAnswer } from '../bakery-tool';

@Tool({
  name: 'mix_dough',
  title: 'Mix a dough',
  description: 'Mix a dough from 1 kg of flour, with yeast and salt.',
  inputSchema: { flour: z.enum(['wheat', 'rye']), waterGrams: z.number().int().min(100).max(2000) },
  outputSchema: doughAnswer,
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
})
export class MixDoughTool extends BakeryTool {
  async execute({ flour, waterGrams }: { flour: Flour; waterGrams: number }) {
    return answerWith([{ do: 'mix', flour, waterGrams }]);
  }
}
