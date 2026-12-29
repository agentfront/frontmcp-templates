import { Tool, ToolContext, z } from '@frontmcp/sdk';

@Tool({
  name: 'count_hives',
  description: 'Count the beehives of the farm, and the honey in them in kilograms.',
  inputSchema: {},
  outputSchema: { hives: z.number(), honeyKilograms: z.number() },
  annotations: { readOnlyHint: true },
})
export class CountHivesTool extends ToolContext {
  async execute() {
    // Ask your own system here
    return { hives: 7, honeyKilograms: 96 };
  }
}
