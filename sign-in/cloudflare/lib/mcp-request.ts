/** One request to an MCP server and its answer, as they went over the wire. */
export interface Exchange {
  method: string;
  request: { headers: Record<string, string>; params: Record<string, unknown> };
  status: number;
  /** What a server says to somebody without a good key: where to get one. */
  challenge?: string;
  answer: { result?: Record<string, unknown>; error?: { code: number; message: string } | string; error_description?: string };
  milliseconds: number;
}

type Send = (url: string, init: RequestInit) => Promise<Response>;

const PROTOCOL = '2026-07-28';

/** Sends one MCP request, as an AI app does. */
export async function askServer(server: string, method: string, params: Record<string, unknown> = {}, accessToken?: string, send: Send = fetch): Promise<Exchange> {
  const named = typeof params.name === 'string' ? { 'Mcp-Name': params.name } : undefined;
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'MCP-Protocol-Version': PROTOCOL, 'Mcp-Method': method, ...named };
  const _meta = {
    'io.modelcontextprotocol/protocolVersion': PROTOCOL,
    'io.modelcontextprotocol/clientInfo': { name: 'frontmcp-sign-in-page', version: '1.0.0' },
    'io.modelcontextprotocol/clientCapabilities': {},
    ...(params._meta as object | undefined),
  };
  const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: { ...params, _meta } });
  const startedAt = performance.now();
  const response = await send(server, { method: 'POST', headers: { ...headers, ...(accessToken && { Authorization: `Bearer ${accessToken}` }) }, body });
  const text = await response.text();
  return {
    method,
    request: { headers, params },
    status: response.status,
    challenge: response.headers.get('www-authenticate') ?? undefined,
    answer: text ? (JSON.parse(text) as Exchange['answer']) : {},
    milliseconds: performance.now() - startedAt,
  };
}
