import { Tool, z } from '@frontmcp/sdk';

import { describeRefund, refundAnswer } from '../refund-answer';
import { RefundTool } from '../refund-tool';

@Tool({
  name: 'get_refund',
  description: 'Look up one refund that had to wait for a person: waiting, approved, refused, paid or expired. It never pays anything.',
  inputSchema: { requestId: z.string().max(60).describe('The requestId that refund_ticket gave you') },
  outputSchema: refundAnswer.shape,
  annotations: { readOnlyHint: true, openWorldHint: false },
})
export class GetRefundTool extends RefundTool {
  async execute({ requestId }: { requestId: string }) {
    const request = await this.desk.find(requestId.trim());
    if (!request) this.fail('There is no refund with this id. Call refund_ticket to ask for one.');
    return describeRefund(request, this.caller.origin);
  }
}
