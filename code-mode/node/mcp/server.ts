import 'reflect-metadata';

import { CodeCallPlugin } from '@frontmcp/plugin-codecall';
import { App, type FrontMcpConfigInput } from '@frontmcp/sdk';

import { scriptLimits } from './script-limits';
import { tools } from './tools';

@App({
  id: 'farm',
  name: 'Farm',
  tools,
  plugins: [CodeCallPlugin.init(scriptLimits)],
})
class FarmApp {}

export const server = {
  info: { name: 'frontmcp-code-mode', version: '1.0.0' },
  apps: [FarmApp],
  // Open to anyone. Add sign-in before private data: https://frontmcp.dev/learn/authenticating-clients
  auth: { mode: 'public' },
  http: { entryPath: '/mcp' },
  // Every request stands on its own, so any copy of the server can answer it
  transport: { protocol: 'stateless-api' },
  // Rate limits count for each copy of the server. Set `redis` to count them across all copies
  storage: { memory: 'acknowledged' },
} satisfies FrontMcpConfigInput;
