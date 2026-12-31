import { createServer, type IncomingMessage } from 'node:http';

import { NextRequest } from 'next/server';

import { POST as receiveLetter } from '@/app/api/app/letters/[harbor]/route';
import { POST as signInThisPage } from '@/app/api/app/sign-in/route';
import { POST as clearHarbor } from '@/app/api/harbor/clear/route';
import { DELETE as signOut, GET as viewHarbor, POST as openHarbor } from '@/app/api/harbor/route';
import { POST as letShipIn } from '@/app/api/harbor/ships/route';
import { POST as publishEvent } from '@/app/events/publish/route';
import { GET as answerMcp } from '@/app/mcp/[[...path]]/route';
import { GET as answerOauth } from '@/app/oauth/[...path]/route';
import { askServer, followRequest, unfollowRequest, type SignedIn } from '@/lib/ai-app';
import type { OpenHarbor } from '@/lib/my-harbor';
import type { ShipName } from '@/mcp/ships';

type Answer = (request: NextRequest) => Response | Promise<Response>;

const ROUTES: Record<string, Answer> = {
  'GET /api/harbor': viewHarbor,
  'POST /api/harbor': openHarbor,
  'DELETE /api/harbor': signOut,
  'POST /api/harbor/ships': letShipIn,
  'POST /api/harbor/clear': clearHarbor,
  'POST /api/app/sign-in': signInThisPage,
  'POST /events/publish': publishEvent,
};

function findRoute(method: string, path: string): Answer {
  const letters = /^\/api\/app\/letters\/([^/]+)$/.exec(path);
  if (letters) return (request) => receiveLetter(request, { params: Promise.resolve({ harbor: letters[1]! }) });
  if (path.startsWith('/oauth/')) return answerOauth;
  if (path.startsWith('/mcp')) return answerMcp;
  return ROUTES[`${method} ${path}`] ?? (() => new Response(null, { status: 404 }));
}

async function readBody(incoming: IncomingMessage): Promise<Uint8Array<ArrayBuffer> | undefined> {
  const chunks: Buffer[] = [];
  for await (const chunk of incoming) chunks.push(chunk as Buffer);
  return chunks.length > 0 ? new Uint8Array(Buffer.concat(chunks)) : undefined;
}

/** The routes of this app behind a real address, so letters really travel. */
export async function openSite(place: number) {
  const port = Number(process.env.TEST_PORT ?? 4370) + place;
  const origin = `http://localhost:${port}`;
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

/** The next request makes a new server, with the settings and the stores of that moment. */
export const forgetServer = () => Object.assign(globalThis, { harborServer: undefined });

/** A browser of one person: it keeps cookies, and says where its requests come from. */
export class Browser {
  readonly cookies = new Map<string, string>();
  private signedIn?: SignedIn;

  constructor(private readonly site: string) {}

  async fetch(path: string, { origin = this.site, ...init }: RequestInit & { origin?: string } = {}): Promise<Response> {
    const cookie = [...this.cookies].map((pair) => pair.join('=')).join('; ');
    const headers = { origin, cookie, ...(init.headers as Record<string, string>) };
    const response = await fetch(this.site + path, { redirect: 'manual', ...init, headers });
    for (const text of response.headers.getSetCookie()) {
      const [name = '', value = ''] = text.split(';')[0]!.split(/=(.*)/);
      this.cookies.set(name, value);
    }
    return response;
  }

  post = (path: string, body: object = {}, origin?: string) => this.fetch(path, { method: 'POST', body: JSON.stringify(body), origin });

  async open(): Promise<OpenHarbor> {
    return (await this.post('/api/harbor')).json() as Promise<OpenHarbor>;
  }

  /** What the page holds after its sign-in. */
  async signIn(): Promise<SignedIn> {
    this.signedIn ??= (await (await this.post('/api/app/sign-in')).json()) as SignedIn;
    return this.signedIn;
  }

  async ask(method: string, params: Record<string, unknown> = {}) {
    const { answer } = await askServer(`${this.site}/mcp`, (await this.signIn()).accessToken, method, params);
    if (answer.error) throw new Error(answer.error.message);
    return answer.result!;
  }

  follow = async (ship: ShipName) => this.ask('events/subscribe', followRequest(ship, await this.signIn()));
  unfollow = async (ship: ShipName) => this.ask('events/unsubscribe', unfollowRequest(ship, await this.signIn()));

  async letIn(ship: ShipName): Promise<OpenHarbor> {
    const response = await this.post('/api/harbor/ships', { ship });
    if (!response.ok) throw new Error(`${response.status} ${await response.text()}`);
    return response.json() as Promise<OpenHarbor>;
  }

  /** The letters after a moment: one process sends them right after it answered. */
  async letters() {
    await new Promise((resolve) => setTimeout(resolve, 250));
    return (await this.open()).letters;
  }
}
