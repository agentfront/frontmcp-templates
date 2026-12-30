import { ToolContext } from '@frontmcp/sdk';

import { BoxOffice } from '@/theater/box-office';

/** What the tools of the theater share. */
export abstract class TheaterTool extends ToolContext {
  /** The route finds the hall, so neither a model nor a page can choose one. */
  protected get boxOffice() {
    const { hall } = this.workerEnv as unknown as { hall: string };
    return new BoxOffice(hall);
  }

  /** An app that shows widgets says so when it connects. */
  protected get appShowsWidgets() {
    return this.context.platformType === 'ext-apps' || this.context.platformType === 'openai';
  }
}
