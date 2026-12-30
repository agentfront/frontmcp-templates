import { Tool, z } from '@frontmcp/sdk';

import { describe } from '../../art/baked';
import { bake } from '../../bakery/kitchen';
import { BakeryTool, dough } from '../bakery-tool';
import { breadPage } from '../bread-page';

const baked = z.object({
  kind: z.enum(['croissants', 'loaf']),
  crust: z.enum(['pale', 'golden', 'dark', 'burned']),
  brown: z.number(),
  height: z.number(),
  layers: z.number(),
  butterLost: z.number(),
  cracks: z.number(),
});

@Tool({
  name: 'bake',
  title: 'Bake it',
  description: 'Bake the dough in the oven of this bakery. A folded dough becomes croissants, and any other a loaf.',
  inputSchema: { dough, dialCelsius: z.number().int().min(50).max(300).describe('What the dial of the oven is set to'), minutes: z.number().int().min(1).max(180) },
  outputSchema: { summary: z.string(), baked },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  // An app that can show a page in the chat shows the bread
  ui: breadPage,
})
export class BakeTool extends BakeryTool {
  async execute({ dough: text, dialCelsius, minutes }: { dough: string; dialCelsius: number; minutes: number }) {
    const result = bake(this.take(text), { dialCelsius, minutes });
    return { summary: `Out of the oven: ${describe(result)}.`, baked: result };
  }
}
