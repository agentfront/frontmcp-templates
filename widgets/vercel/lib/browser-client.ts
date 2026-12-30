import type { MCPClient } from '@ai-sdk/mcp';

import { connectToMcp } from './mcp-client';

/** The hall of this visit. Nobody else sits in it, and a reload opens an empty one. */
let hall: string | undefined;
export const myHall = () => (hall ??= crypto.randomUUID());

const clients = new Map<boolean, Promise<MCPClient>>();

/** The page's own connection, opened on first use and shared by everything on the page. */
export function connectFromBrowser(showsWidgets = true): Promise<MCPClient> {
  let client = clients.get(showsWidgets);
  if (!client) {
    client = connectToMcp({ url: new URL('/mcp', window.location.origin).toString(), hall: myHall(), showsWidgets });
    client.catch(() => clients.delete(showsWidgets));
    clients.set(showsWidgets, client);
  }
  return client;
}
