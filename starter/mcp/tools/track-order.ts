import { Tool, ToolContext, z, type ToolInputOf, type ToolOutputOf } from '@frontmcp/sdk';

import { describeArrival, ORDER_STEPS, orders, PICTURES } from '../orders';
import { orderTrackerWidget } from '../widgets/order-tracker';

const inputSchema = {
  id: z
    .string()
    .regex(/^\d{4}$/)
    .describe('Order number, four digits')
    .meta({ examples: ['1042', '1043', '1045'] }),
};

const outputSchema = {
  summary: z.string(),
  id: z.string(),
  customer: z.string(),
  item: z.string(),
  picture: z.enum(PICTURES).optional(),
  step: z.enum(ORDER_STEPS),
  arrives: z.string(),
  late: z.boolean(),
};

@Tool({
  name: 'track_order',
  title: 'Track an order',
  description: 'Show where an order is and when it arrives. Use it when someone asks about one order.',
  inputSchema,
  outputSchema,
  annotations: { readOnlyHint: true, openWorldHint: false },
  ui: {
    template: orderTrackerWidget,
    servingMode: 'static',
    minHeight: 240,
    widgetDescription: 'A drawing of where the parcel is, from the shop to the front door, and the day it arrives',
  },
})
export class TrackOrderTool extends ToolContext {
  async execute({ id }: ToolInputOf<{ inputSchema: typeof inputSchema }>): Promise<
    ToolOutputOf<{ outputSchema: typeof outputSchema }>
  > {
    const order = orders.find((candidate) => candidate.id === id);
    if (!order) this.fail(`There is no order ${id}. Call find_orders to see the orders there are.`);
    return { summary: describeArrival(order), ...order };
  }
}
