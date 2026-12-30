import { createMCPClient, mcpAppClientCapabilities, type MCPClient } from '@ai-sdk/mcp';

/** Connects as an AI app that shows widgets. */
export const connect = (url: string, fetch?: typeof globalThis.fetch): Promise<MCPClient> =>
  createMCPClient({ capabilities: mcpAppClientCapabilities, transport: { type: 'http', url, ...(fetch && { fetch }) } });

/** The page that an AI app shows for a tool. */
export async function readWidget(client: MCPClient, toolName: string) {
  const { tools } = await client.listTools();
  const { resourceUri } = tools.find(({ name }) => name === toolName)?._meta?.ui as { resourceUri: string };
  return client.readResource({ uri: resourceUri });
}
