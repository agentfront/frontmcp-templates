import { Tool, z } from '@frontmcp/sdk';

import { EXPOSURES } from '@/observatory/exposure';
import { startPicture } from '@/observatory/pictures';
import { TARGET_IDS, TARGETS, type TargetId } from '@/observatory/targets';

import { ObservatoryTool, pictureId } from '../observatory-tool';

@Tool({
  name: 'take_picture',
  title: 'Take a picture',
  description: 'Start taking a picture of the sky. It takes minutes, so this answers at once with an id, and the work goes on without the chat.',
  inputSchema: { target: z.enum(TARGET_IDS).describe('What to look at') },
  outputSchema: { summary: z.string(), pictureId, secondsLeft: z.number(), nextStep: z.string() },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  // For each network address. All visitors together have a limit too, in observatory/limits.ts
  rateLimit: { maxRequests: 20, windowMs: 60 * 60 * 1000, partitionBy: 'ip' },
})
export class TakePictureTool extends ObservatoryTool {
  async execute({ target }: { target: TargetId }) {
    const started = await startPicture(target, this.telescope);
    if ('limit' in started) this.fail(`No picture was started. The telescope takes ${started.limit}. Try again later.`);
    const secondsLeft = EXPOSURES * this.telescope.secondsBetween;
    return {
      summary: `The telescope takes a picture of the ${TARGETS[target].name}. It needs about ${secondsLeft} seconds.`,
      pictureId: started.pictureId,
      secondsLeft,
      nextStep: 'Tell the person that they can close the chat and ask you for the picture later. Do not wait for it. Keep the id for get_picture.',
    };
  }
}
