import type { MCPClient } from '@ai-sdk/mcp';

import { connectToMcp } from './mcp-client';

let client: Promise<MCPClient> | undefined;

/** The page's own connection, opened on first use and shared by everything on the page. */
export function connectFromBrowser(): Promise<MCPClient> {
  client ??= connectToMcp({ url: new URL('/mcp', window.location.origin).toString() }).catch((error: unknown) => {
    client = undefined;
    throw error;
  });
  return client;
}
