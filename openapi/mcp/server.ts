import 'reflect-metadata';

import { OpenapiAdapter } from '@frontmcp/adapter-openapi';
import { App, FrontMcpInstance, type WebFetchHandler } from '@frontmcp/sdk';

import spec from '../openapi.json';
import { apiUrl } from './api-url';
import { operations } from './operations';

@App({
  id: 'hotel',
  name: 'Hotel',
  adapters: [
    OpenapiAdapter.init({
      name: 'hotel',
      baseUrl: apiUrl,
      spec,
      descriptionMode: 'descriptionOnly',
      generateOptions: { includeOperations: Object.keys(operations) },
      toolTransforms: { perTool: operations },
    }),
  ],
})
class HotelApp {}

let handler: Promise<WebFetchHandler> | undefined;

/** Answers an MCP request. The server is built on the first one, and kept while this instance runs. */
export async function handleMcpRequest(request: Request): Promise<Response> {
  handler ??= FrontMcpInstance.createFetchHandler({
    info: { name: 'frontmcp-openapi', version: '1.0.0' },
    apps: [HotelApp],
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
