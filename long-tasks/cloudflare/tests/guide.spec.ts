import { createMCPClient } from '@ai-sdk/mcp';
import { App, FrontMcpInstance } from '@frontmcp/sdk';
import { expect, it } from 'vitest';

import { GetReportTool, StartReportTool } from '@/guide/mcp/tools/reports';

import { skipSleepsOfReports } from './helpers/engine';

/** The page says where these files go. They work the same from their own folder. */
it('the long task the page teaches starts, waits and ends', async () => {
  @App({ id: 'guide', name: 'Guide', tools: [StartReportTool, GetReportTool] })
  class GuideApp {}

  const handler = await FrontMcpInstance.createFetchHandler({ info: { name: 'guide', version: '1.0.0' }, apps: [GuideApp], auth: { mode: 'public' }, http: { entryPath: '/mcp' } });
  const client = await createMCPClient({ transport: { type: 'http', url: 'http://localhost/mcp', fetch: (input, init) => handler(new Request(input, init)) } });
  const start = async () => {
    const { structuredContent } = await client.callTool({ name: 'start_report', arguments: { topic: 'Sales in Haifa' } });
    return (structuredContent as { reportId: string }).reportId;
  };
  const getReport = async (id: string) => client.callTool({ name: 'get_report', arguments: { reportId: id } });
  expect((await getReport(await start())).structuredContent).toMatchObject({ status: expect.stringMatching(/queued|running|waiting/) });
  expect((await getReport('b'.repeat(32))).isError).toBe(true);

  await skipSleepsOfReports();
  const reportId = await start();
  await expect.poll(async () => (await getReport(reportId)).structuredContent, { timeout: 10_000, interval: 100 }).toEqual({
    status: 'complete',
    text: 'Report about Sales in Haifa\nSales in Haifa went up by 4 percent.\nMost of it came in the last week.',
  });
  await client.close();
});
