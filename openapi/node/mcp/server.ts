import 'reflect-metadata';

import { OpenapiAdapter } from '@frontmcp/adapter-openapi';
import { App, type FrontMcpConfigInput } from '@frontmcp/sdk';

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

export const server = {
  info: { name: 'frontmcp-openapi', version: '1.0.0' },
  apps: [HotelApp],
  // Open to anyone. Add sign-in before private data: https://frontmcp.dev/learn/authenticating-clients
  auth: { mode: 'public' },
  http: { entryPath: '/mcp' },
  // Every request stands on its own, so any copy of the server can answer it
  transport: { protocol: 'stateless-api' },
  // Rate limits count for each copy of the server. Set `redis` to count them across all copies
  storage: { memory: 'acknowledged' },
} satisfies FrontMcpConfigInput;
