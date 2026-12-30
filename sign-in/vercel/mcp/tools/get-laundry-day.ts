import { Tool, z } from '@frontmcp/sdk';

import { DAYS, laundryDay, type Day } from '@/house/laundry';

import { HouseTool } from '../house-tool';

@Tool({
  name: 'get_laundry_day',
  description: 'See the laundry room on one day: which times are free, and which belong to the person who asks.',
  // The day is a question. Who asks is not: that comes from the sign-in
  inputSchema: { day: z.enum(DAYS).describe('The day of the week').meta({ examples: ['Friday', 'Monday'] }) },
  outputSchema: {
    day: z.string(),
    times: z.array(z.object({ time: z.string(), state: z.enum(['yours', 'taken', 'free']) })),
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
})
export class GetLaundryDayTool extends HouseTool {
  async execute({ day }: { day: Day }) {
    return { day, times: laundryDay(day, this.resident.apartment) };
  }
}
