export const ORDER_STEPS = ['Ordered', 'Packed', 'Shipped', 'Delivered'] as const;
export const PICTURES = ['lamp', 'armchair', 'table', 'throw', 'planter'] as const;

export interface Order {
  id: string;
  customer: string;
  item: string;
  /** The drawing in the widget. Leave it out for anything else you sell. */
  picture?: (typeof PICTURES)[number];
  step: (typeof ORDER_STEPS)[number];
  arrives: string;
  late: boolean;
}

/** Sample orders. Replace this file with calls to your database or API. */
export const orders: Order[] = [
  { id: '1042', customer: 'Maya', item: 'Walnut desk lamp', picture: 'lamp', step: 'Shipped', arrives: 'Friday', late: false },
  { id: '1043', customer: 'Tomas', item: 'Linen armchair', picture: 'armchair', step: 'Packed', arrives: 'Monday', late: true },
  { id: '1044', customer: 'Maya', item: 'Oak side table', picture: 'table', step: 'Ordered', arrives: 'next Tuesday', late: false },
  { id: '1045', customer: 'Priya', item: 'Wool throw', picture: 'throw', step: 'Delivered', arrives: 'yesterday', late: false },
  { id: '1046', customer: 'Jonas', item: 'Ceramic planter', picture: 'planter', step: 'Shipped', arrives: 'Thursday', late: true },
];

export type Arrival = Pick<Order, 'step' | 'arrives' | 'late'>;

/** The answer to "Where's my order?", in as few words as possible. */
export function describeArrival({ step, arrives, late }: Arrival): string {
  if (step === 'Delivered') return 'Delivered';
  return late ? `Late, now ${arrives}` : `Arrives ${arrives}`;
}
