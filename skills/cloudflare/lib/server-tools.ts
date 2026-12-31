import type { MCPClient } from '@ai-sdk/mcp';

import { handleMcpRequest } from '@/mcp/server';

import { connectToMcp, listModelTools } from './mcp-client';
import { describeTool, type ToolInfo } from './tool-info';

/** Connects to the MCP server in this process, with no network request. */
export const connectInProcess = (): Promise<MCPClient> =>
  connectToMcp({ url: 'http://localhost/mcp', fetch: (input, init) => handleMcpRequest(new Request(input, init)) });

const ORDER = ['open_recipe', 'mix_dough', 'fold_dough', 'rest_dough', 'bake'];
const placeOf = ({ name }: ToolInfo) => (ORDER.includes(name) ? ORDER.indexOf(name) : ORDER.length);

/** The tools a model sees, in the order a baker needs them. */
export async function describeTools(): Promise<ToolInfo[]> {
  const client = await connectInProcess();
  try {
    const { tools } = await listModelTools(client);
    return tools.map(describeTool).sort((one, other) => placeOf(one) - placeOf(other));
  } finally {
    await client.close();
  }
}
