import { event, z } from '@frontmcp/sdk';

/** Tells a customer that one of their orders is on its way. */
export const orderShipped = event({
  name: 'order.shipped',
  description: 'An order left the warehouse. Subscribe when somebody waits for a parcel.',
  inputSchema: { orderId: z.string().max(40).optional().describe('Only this order. Leave it out for every order') },
  payloadSchema: { orderId: z.string(), carrier: z.string(), arrivesOn: z.string() },
  delivery: ['webhook'],
  match(shipped, wanted) {
    return wanted.orderId === undefined || wanted.orderId === shipped.data.orderId;
  },
});
