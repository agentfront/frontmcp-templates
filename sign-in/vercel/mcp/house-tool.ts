import { ToolContext } from '@frontmcp/sdk';

import { whoAsks } from '@/house/who-asks';

/** What the tools of the house share. */
export abstract class HouseTool extends ToolContext {
  /** The person behind the key. The model can't choose another one. */
  protected get resident() {
    return whoAsks(this.auth.claims) ?? this.fail('You are signed in, but you are not on the list of this house, so there is nothing to show you. Ask the owner of this server to add you.');
  }
}
