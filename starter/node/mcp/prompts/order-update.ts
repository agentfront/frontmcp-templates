import { Prompt, PromptContext, z } from '@frontmcp/sdk';

@Prompt({
  name: 'order-update',
  description: 'Write a short update about an order for the customer',
  argsSchema: { id: z.string().describe('Order number') },
})
export class OrderUpdatePrompt extends PromptContext {
  async execute({ id }: { id: string }) {
    const text = `Track order ${id}, then write the customer two friendly sentences: where it is, and when it arrives.`;
    return { messages: [{ role: 'user' as const, content: { type: 'text' as const, text } }] };
  }
}
