import type { MCPClient } from '@ai-sdk/mcp';

import { handleMcpRequest, handlePlainRequest } from '@/mcp/server';

import { connectToMcp, listTools, type Way } from './mcp-client';

const handlers = { code: handleMcpRequest, plain: handlePlainRequest };

/** Connects to the MCP server in this process, with no network request. */
export function connectInProcess(way: Way = 'code'): Promise<MCPClient> {
  return connectToMcp('http://localhost', way, (input, init) => handlers[way](new Request(input, init)));
}

export interface ToolSummary {
  name: string;
  description: string;
}

/** Every tool of the farm, also those a model only finds by searching. */
export async function listFarmTools(): Promise<ToolSummary[]> {
  const client = await connectInProcess('plain');
  try {
    return (await listTools(client)).map(({ name, description = '' }) => ({ name, description }));
  } finally {
    await client.close();
  }
}
