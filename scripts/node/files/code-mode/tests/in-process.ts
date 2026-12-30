import type { ListToolsResult, MCPClient } from '@ai-sdk/mcp';
import { App, FrontMcpInstance } from '@frontmcp/sdk';

import { server } from '@/mcp/server';
import { tools } from '@/mcp/tools';

import { connect } from './client';

/** The same tools without Code Mode, to test each one by itself. */
@App({ id: 'farm', name: 'Farm', tools })
class PlainFarmApp {}

const handlers = {
  code: FrontMcpInstance.createFetchHandler(server),
  plain: FrontMcpInstance.createFetchHandler({ ...server, apps: [PlainFarmApp] }),
};

export const handleMcpRequest = async (request: Request): Promise<Response> => (await handlers.code)(request);

/** Connects to the server in this process, with no network request. */
export const connectInProcess = (way: keyof typeof handlers = 'code') =>
  connect('http://localhost/mcp', async (input, init) => (await handlers[way])(new Request(input, init)));

/** Every tool in the list of the server, which comes in pages. */
export async function listTools(client: MCPClient): Promise<ListToolsResult['tools']> {
  const listed: ListToolsResult['tools'] = [];
  let cursor: string | undefined;
  do {
    const page = await client.listTools({ params: { cursor } });
    listed.push(...page.tools);
    cursor = page.nextCursor;
  } while (cursor);
  return listed;
}
