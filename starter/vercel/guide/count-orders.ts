import { Tool, ToolContext, z } from '@frontmcp/sdk';

import { ORDER_STEPS, orders } from '@/mcp/orders';

const widget = `
<style>
  p { width: max-content; margin: 8px; padding: 8px 14px; border-radius: 8px;
      background: #0a7266; color: white; font: 16px system-ui; }
</style>
<script>
  addEventListener('tool:result', ({ detail }) => {
    for (const { step, count } of detail.structuredContent.steps) {
      const bar = document.body.appendChild(document.createElement('p'));
      bar.textContent = step + ': ' + count;
      bar.style.minWidth = count * 90 + 'px';
    }
  });
</script>`;

@Tool({
  name: 'count_orders',
  description: 'Count the orders at each step, for an overview',
  inputSchema: {},
  outputSchema: { steps: z.array(z.object({ step: z.string(), count: z.number() })) },
  annotations: { readOnlyHint: true },
  ui: { template: widget, servingMode: 'static', autoResize: true },
})
export class CountOrdersTool extends ToolContext {
  async execute() {
    const countAt = (step: string) => orders.filter((order) => order.step === step).length;
    return { steps: ORDER_STEPS.map((step) => ({ step, count: countAt(step) })) };
  }
}
