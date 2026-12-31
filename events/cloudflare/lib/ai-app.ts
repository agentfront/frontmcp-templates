import type { ShipName } from '@/mcp/ships';

/** What an AI app holds after a sign-in: a token for the server, and an address of its own where signed letters arrive. */
export interface SignedIn {
  accessToken: string;
  inbox: { url: string; secret: string };
}

/** One request to an MCP server and its answer, as they went over the wire. */
export interface Exchange {
  method: string;
  request: { headers: Record<string, string>; params: Record<string, unknown> };
  status: number;
  answer: { result?: Record<string, unknown>; error?: { code: number; message: string } };
  milliseconds: number;
}

type Send = (url: string, init: RequestInit) => Promise<Response>;

const PROTOCOL = '2026-07-28';

/** Sends one MCP request, as an AI app does. */
export async function askServer(server: string, accessToken: string, method: string, params: Record<string, unknown>, send: Send = fetch): Promise<Exchange> {
  const named = typeof params.name === 'string' ? { 'Mcp-Name': params.name } : undefined;
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'MCP-Protocol-Version': PROTOCOL, 'Mcp-Method': method, ...named };
  const _meta = {
    'io.modelcontextprotocol/protocolVersion': PROTOCOL,
    'io.modelcontextprotocol/clientInfo': { name: 'frontmcp-events-page', version: '1.0.0' },
    'io.modelcontextprotocol/clientCapabilities': {},
  };
  const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: { ...params, _meta } });
  const startedAt = performance.now();
  const response = await send(server, { method: 'POST', headers: { ...headers, Authorization: `Bearer ${accessToken}` }, body });
  const answer = (await response.json()) as Exchange['answer'];
  return { method, request: { headers, params }, status: response.status, answer, milliseconds: performance.now() - startedAt };
}

const HALF_AN_HOUR = 30 * 60_000;

/** "Tell me when this ship comes in." The page asks for half an hour, and asks again when it needs more. */
export const followRequest = (ship: ShipName, { inbox }: SignedIn) => ({
  name: 'ship.arrived',
  arguments: { ship },
  delivery: { mode: 'webhook', ...inbox },
  ttlMs: HALF_AN_HOUR,
});

export const unfollowRequest = (ship: ShipName, { inbox }: SignedIn) => ({ name: 'ship.arrived', arguments: { ship }, delivery: { mode: 'webhook', url: inbox.url } });
