import { join } from 'node:path';

import { Tool, ToolContext, z } from '@frontmcp/sdk';

import { showId } from '@/theater/seat-map';
import { findShow, type ShowId } from '@/theater/shows';

@Tool({
  name: 'show_poster',
  description: 'Show the poster of one show, with the day and the time.',
  inputSchema: { showId },
  outputSchema: { title: z.string(), day: z.string(), starts: z.string(), about: z.string() },
  annotations: { readOnlyHint: true, openWorldHint: false },
  ui: {
    template: { file: join(process.cwd(), 'mcp/widgets/poster.widget.tsx') },
    servingMode: 'static',
    resourceMode: 'inline',
    autoResize: true,
  },
})
export class ShowPosterTool extends ToolContext {
  async execute({ showId: id }: { showId: ShowId }) {
    return findShow(id);
  }
}
