import 'reflect-metadata';

import { App, FrontMcpInstance, type WebFetchHandler } from '@frontmcp/sdk';

import { hallOf } from '@/theater/hall';

import { FindShowsTool } from './tools/find-shows';
import { HoldSeatsTool } from './tools/hold-seats';
import { ReleaseSeatsTool } from './tools/release-seats';
import { ShowSeatsTool } from './tools/show-seats';
import './widget-files';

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
    // The same on your computer as on Cloudflare: every request stands on its own
    transport: { protocol: 'stateless-api' },
    // Rate limits count for each running copy of the Worker
    storage: { memory: 'acknowledged' },
  });

let handler: Promise<WebFetchHandler> | undefined;

function open(): Promise<WebFetchHandler> {
  handler ??= build().catch((error: unknown) => {
    handler = undefined;
    throw error;
  });
  return handler;
}

/** Answers an MCP request. The server is built on the first one, and kept while this instance runs. */
export async function handleMcpRequest(request: Request): Promise<Response> {
  return (await open())(request, undefined, { hall: hallOf(request.headers) });
}
