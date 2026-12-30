import { Tool, z } from '@frontmcp/sdk';

import { ObservatoryTool, pictureId, report } from '../observatory-tool';

const logEntry = z.object({
  what: z.enum(['exposure', 'question']),
  number: z.number(),
  attempt: z.number(),
  outcome: z.enum(['running', 'done', 'failed', 'answered', 'open', 'unanswered']),
  at: z.number(),
  took: z.number().optional(),
});

@Tool({
  name: 'watch_picture',
  title: 'Watch the picture',
  description: 'How far a picture is, and the picture itself. Only the page in the chat calls this, every few seconds.',
  inputSchema: { pictureId, have: z.number().int().min(0).default(0).describe('The exposures that the page already shows') },
  outputSchema: { ...report, log: z.array(logEntry) },
  annotations: { readOnlyHint: true, openWorldHint: false },
  // Only a page may call it: a model does not get it in its list
  _meta: { ui: { visibility: ['app'] } },
})
export class WatchPictureTool extends ObservatoryTool {
  async execute({ pictureId: id, have }: { pictureId: string; have: number }) {
    const picture = await this.find(id);
    const answer = { ...this.report(picture), log: picture.log };
    return picture.exposures > have ? this.withImage(id, picture, answer) : answer;
  }
}
