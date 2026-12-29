import { publish } from '@/harbour/publish';

interface Order {
  id: string;
  customerId: string;
  carrier: string;
  arrivesOn: string;
}

/** Call this where your backend knows that an order left. It can run anywhere, also outside this project. */
export function tellCustomer({ id, customerId, carrier, arrivesOn }: Order) {
  return publish('https://your-app.vercel.app', process.env.PUBLISH_SECRET!, {
    name: 'order.shipped',
    data: { orderId: id, carrier, arrivesOn },
    // Who hears it: only this customer, and only when they asked
    audience: { sub: customerId },
  });
}
