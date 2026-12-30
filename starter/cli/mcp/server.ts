import 'reflect-metadata';

import { App, type FrontMcpConfigInput } from '@frontmcp/sdk';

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

export const server = {
  info: { name: 'frontmcp-starter', version: '1.0.0' },
  apps: [OrdersApp],
  // Open to anyone. Add sign-in before private data: https://frontmcp.dev/learn/authenticating-clients
  auth: { mode: 'public' },
  http: { entryPath: '/mcp' },
  // Every request stands on its own, so any copy of the server can answer it
  transport: { protocol: 'stateless-api' },
  // Rate limits count for each copy of the server. Set `redis` to count them across all copies
  storage: { memory: 'acknowledged' },
} satisfies FrontMcpConfigInput;
