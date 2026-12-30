import type { MCPClient } from '@ai-sdk/mcp';

import { handleMcpRequest } from '@/mcp/server';

import { connectToMcp, listModelTools } from './mcp-client';
import { describeTool, type ToolInfo } from './tool-info';

/** Connects to the MCP server in this process, with no network request. */
export function connectInProcess(): Promise<MCPClient> {
  return connectToMcp('http://localhost', (input, init) => handleMcpRequest(new Request(input, init)));
}

/** The tools the page shows, those with a widget first. */
export async function describeTools(): Promise<ToolInfo[]> {
  const client = await connectInProcess();
  try {
    const { tools } = await listModelTools(client);
    return tools.map(describeTool).sort((one, other) => Number(!one.widgetUri) - Number(!other.widgetUri));
  } finally {
    await client.close();
  }
}
