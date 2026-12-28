import { Tool, ToolContext, z, type ToolInputOf, type ToolOutputOf } from '@frontmcp/sdk';

import { ORDER_STEPS, orders } from '../orders';
import { orderTrackerWidget } from '../widgets/order-tracker';

const inputSchema = {
  id: z
    .string()
    .regex(/^\d{4}$/)
    .describe('Order number, four digits')
    .meta({ examples: ['1042', '1043', '1045'] }),
};

const outputSchema = {
  id: z.string(),
  customer: z.string(),
  item: z.string(),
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
    minHeight: 212,
    widgetDescription: 'The steps of an order, from ordered to delivered, and the day it arrives',
  },
})
export class TrackOrderTool extends ToolContext {
  async execute({ id }: ToolInputOf<{ inputSchema: typeof inputSchema }>): Promise<
    ToolOutputOf<{ outputSchema: typeof outputSchema }>
  > {
    const order = orders.find((candidate) => candidate.id === id);
    if (!order) this.fail(`There is no order ${id}. Call find_orders to see the orders there are.`);
    return order;
  }
}
