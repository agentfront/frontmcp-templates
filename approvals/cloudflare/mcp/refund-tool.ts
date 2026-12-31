import { ToolContext } from '@frontmcp/sdk';

import { openDesk } from '@/desk/refunds';

/** Which desk a request came in for, and the address of this site. The route finds both, and the model can't change them. */
export interface Caller {
  desk: string;
  origin: string;
}

const NO_STORE =
  'This server has no store for its refunds, so nothing was paid. Tell the person who runs it to put the Durable Object back into wrangler.jsonc, and to deploy again.';

/** What the tools of the refund desk share. */
export abstract class RefundTool extends ToolContext {
  protected get caller() {
    return this.workerEnv as unknown as Caller;
  }

  /** Without a store nobody could count what was paid, so every refund stops here. */
  protected get desk() {
    return openDesk(this.caller.desk) ?? this.fail(NO_STORE);
  }
}
