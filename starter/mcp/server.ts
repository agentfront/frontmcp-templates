import 'reflect-metadata';

import { App, FrontMcpInstance, type WebFetchHandler } from '@frontmcp/sdk';

import { OrderUpdatePrompt } from './prompts/order-update';
import { DeliveryTimesResource } from './resources/delivery-times';
import { FindOrdersTool } from './tools/find-orders';
import { TrackOrderTool } from './tools/track-order';

@App({
  id: 'orders',
  name: 'Orders',
  tools: [TrackOrderTool, FindOrdersTool],
  resources: [DeliveryTimesResource],
  prompts: [OrderUpdatePrompt],
})
class OrdersApp {}

let handler: Promise<WebFetchHandler> | undefined;

/** Answers an MCP request. The server is built on the first one, and kept while this instance runs. */
export async function handleMcpRequest(request: Request): Promise<Response> {
  handler ??= FrontMcpInstance.createFetchHandler({
    info: { name: 'frontmcp-starter', version: '1.0.0' },
    apps: [OrdersApp],
    // Open to anyone. Add sign-in before private data: https://frontmcp.dev/learn/authenticating-clients
    auth: { mode: 'public' },
    http: { entryPath: '/mcp' },
    // The same on your computer as on Vercel: every request stands on its own
    transport: { protocol: 'stateless-api' },
    // Rate limits count per instance. Set `redis` to count them across all instances
    storage: { memory: 'acknowledged' },
  }).catch((error: unknown) => {
    handler = undefined;
    throw error;
  });
  return (await handler)(request);
}
