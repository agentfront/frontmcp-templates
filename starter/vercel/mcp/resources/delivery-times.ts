import { Resource, ResourceContext } from '@frontmcp/sdk';

@Resource({
  name: 'delivery-times',
  uri: 'shop://delivery-times',
  description: 'How long each step of a delivery takes',
  mimeType: 'text/markdown',
})
export class DeliveryTimesResource extends ResourceContext {
  async execute(uri: string) {
    const text = ['# Delivery times', '- Packed within 1 working day', '- Shipped within 2 working days', '- Delivered 2 to 4 days after shipping'];
    return { contents: [{ uri, mimeType: 'text/markdown', text: text.join('\n') }] };
  }
}
