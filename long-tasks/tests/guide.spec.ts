import { App, FrontMcpInstance } from '@frontmcp/sdk';
import { createMCPClient } from '@ai-sdk/mcp';
import { expect, it } from 'vitest';
import { getHookByToken, getRun } from 'workflow/api';

import { GetReportTool, StartReportTool } from '@/guide/mcp/tools/reports';

/** The page says where these files go. They work the same from their own folder. */
it('the long task the page teaches starts, waits and ends', async () => {
  @App({ id: 'guide', name: 'Guide', tools: [StartReportTool, GetReportTool] })
  class GuideApp {}

  const handler = await FrontMcpInstance.createFetchHandler({ info: { name: 'guide', version: '1.0.0' }, apps: [GuideApp], auth: { mode: 'public' }, http: { entryPath: '/mcp' } });
  const client = await createMCPClient({ transport: { type: 'http', url: 'http://localhost/mcp', fetch: (input, init) => handler(new Request(input, init)) } });
  const started = await client.callTool({ name: 'start_report', arguments: { topic: 'Sales in Haifa' } });
  const { reportId } = started.structuredContent as { reportId: string };
  const getReport = async (id: string) => client.callTool({ name: 'get_report', arguments: { reportId: id } });
  expect((await getReport(reportId)).structuredContent).toMatchObject({ status: expect.stringMatching(/pending|running/) });
  expect((await getReport('b'.repeat(32))).isError).toBe(true);

  const run = getRun((await getHookByToken(`report:${reportId}`)).runId);
  await expect.poll(async () => (await run.wakeUp(), (await run.status) === 'completed'), { timeout: 10_000, interval: 100 }).toBe(true);
  expect((await getReport(reportId)).structuredContent).toEqual({ status: 'completed', text: 'Report about Sales in Haifa\nSales in Haifa went up by 4 percent.\nMost of it came in the last week.' });
  await client.close();
});
