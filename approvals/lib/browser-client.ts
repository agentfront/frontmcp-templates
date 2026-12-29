import type { MCPClient } from '@ai-sdk/mcp';

import { connectToMcp } from './mcp-client';
import { openMyDesk } from './my-desk';

let browserClient: Promise<MCPClient> | undefined;

/** The page's own connection to this visitor's desk, opened on first use and shared by everything on the page. */
export function connectFromBrowser(): Promise<MCPClient> {
  browserClient ??= openMyDesk()
    .then((mcpPath) => connectToMcp(new URL(mcpPath, window.location.origin).toString()))
    .catch((error: unknown) => {
      browserClient = undefined;
      throw error;
    });
  return browserClient;
}
