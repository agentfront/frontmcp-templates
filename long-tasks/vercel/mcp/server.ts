import 'reflect-metadata';

import { App, FrontMcpInstance, type WebFetchHandler } from '@frontmcp/sdk';

import { telescopeFor } from '@/observatory/telescope';

import { editedAt } from './edited-at';
import { AnswerQuestionTool } from './tools/answer-question';
import { CancelPictureTool } from './tools/cancel-picture';
import { GetPictureTool } from './tools/get-picture';
import { TakePictureTool } from './tools/take-picture';
import { WatchPictureTool } from './tools/watch-picture';

@App({
  id: 'observatory',
  name: 'Observatory',
  tools: [TakePictureTool, GetPictureTool, AnswerQuestionTool, CancelPictureTool, WatchPictureTool],
})
class ObservatoryApp {}

const build = (): Promise<WebFetchHandler> =>
  FrontMcpInstance.createFetchHandler({
    info: { name: 'frontmcp-long-tasks', version: '1.0.0' },
    apps: [ObservatoryApp],
    // Open to anyone, and only who has the id of a picture can see it. Add sign-in for real people: https://frontmcp.dev/learn/authenticating-clients
    auth: { mode: 'public' },
    // A wrong or made-up argument is refused, not ignored
    input: { undeclaredKeys: 'fail' },
    http: { entryPath: '/mcp' },
    // The same on your computer as on Vercel: every request stands on its own
    transport: { protocol: 'stateless-api' },
    // Vercel and Next.js name the address of the visitor. The limit of take_picture counts by it
    throttle: { enabled: true, ipFilter: { trustProxy: true } },
    // The limit for each address counts per instance. Set `redis` to count it across all instances
    storage: { memory: 'acknowledged' },
  });

// Next.js may load this file once for each route, and all of them need the same server
const shared = globalThis as { observatory?: { handler: Promise<WebFetchHandler>; version: number } };

function open(): Promise<WebFetchHandler> {
  const version = editedAt();
  if (shared.observatory?.version !== version) {
    const handler = build().catch((error: unknown) => {
      shared.observatory = undefined;
      throw error;
    });
    shared.observatory = { handler, version };
  }
  return shared.observatory!.handler;
}

/** Answers an MCP request. The server and its widget are built on the first one, and kept while this instance runs. */
export async function handleMcpRequest(request: Request): Promise<Response> {
  const handler = await open();
  return handler(request, undefined, { telescope: telescopeFor(request.headers) });
}
