import { ToolContext, z } from '@frontmcp/sdk';

import { develop } from '@/observatory/develop';
import { EXPOSURES } from '@/observatory/exposure';
import { findPicture, readStack, type Picture } from '@/observatory/pictures';
import { TARGETS } from '@/observatory/targets';
import type { Telescope } from '@/observatory/telescope';

export const pictureId = z.string().regex(/^[0-9a-f]{32}$/).describe('The id that take_picture answered with');

export const report = {
  summary: z.string(),
  target: z.string(),
  status: z.enum(['working', 'asking', 'ready', 'cancelled', 'failed']),
  exposures: z.number(),
  ofExposures: z.number(),
};

/** What the tools of the observatory share. */
export abstract class ObservatoryTool extends ToolContext {
  /** The route chooses the telescope, so a model can't. */
  protected get telescope(): Telescope {
    return (this.workerEnv as unknown as { telescope: Telescope }).telescope;
  }

  /** A wrong id, an old one and somebody else's sound the same. */
  protected async find(id: string): Promise<Picture> {
    return (await findPicture(id)) ?? this.fail('There is no picture with this id. A finished picture is kept for a day.');
  }

  protected report({ target, status, exposures, ...picture }: Picture) {
    const { name } = TARGETS[target];
    const secondsLeft = (EXPOSURES - exposures) * picture.secondsBetween;
    const summary = {
      working: `The picture of the ${name} has ${exposures} of ${EXPOSURES} exposures. The rest takes about ${secondsLeft} seconds.`,
      asking: `Clouds came after ${exposures} of ${EXPOSURES} exposures. Wait for a clear sky, or stop with what is there?`,
      ready: `The picture of the ${name} is ready, with ${exposures} of ${EXPOSURES} exposures.`,
      cancelled: `The picture of the ${name} was cancelled after ${exposures} of ${EXPOSURES} exposures.`,
      failed: `The picture of the ${name} failed after ${exposures} of ${EXPOSURES} exposures.`,
    }[status];
    return { summary, target: name, status, exposures, ofExposures: EXPOSURES };
  }

  /** The answer, and the picture beside it as an image. */
  protected async withImage<Answer extends object>(id: string, { target }: Picture, answer: Answer): Promise<Answer> {
    const progress = await readStack(id);
    if (!progress) return answer;
    const image = { type: 'image', mimeType: 'image/png', data: develop(target, progress.stack).toString('base64') };
    return { content: [{ type: 'text', text: JSON.stringify(answer) }, image], structuredContent: answer } as never;
  }
}
