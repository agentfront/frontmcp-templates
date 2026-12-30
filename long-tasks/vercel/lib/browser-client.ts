import type { MCPClient } from '@ai-sdk/mcp';

import { TELESCOPE_HEADER } from '@/observatory/telescope';

import { connectToMcp } from './mcp-client';

/** The page's own telescopes: a quick one, and one that fails once. An AI app gets the normal one. */
export type TelescopeName = 'quick' | 'shaky';

const clients = new Map<TelescopeName, Promise<MCPClient>>();

/** The page's own connections, opened on first use and shared by everything on the page. */
export function connectFromBrowser(telescope: TelescopeName = 'quick'): Promise<MCPClient> {
  let client = clients.get(telescope);
  if (!client) {
    client = connectToMcp({ url: new URL('/mcp', window.location.origin).toString(), headers: { [TELESCOPE_HEADER]: telescope } });
    client.catch(() => clients.delete(telescope));
    clients.set(telescope, client);
  }
  return client;
}
