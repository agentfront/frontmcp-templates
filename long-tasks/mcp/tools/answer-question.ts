import { Tool, z } from '@frontmcp/sdk';

import { answerQuestion } from '@/observatory/pictures';
import type { CloudAnswer } from '@/workflows/take-picture';

import { ObservatoryTool, pictureId } from '../observatory-tool';

@Tool({
  name: 'answer_question',
  title: 'Answer the question',
  description: 'When clouds came, a picture asks: wait for a clear sky, or stop with the exposures there are? Pass on what the person said. Never answer for them.',
  inputSchema: { pictureId, answer: z.enum(['wait', 'stop']) },
  outputSchema: { summary: z.string() },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  _meta: { ui: { visibility: ['model', 'app'] } },
})
export class AnswerQuestionTool extends ObservatoryTool {
  async execute({ pictureId: id, answer }: { pictureId: string; answer: CloudAnswer }) {
    const picture = await this.find(id);
    const counts = picture.status === 'asking' ? await answerQuestion(id, answer) : undefined;
    if (!counts) this.fail(`Nothing was changed, because this picture asks nothing right now. ${this.report(picture).summary}`);
    if (counts !== answer) this.fail(`Nothing was changed. Another answer came first, and it was: ${counts}.`);
    return { summary: answer === 'wait' ? 'The telescope waits for a clear sky, and then takes the rest.' : `The picture is done, with ${picture.exposures} exposures.` };
  }
}
