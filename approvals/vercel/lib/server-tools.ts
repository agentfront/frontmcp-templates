import type { MCPClient } from '@ai-sdk/mcp';

import { handleMcpRequest } from '@/mcp/server';

import { connectToMcp } from './mcp-client';
import { describeTool, type ToolInfo } from './tool-info';

/** Connects to the MCP server in this process, for one desk, with no network request. */
export function connectInProcess(desk: string, origin = 'http://localhost'): Promise<MCPClient> {
  return connectToMcp(`${origin}/mcp`, (input, init) => handleMcpRequest(new Request(input, init), desk));
}

/** The tools the page shows. Listing them needs no desk. */
export async function describeTools(): Promise<ToolInfo[]> {
  const client = await connectInProcess('page');
  try {
    const { tools } = await client.listTools();
    return tools.map(describeTool);
  } finally {
    await client.close();
  }
}
