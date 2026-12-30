import 'reflect-metadata';

import { App, FrontMcpInstance, type WebFetchHandler } from '@frontmcp/sdk';

import { hallOf } from '@/theater/hall';

import { editedAt } from './edited-at';
import { FindShowsTool } from './tools/find-shows';
import { HoldSeatsTool } from './tools/hold-seats';
import { ReleaseSeatsTool } from './tools/release-seats';
import { ShowSeatsTool } from './tools/show-seats';

@App({
  id: 'theater',
  name: 'Theater',
  tools: [FindShowsTool, ShowSeatsTool, HoldSeatsTool, ReleaseSeatsTool],
})
class TheaterApp {}

const build = (): Promise<WebFetchHandler> =>
  FrontMcpInstance.createFetchHandler({
    info: { name: 'frontmcp-widgets', version: '1.0.0' },
    apps: [TheaterApp],
    // Open to anyone. Add sign-in before you sell anything: https://frontmcp.dev/learn/authenticating-clients
    auth: { mode: 'public' },
    // A page that sends its own price is refused, not answered without a word about it
    input: { undeclaredKeys: 'fail' },
    http: { entryPath: '/mcp' },
    // The same on your computer as on Vercel: every request stands on its own
    transport: { protocol: 'stateless-api' },
    // Rate limits count per instance. Set `redis` to count them across all instances
    storage: { memory: 'acknowledged' },
  });

// Next.js may load this file once for each route, and all of them need the same server
const shared = globalThis as { theaterServer?: { handler: Promise<WebFetchHandler>; version: number } };

function open(): Promise<WebFetchHandler> {
  const version = editedAt();
  if (shared.theaterServer?.version !== version) {
    const handler = build().catch((error: unknown) => {
      shared.theaterServer = undefined;
      throw error;
    });
    shared.theaterServer = { handler, version };
  }
  return shared.theaterServer!.handler;
}

/** Answers an MCP request. The server and its widget are built on the first one, and kept while this instance runs. */
export async function handleMcpRequest(request: Request): Promise<Response> {
  const handler = await open();
  return handler(request, undefined, { hall: hallOf(request.headers) });
}
