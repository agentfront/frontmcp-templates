import { createMCPClient, type MCPClient } from '@ai-sdk/mcp';

/** Connects to the MCP server. A custom `fetch` can skip the network: see `lib/server-tools.ts`. */
export function connectToMcp(url: string, fetch?: typeof globalThis.fetch): Promise<MCPClient> {
  return createMCPClient({
    clientName: 'frontmcp-approvals-page',
    transport: { type: 'http', url, ...(fetch && { fetch }) },
  });
}
