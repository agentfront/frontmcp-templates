import { createHmac, randomUUID } from 'node:crypto';

interface Occurrence {
  /** The name of an event of this server. */
  name: string;
  data: Record<string, unknown>;
  /** Only the subscriptions of these people hear about it. */
  audience: { sub: string };
  /** Give your own, so the same news is never told twice when you send it again. */
  eventId?: string;
}

/** Tells an MCP server that something happened, with one signed request. Any backend that knows the secret can do this. */
export async function publish(server: string, secret: string, occurrence: Occurrence, send: (request: Request) => Promise<Response> = fetch) {
  const body = JSON.stringify({ eventId: `evt_${randomUUID()}`, ...occurrence });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
  const headers = { 'Content-Type': 'application/json', 'X-FrontMCP-Timestamp': timestamp, 'X-FrontMCP-Signature': `v1=${signature}` };
  const response = await send(new Request(`${server}/events/publish`, { method: 'POST', headers, body }));
  if (!response.ok) throw new Error(`the server did not take ${occurrence.name}: ${response.status} ${await response.text()}`);
  return (await response.json()) as { eventId: string; matched: number };
}
