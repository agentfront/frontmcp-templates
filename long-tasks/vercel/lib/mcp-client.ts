import { createMCPClient, mcpAppClientCapabilities, splitMCPAppTools, type MCPClient } from '@ai-sdk/mcp';

interface Connection {
  url: string;
  headers?: Record<string, string>;
  /** Skips the network: see `lib/server-tools.ts`. */
  fetch?: typeof globalThis.fetch;
  /** A chat that shows widgets says so when it connects. */
  showsWidgets?: boolean;
}

/** Connects to the MCP server as an AI app does. */
export function connectToMcp({ url, headers, fetch, showsWidgets = true }: Connection): Promise<MCPClient> {
  return createMCPClient({
    clientName: 'frontmcp-long-tasks-page',
    ...(showsWidgets && { capabilities: mcpAppClientCapabilities }),
    transport: { type: 'http', url, ...(headers && { headers }), ...(fetch && { fetch }) },
  });
}

/** The tools a model may use. Tools that are only for a page stay out. */
export async function listModelTools(client: MCPClient) {
  return splitMCPAppTools(await client.listTools()).modelVisible;
}
