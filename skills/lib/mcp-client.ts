import { createMCPClient, mcpAppClientCapabilities, splitMCPAppTools, type MCPClient } from '@ai-sdk/mcp';

interface Connection {
  url: string;
  /** Skips the network: see `lib/server-tools.ts`. */
  fetch?: typeof globalThis.fetch;
}

/** Connects to the MCP server as an AI app that shows pages in its chat. */
export function connectToMcp({ url, fetch }: Connection): Promise<MCPClient> {
  return createMCPClient({
    clientName: 'frontmcp-skills-page',
    capabilities: mcpAppClientCapabilities,
    transport: { type: 'http', url, ...(fetch && { fetch }) },
  });
}

/** The tools a model may use. Tools that are only for a page stay out. */
export async function listModelTools(client: MCPClient) {
  return splitMCPAppTools(await client.listTools()).modelVisible;
}
