import { Tool, ToolContext, z, type ToolInputOf } from '@frontmcp/sdk';

import { ORDER_STEPS, orders } from '../orders';

const inputSchema = {
  customer: z.string().max(80).optional().describe("Part of the customer's name"),
  step: z.enum(ORDER_STEPS).optional().describe('Only orders at this step'),
  late: z.boolean().optional().describe('Only late orders (true) or only orders on time (false)'),
};

const outputSchema = {
  orders: z.array(z.object({ id: z.string(), customer: z.string(), item: z.string(), step: z.enum(ORDER_STEPS) })),
};

@Tool({
  name: 'find_orders',
  title: 'Find orders',
  description: 'List orders by customer, step or lateness. Use it when no order number is given.',
  inputSchema,
  outputSchema,
  annotations: { readOnlyHint: true, openWorldHint: false },
})
export class FindOrdersTool extends ToolContext {
  async execute({ customer, step, late }: ToolInputOf<{ inputSchema: typeof inputSchema }>) {
    const found = orders.filter(
      (order) =>
        (!customer || order.customer.toLowerCase().includes(customer.toLowerCase())) &&
        (!step || order.step === step) &&
        (late === undefined || order.late === late),
    );
    return { orders: found.map(({ id, customer, item, step }) => ({ id, customer, item, step })) };
  }
}
