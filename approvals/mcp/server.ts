import 'reflect-metadata';

import { App, FrontMcpInstance, type WebFetchHandler } from '@frontmcp/sdk';

import { originOf } from '@/lib/origin';

import type { Caller } from './refund-tool';
import { FindTicketsTool } from './tools/find-tickets';
import { GetRefundTool } from './tools/get-refund';
import { RefundTicketTool } from './tools/refund-ticket';

@App({
  id: 'refunds',
  name: 'Refund desk',
  tools: [FindTicketsTool, RefundTicketTool, GetRefundTool],
})
class RefundsApp {}

const ENTRY_PATH = '/mcp';

let handler: Promise<WebFetchHandler> | undefined;

/** Answers an MCP request for one desk. The server is built on the first one, and kept while this instance runs. */
export async function handleMcpRequest(request: Request, desk: string): Promise<Response> {
  handler ??= FrontMcpInstance.createFetchHandler({
    info: { name: 'frontmcp-approvals', version: '1.0.0' },
    apps: [RefundsApp],
    // Open to anyone. Add sign-in before real money: https://frontmcp.dev/learn/authenticating-clients
    auth: { mode: 'public' },
    http: { entryPath: ENTRY_PATH },
    // The same on your computer as on Vercel: every request stands on its own
    transport: { protocol: 'stateless-api' },
    // Rate limits count per instance. Set `redis` to count them across all instances
    storage: { memory: 'acknowledged' },
  }).catch((error: unknown) => {
    handler = undefined;
    throw error;
  });
  const caller: Caller = { desk, origin: originOf(request) };
  return (await handler)(new Request(new URL(ENTRY_PATH, request.url), request), undefined, caller);
}
