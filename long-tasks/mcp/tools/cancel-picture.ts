import { Tool } from '@frontmcp/sdk';

import { cancelPicture } from '@/observatory/pictures';

import { ObservatoryTool, pictureId, report } from '../observatory-tool';

@Tool({
  name: 'cancel_picture',
  title: 'Cancel the picture',
  description: 'Stop the work on a picture for good. What was taken so far can still be seen.',
  inputSchema: { pictureId },
  outputSchema: report,
  annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
  _meta: { ui: { visibility: ['model', 'app'] } },
})
export class CancelPictureTool extends ObservatoryTool {
  async execute({ pictureId: id }: { pictureId: string }) {
    const { status } = await this.find(id);
    if (status === 'working' || status === 'asking') await cancelPicture(id);
    return this.report(await this.find(id));
  }
}
