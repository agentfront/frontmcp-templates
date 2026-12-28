export const ORDER_STEPS = ['Ordered', 'Packed', 'Shipped', 'Delivered'] as const;

export type OrderStep = (typeof ORDER_STEPS)[number];

export interface Order {
  id: string;
  customer: string;
  item: string;
  step: OrderStep;
  arrives: string;
  late: boolean;
}

/** Sample orders. Replace this file with calls to your database or API. */
export const orders: Order[] = [
  { id: '1042', customer: 'Maya', item: 'Walnut desk lamp', step: 'Shipped', arrives: 'Friday', late: false },
  { id: '1043', customer: 'Tomas', item: 'Linen armchair', step: 'Packed', arrives: 'Monday', late: true },
  { id: '1044', customer: 'Maya', item: 'Oak side table', step: 'Ordered', arrives: 'Next Tuesday', late: false },
  { id: '1045', customer: 'Priya', item: 'Wool throw', step: 'Delivered', arrives: 'Yesterday', late: false },
  { id: '1046', customer: 'Jonas', item: 'Ceramic planter', step: 'Shipped', arrives: 'Thursday', late: true },
];
