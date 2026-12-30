import { createMCPClient } from '@ai-sdk/mcp';
import { App, FrontMcpInstance } from '@frontmcp/sdk';
import { afterEach, expect, it, vi } from 'vitest';

import { memoryStore } from '@/desk/memory-store';
import { RefundDesk } from '@/desk/refunds';
import { CancelTripTool } from '@/guide/cancel-trip';
import { tellSomeone } from '@/guide/tell-someone';
import { sourceOfGuide, sourceOfRules, sourceOfTool } from '@/lib/source';

@App({ id: 'guide', name: 'Guide', tools: [CancelTripTool] })
class GuideApp {}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it('the tool the page teaches waits for a person, and does its work once', async () => {
  const giveBack = vi.spyOn(console, 'log').mockImplementation(() => undefined);
  const caller = { desk: 'guide-test', origin: 'http://localhost' };
  const handler = await FrontMcpInstance.createFetchHandler({
    info: { name: 'guide', version: '1.0.0' },
    apps: [GuideApp],
    auth: { mode: 'public' },
    http: { entryPath: '/mcp' },
  });
  const client = await createMCPClient({
    transport: { type: 'http', url: 'http://localhost/mcp', fetch: (input, init) => handler(new Request(input, init), undefined, caller) },
  });
  const cancel = async () => (await client.callTool({ name: 'cancel_trip', arguments: { ticketId: 'T-204' } })).structuredContent as { status: string; requestId: string };

  const held = await cancel();
  expect(held).toMatchObject({ status: 'waiting', amount: 216 });
  await new RefundDesk(memoryStore, caller.desk).decide({ requestId: held.requestId, isYes: true });
  expect(await cancel()).toMatchObject({ status: 'paid' });
  expect(await cancel()).toMatchObject({ status: 'already_paid' });
  expect(giveBack.mock.calls.filter(([text]) => text === 'seats given back')).toHaveLength(1);
  await client.close();
});

it('the message the page teaches has the link, and a lost one stops nothing', async () => {
  vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'trains.example');
  vi.stubEnv('SLACK_WEBHOOK_URL', 'https://hooks.example/made-up');
  const send = vi.fn().mockResolvedValueOnce(new Response()).mockRejectedValueOnce(new Error('offline'));
  vi.stubGlobal('fetch', send);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const request = { id: 'T-204-abc', ticketId: 'T-204', cents: 240_00, status: 'waiting', createdAt: 0 } as const;
  await tellSomeone(request);
  await tellSomeone(request);
  expect(send.mock.calls[0]![1].body).toContain('€240 for T-204. Yes or no? https://trains.example/approvals/T-204-abc');
});

it('shows the code as it is', () => {
  expect(sourceOfRules().code).toContain('aloneCents: 50_00');
  expect(sourceOfTool('refund_ticket')?.code).toContain('class RefundTicketTool');
  expect(sourceOfTool('anything_else')).toBeUndefined();
  expect(sourceOfGuide('cancel-trip.ts', 'mcp/tools')).toMatchObject({ path: 'mcp/tools/cancel-trip.ts', code: expect.stringContaining('CancelTripTool') });
});
