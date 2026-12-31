import { randomBytes } from 'node:crypto';

import { Tool, ToolContext, z } from '@frontmcp/sdk';
import { env } from 'cloudflare:workers';

@Tool({
  name: 'start_report',
  description: 'Start writing a report. It takes a while, so this answers at once with an id for get_report.',
  inputSchema: { topic: z.string().min(1).max(80).meta({ examples: ['Sales in Haifa'] }) },
  outputSchema: { reportId: z.string(), nextStep: z.string() },
})
export class StartReportTool extends ToolContext {
  async execute({ topic }: { topic: string }) {
    const reportId = randomBytes(16).toString('hex');
    await env.WRITE_REPORT.create({ id: reportId, params: { topic } });
    return { reportId, nextStep: 'Tell the person to ask for the report in half a minute.' };
  }
}

@Tool({
  name: 'get_report',
  description: 'Get a report, or hear that it is not ready yet.',
  inputSchema: { reportId: z.string().regex(/^[0-9a-f]{32}$/) },
  outputSchema: { status: z.string(), text: z.string().optional() },
})
export class GetReportTool extends ToolContext {
  async execute({ reportId }: { reportId: string }) {
    const work = await env.WRITE_REPORT.get(reportId).catch(() => this.fail('There is no report with this id.'));
    const { status, output } = await work.status();
    return { status, text: status === 'complete' ? String(output) : undefined };
  }
}
