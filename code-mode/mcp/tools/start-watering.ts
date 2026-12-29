import { Tool, ToolContext, z } from '@frontmcp/sdk';

import { fields } from '../farm';
import { fieldInput, missing } from './shared';

@Tool({
  name: 'start_watering',
  description: 'Start watering one field now. Use it only when a person asks for it.',
  inputSchema: fieldInput,
  outputSchema: { message: z.string() },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  // Not for scripts. The model calls it by name, so the chat app can ask you first
  codecall: { visibleInListTools: true },
})
export class StartWateringTool extends ToolContext {
  async execute({ fieldId }: { fieldId: string }) {
    const field = fields.find(({ id }) => id === fieldId);
    if (!field) this.fail(missing('field', fieldId, 'list_fields'));
    // Open the valve in your own system here
    return { message: `${field.name} would get water now, on a real farm.` };
  }
}
