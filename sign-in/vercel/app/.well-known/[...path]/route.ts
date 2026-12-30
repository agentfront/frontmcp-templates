import { siteAddress } from '@/house/site-address';
import { handleServerRequest } from '@/mcp/server';

const METADATA = '/.well-known/oauth-authorization-server';

/**
 * Where an AI app reads how to sign in. Keys are made by the address of this site, so apps look for `METADATA`.
 * FrontMCP 2.0.0-rc.3 answers only at `METADATA/mcp`, with the same document.
 */
export function GET(request: Request) {
  const { pathname } = new URL(request.url);
  return handleServerRequest(pathname === METADATA ? new Request(`${siteAddress()}${METADATA}/mcp`, request) : request);
}
export const OPTIONS = GET;
