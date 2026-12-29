import { ToolContext } from '@frontmcp/sdk';

import { openHarbour } from '@/harbour/harbour';
import { HOW_TO_FIX, whatIsMissing } from '@/harbour/setup';

/** What the tools of the harbour share. */
export abstract class HarbourTool extends ToolContext {
  /** The harbour of the person who signed in. The model can't choose another one. */
  protected get harbour() {
    return openHarbour(this.auth.user.sub) ?? this.fail(HOW_TO_FIX[whatIsMissing() ?? 'store']);
  }
}
