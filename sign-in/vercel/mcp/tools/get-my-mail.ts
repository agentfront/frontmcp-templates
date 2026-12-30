import { Tool, z } from '@frontmcp/sdk';

import { lettersFor } from '@/house/mailboxes';

import { HouseTool } from '../house-tool';

@Tool({
  name: 'get_my_mail',
  description: 'Look into the mailbox of the person who asks. It takes no input: the sign-in says whose mailbox it is.',
  // Nothing to fill in, so there is no way to ask for somebody else's mail
  inputSchema: {},
  outputSchema: {
    apartment: z.number(),
    letters: z.array(z.object({ from: z.string(), about: z.string() })),
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
})
export class GetMyMailTool extends HouseTool {
  async execute() {
    const { apartment } = this.resident;
    return { apartment, letters: lettersFor(apartment) };
  }
}
