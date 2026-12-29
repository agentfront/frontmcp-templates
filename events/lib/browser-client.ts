import type { MCPClient } from '@ai-sdk/mcp';

import { connectToMcp } from './mcp-client';
import { serverAddress, signInPage } from './page-app';

let connection: { client: Promise<MCPClient>; accessToken: string } | undefined;

/** The page's own connection to the server, opened on first use and again after a new sign-in. */
export async function connectFromBrowser(): Promise<MCPClient> {
  const { accessToken } = await signInPage();
  if (connection?.accessToken !== accessToken) {
    const client = connectToMcp(serverAddress(), accessToken).catch((error: unknown) => {
      connection = undefined;
      throw error;
    });
    connection = { client, accessToken };
  }
  return connection.client;
}
