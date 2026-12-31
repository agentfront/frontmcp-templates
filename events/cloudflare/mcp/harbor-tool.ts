import { ToolContext } from '@frontmcp/sdk';

import { openHarbor } from '@/harbor/harbor';
import { HOW_TO_FIX, whatIsMissing } from '@/harbor/setup';

/** What the tools of the harbor share. */
export abstract class HarborTool extends ToolContext {
  /** The harbor of the person who signed in. The model can't choose another one. */
  protected get harbor() {
    return openHarbor(this.auth.user.sub) ?? this.fail(HOW_TO_FIX[whatIsMissing() ?? 'store']);
  }
}
