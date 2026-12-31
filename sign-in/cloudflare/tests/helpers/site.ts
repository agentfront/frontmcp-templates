import { randomInt } from 'node:crypto';
import { createServer, type IncomingMessage } from 'node:http';

import { NextRequest } from 'next/server';

import { GET as answerWellKnown } from '@/app/.well-known/[...path]/route';
import { POST as tryAttack } from '@/app/api/page/attack/route';
import { POST as askAsPerson } from '@/app/api/page/mcp/[holder]/route';
import { DELETE as signOut, GET as viewPage } from '@/app/api/page/route';
import { POST as signInPage } from '@/app/api/page/sign-in/route';
import { GET as comeBack } from '@/app/api/page/signed-in/route';
import { POST as answerMcp } from '@/app/mcp/[[...path]]/route';
import { GET as answerOauth } from '@/app/oauth/[...path]/route';
import type { PageView, Person } from '@/lib/house-view';
import { askServer, type Exchange } from '@/lib/mcp-request';

type Answer = (request: NextRequest) => Response | Promise<Response>;

const ROUTES: Record<string, Answer> = {
  'GET /api/page': viewPage,
  'DELETE /api/page': signOut,
  'POST /api/page/sign-in': signInPage,
  'GET /api/page/signed-in': comeBack,
  'POST /api/page/attack': tryAttack,
};

function findRoute(method: string, path: string): Answer {
  const holder = /^\/api\/page\/mcp\/([^/]+)$/.exec(path);
  if (holder) return (request) => askAsPerson(request, { params: Promise.resolve({ holder: holder[1]! }) });
  if (path.startsWith('/oauth/')) return answerOauth;
  if (path.startsWith('/.well-known/')) return answerWellKnown;
  if (path.startsWith('/mcp')) return answerMcp;
  return ROUTES[`${method} ${path}`] ?? (() => new Response(null, { status: 404 }));
}

async function readBody(incoming: IncomingMessage): Promise<Uint8Array<ArrayBuffer> | undefined> {
  const chunks: Buffer[] = [];
  for await (const chunk of incoming) chunks.push(chunk as Buffer);
  return chunks.length > 0 ? new Uint8Array(Buffer.concat(chunks)) : undefined;
}

export const testPort = (place: number) => Number(process.env.TEST_PORT ?? 4470) + place;

/** The routes of this app behind a real address. */
export async function openSite(place: number) {
  const port = testPort(place);
  const origin = `http://localhost:${port}`;
  // The address of a site that is not deployed
  process.env.PORT = String(port);
  const server = createServer(async (incoming, outgoing) => {
    const { method = 'GET', url = '/' } = incoming;
    const headers = Object.entries(incoming.headers).map(([name, value]) => [name, String(value)] as [string, string]);
    const request = new NextRequest(origin + url, { method, headers, body: await readBody(incoming) });
    const response = await findRoute(method, request.nextUrl.pathname)(request);
    outgoing.writeHead(response.status, [...response.headers].flat()).end(Buffer.from(await response.arrayBuffer()));
  });
  await new Promise<void>((resolve) => server.listen(port, resolve));
  return { origin, openBrowser: () => new Browser(origin), close: () => server.close() };
}

/** The server is made once. A test with other settings needs a new one. */
export function forgetServer() {
  delete (globalThis as { houseServer?: unknown }).houseServer;
}

/** A browser of one person: it keeps cookies for every site, and says where its requests come from. */
export class Browser {
  private readonly jars = new Map<string, Map<string, string>>();
  /** A network of its own, so the limits of one visitor don't count all tests together. */
  private readonly network = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`;

  constructor(readonly site: string) {}

  cookiesOf(address = this.site): Map<string, string> {
    const { host } = new URL(address);
    if (!this.jars.has(host)) this.jars.set(host, new Map());
    return this.jars.get(host)!;
  }

  async fetch(path: string, { origin = this.site, ...init }: RequestInit & { origin?: string } = {}): Promise<Response> {
    const address = new URL(path, this.site).href;
    const jar = this.cookiesOf(address);
    const headers = { 'cf-connecting-ip': this.network, origin, cookie: [...jar].map((pair) => pair.join('=')).join('; '), ...(init.headers as Record<string, string>) };
    const response = await fetch(address, { redirect: 'manual', ...init, headers });
    for (const text of response.headers.getSetCookie()) {
      const [name = '', value = ''] = text.split(';')[0]!.split(/=(.*)/);
      if (value) jar.set(name, value);
      else jar.delete(name);
    }
    return response;
  }

  post = (path: string, body: object = {}, origin?: string) => this.fetch(path, { method: 'POST', body: JSON.stringify(body), origin });

  view = async () => (await this.fetch('/api/page')).json() as Promise<PageView>;
  signInAs = async (person: string) => (await this.post('/api/page/sign-in', { person })).json() as Promise<Person>;

  /** Asks the MCP server through the page. */
  ask = (holder: string, method: string, params?: Record<string, unknown>): Promise<Exchange> =>
    askServer(`/api/page/mcp/${holder}`, method, params, undefined, (url, init) => this.fetch(url, init));

  async tools(holder: string): Promise<string[]> {
    const { answer } = await this.ask(holder, 'tools/list');
    return (answer.result!.tools as { name: string }[]).map(({ name }) => name);
  }

  call = (holder: string, name: string, input: object = {}, extra: object = {}) => this.ask(holder, 'tools/call', { name, arguments: input, ...extra });
}
