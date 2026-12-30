import { Tool, ToolContext, z } from '@frontmcp/sdk';

import { fullMailboxes } from '@/house/mailboxes';

@Tool({
  name: 'find_full_mailboxes',
  description: 'Find the mailboxes that are full, for example because somebody is away. It says how many letters are in them, and never what they say.',
  // For everybody else this tool is not in the list, and a call says that there is no such tool
  authorities: { roles: { any: ['caretaker'] } },
  inputSchema: {},
  outputSchema: { full: z.array(z.object({ apartment: z.number(), letters: z.number() })) },
  annotations: { readOnlyHint: true, openWorldHint: false },
})
export class FindFullMailboxesTool extends ToolContext {
  async execute() {
    return { full: fullMailboxes() };
  }
}
