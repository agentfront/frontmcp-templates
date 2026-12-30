import { join } from 'node:path';

import { Tool } from '@frontmcp/sdk';

import { ObservatoryTool, pictureId, report } from '../observatory-tool';

@Tool({
  name: 'get_picture',
  title: 'Show the picture',
  description: 'Show how far a picture is, the question it asks, or the finished picture. The person sees it get clearer by itself, so call this once and not again and again.',
  inputSchema: { pictureId },
  outputSchema: { pictureId, ...report },
  annotations: { readOnlyHint: true, openWorldHint: false },
  ui: {
    template: { file: join(process.cwd(), 'mcp/widgets/picture.widget.tsx') },
    widgetDescription: 'The picture, getting clearer. The person answers its question and cancels it here',
  },
})
export class GetPictureTool extends ObservatoryTool {
  async execute({ pictureId: id }: { pictureId: string }) {
    const picture = await this.find(id);
    const answer = { pictureId: id, ...this.report(picture) };
    // A finished picture goes to the model too, so it can say what is on it
    return picture.status === 'ready' ? this.withImage(id, picture, answer) : answer;
  }
}
