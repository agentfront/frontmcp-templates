import 'reflect-metadata';

import { App, FrontMcpInstance, type WebFetchHandler } from '@frontmcp/sdk';

import { telescopeFor } from '@/observatory/telescope';

import { AnswerQuestionTool } from './tools/answer-question';
import { CancelPictureTool } from './tools/cancel-picture';
import { GetPictureTool } from './tools/get-picture';
import { TakePictureTool } from './tools/take-picture';
import { WatchPictureTool } from './tools/watch-picture';
import './widget-files';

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
    // The same on your computer as on Cloudflare: every request stands on its own
    transport: { protocol: 'stateless-api' },
    // The limit of take_picture counts by the address that Cloudflare names
    throttle: { enabled: true },
    // The limit for each address counts for each running copy of the Worker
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

/** Answers an MCP request. The server is built on the first one, and kept while this copy of the Worker runs. */
export async function handleMcpRequest(request: Request): Promise<Response> {
  return (await open())(request, undefined, { telescope: telescopeFor(request.headers) });
}
