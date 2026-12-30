import { createMCPClient, type MCPClient } from '@ai-sdk/mcp';

/** Connects to the MCP server. A custom `fetch` can skip the network: see `app/api/chat/route.ts`. */
export function connectToMcp(url: string, accessToken?: string, fetch?: typeof globalThis.fetch): Promise<MCPClient> {
  return createMCPClient({
    clientName: 'frontmcp-sign-in-page',
    transport: { type: 'http', url, ...(accessToken && { headers: { Authorization: `Bearer ${accessToken}` } }), ...(fetch && { fetch }) },
  });
}
