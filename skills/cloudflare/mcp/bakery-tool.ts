import { ToolContext, z } from '@frontmcp/sdk';

import { answerWith, isFull, unwrap } from '../bakery/dough';
import type { Step } from '../bakery/kitchen';

export const dough = z.string().max(8000).describe('The dough, exactly as the last tool answered it');
export const doughAnswer = { summary: z.string(), dough: z.string() };

/** What the tools of the kitchen share. */
export abstract class BakeryTool extends ToolContext {
  protected take(text: string): Step[] {
    return unwrap(text) ?? this.fail('This is not a dough from this kitchen. Pass on the dough that the last tool answered, or mix a new one.');
  }

  protected add(text: string, step: Step) {
    const steps = this.take(text);
    if (isFull(steps)) this.fail('This dough was worked on too often. Mix a new one.');
    return answerWith([...steps, step]);
  }
}
