import type { MCPClient } from '@ai-sdk/mcp';

import type { Holder } from './house-view';
import { connectToMcp } from './mcp-client';
import { serverOf } from './my-house';

const connections = new Map<Holder, Promise<MCPClient>>();

/** The page's own connection to the server for one person, opened on first use. The page adds the key on its way. */
export function connectFromBrowser(holder: Holder): Promise<MCPClient> {
  const known = connections.get(holder);
  if (known) return known;
  const connection = connectToMcp(window.location.origin + serverOf(holder)).catch((error: unknown) => {
    connections.delete(holder);
    throw error;
  });
  connections.set(holder, connection);
  return connection;
}
