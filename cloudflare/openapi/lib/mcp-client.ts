import { createMCPClient, mcpAppClientCapabilities, splitMCPAppTools, type MCPClient } from '@ai-sdk/mcp';

/** Connects to the MCP server at `/mcp`. A custom `fetch` can skip the network: see `lib/server-tools.ts`. */
export function connectToMcp(origin: string, fetch?: typeof globalThis.fetch): Promise<MCPClient> {
  return createMCPClient({
    clientName: 'frontmcp-openapi-page',
    capabilities: mcpAppClientCapabilities,
    transport: { type: 'http', url: new URL('/mcp', origin).toString(), ...(fetch && { fetch }) },
  });
}

/** The tools a model may use. Tools that are only for a widget stay out. */
export async function listModelTools(client: MCPClient) {
  return splitMCPAppTools(await client.listTools()).modelVisible;
}

let browserClient: Promise<MCPClient> | undefined;

/** The page's own connection, opened on first use and shared by everything on the page. */
export function connectFromBrowser(): Promise<MCPClient> {
  browserClient ??= connectToMcp(window.location.origin).catch((error: unknown) => {
    browserClient = undefined;
    throw error;
  });
  return browserClient;
}
