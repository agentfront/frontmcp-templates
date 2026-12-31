import { createMCPClient, mcpAppClientCapabilities, splitMCPAppTools, type MCPClient } from '@ai-sdk/mcp';

import { HALL_HEADER } from '@/theater/hall';

interface Connection {
  url: string;
  hall?: string;
  /** Skips the network: see `lib/server-tools.ts`. */
  fetch?: typeof globalThis.fetch;
  /** A chat that shows widgets says so when it connects. */
  showsWidgets?: boolean;
}

/** Connects to the MCP server as an AI app does. */
export function connectToMcp({ url, hall, fetch, showsWidgets = true }: Connection): Promise<MCPClient> {
  return createMCPClient({
    clientName: 'frontmcp-widgets-page',
    ...(showsWidgets && { capabilities: mcpAppClientCapabilities }),
    transport: { type: 'http', url, ...(hall && { headers: { [HALL_HEADER]: hall } }), ...(fetch && { fetch }) },
  });
}

/** The tools a model may use. Tools that are only for a page stay out. */
export async function listModelTools(client: MCPClient) {
  return splitMCPAppTools(await client.listTools()).modelVisible;
}
