import { Tool, ToolContext, z } from '@frontmcp/sdk';

import { orders } from '@/mcp/orders';

@Tool({
  name: 'cancel_order',
  description: 'Cancel an order. Use it only when the customer asks for it.',
  inputSchema: { id: z.string().describe('Order number, four digits') },
  annotations: { destructiveHint: true },
})
export class CancelOrderTool extends ToolContext {
  async execute({ id }: { id: string }) {
    const order = orders.find((candidate) => candidate.id === id);
    if (!order) this.fail(`There is no order ${id}. Call find_orders to see the orders there are.`);
    // Cancel it in your own system here
    return `Order ${id} is cancelled. ${order.customer} gets the money back.`;
  }
}
