import { createMCPClient, type ListToolsResult, type MCPClient } from '@ai-sdk/mcp';

/** Where the server is with Code Mode, and where the same tools are without it. */
export const PATHS = { code: '/mcp', plain: '/plain/mcp' } as const;
export type Way = keyof typeof PATHS;

/** Connects to the MCP server. A custom `fetch` can skip the network: see `lib/server-tools.ts`. */
export function connectToMcp(origin: string, way: Way = 'code', fetch?: typeof globalThis.fetch): Promise<MCPClient> {
  return createMCPClient({
    clientName: 'frontmcp-code-mode-page',
    transport: { type: 'http', url: new URL(PATHS[way], origin).toString(), ...(fetch && { fetch }) },
  });
}

/** Every tool in the list of the server, which comes in pages. */
export async function listTools(client: MCPClient): Promise<ListToolsResult['tools']> {
  const tools: ListToolsResult['tools'] = [];
  let cursor: string | undefined;
  do {
    const page = await client.listTools({ params: { cursor } });
    tools.push(...page.tools);
    cursor = page.nextCursor;
  } while (cursor);
  return tools;
}

/** The tools for the AI SDK. AI providers take no dots in a name, so `codecall.search` is `codecall_search` there. */
export async function toolsForModel(client: MCPClient) {
  const tools = client.toolsFromDefinitions({ tools: await listTools(client) });
  return Object.fromEntries(Object.entries(tools).map(([name, tool]) => [name.replaceAll('.', '_'), tool]));
}

const browserClients: Partial<Record<Way, Promise<MCPClient>>> = {};

/** The page's own connection, opened on first use and shared by everything on the page. */
export function connectFromBrowser(way: Way = 'code'): Promise<MCPClient> {
  return (browserClients[way] ??= connectToMcp(window.location.origin, way).catch((error: unknown) => {
    delete browserClients[way];
    throw error;
  }));
}
