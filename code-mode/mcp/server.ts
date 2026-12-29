import 'reflect-metadata';

import { CodeCallPlugin } from '@frontmcp/plugin-codecall';
import { App, FrontMcpInstance, type WebFetchHandler } from '@frontmcp/sdk';

import { scriptLimits } from './script-limits';
import { tools } from './tools';

@App({
  id: 'farm',
  name: 'Farm',
  tools,
  plugins: [CodeCallPlugin.init(scriptLimits)],
})
class FarmApp {}

/** The same tools without Code Mode. The page compares the two, and lists every tool from here. */
@App({ id: 'farm', name: 'Farm', tools })
class PlainFarmApp {}

export const handleMcpRequest = serve(FarmApp, '/mcp');
export const handlePlainRequest = serve(PlainFarmApp, '/plain/mcp');

/** Answers MCP requests. The server is built on the first one, and kept while this instance runs. */
function serve(app: new () => object, entryPath: string) {
  let handler: Promise<WebFetchHandler> | undefined;
  return async (request: Request): Promise<Response> => {
    handler ??= FrontMcpInstance.createFetchHandler({
      info: { name: 'frontmcp-code-mode', version: '1.0.0' },
      apps: [app],
      // Open to anyone. Add sign-in before private data: https://frontmcp.dev/learn/authenticating-clients
      auth: { mode: 'public' },
      http: { entryPath },
      // The same on your computer as on Vercel: every request stands on its own
      transport: { protocol: 'stateless-api' },
      // Rate limits count per instance. Set `redis` to count them across all instances
      storage: { memory: 'acknowledged' },
    }).catch((error: unknown) => {
      handler = undefined;
      throw error;
    });
    return (await handler)(request);
  };
}
