import 'reflect-metadata';

import { AsyncLocalStorage } from 'node:async_hooks';

import { App, FrontMcpInstance, type WebFetchHandler } from '@frontmcp/sdk';
import { CloudflareDurableObjectStorageAdapter } from '@frontmcp/utils';

import { serverStorage } from '@/harbor/open-store';
import { mainSecret, secretFor } from '@/harbor/secrets';
import { HOW_TO_FIX, isOnThisComputer, whatIsMissing } from '@/harbor/setup';
import { originOf } from '@/lib/origin';
import { siteAddress } from '@/lib/site-address';

import { PAGE_APP, RETURN_ADDRESSES } from './ai-apps';
import { shipArrived } from './events/ship-arrived';
import { ownInboxOnly } from './own-inbox-only';
import { signInPage } from './sign-in-page';
import { whoSignsIn, type Visitor } from './who-signs-in';
import { GetShipTool } from './tools/get-ship';
import { ListShipsTool } from './tools/list-ships';

@App({
  id: 'harbor',
  name: 'Harbor',
  tools: [ListShipsTool, GetShipTool],
  events: [shipArrived],
})
class HarborApp {}

const MINUTE = 60_000;

/** Your backend signs with `PUBLISH_SECRET`. Without one, only this app can publish. */
export const publishSecret = () => process.env.PUBLISH_SECRET || secretFor('publish').toString('hex');

/** Letters to this app itself need no check of the address first. */
const ownInboxes = (site = '') => (site.startsWith('https:') ? [`${site}/api/app/letters/`] : []);

function build(visitor: AsyncLocalStorage<Visitor>): Promise<WebFetchHandler> {
  // FrontMCP reads both from the environment. The second one encrypts what it keeps in its store
  process.env.JWT_SECRET ??= mainSecret();
  process.env.MCP_EVENTS_SECRET ??= secretFor('events').toString('hex');
  const storage = serverStorage();
  const site = siteAddress();

  return FrontMcpInstance.createFetchHandler({
    info: { name: 'frontmcp-events', version: '1.0.0' },
    apps: [HarborApp],
    plugins: isOnThisComputer() ? [ownInboxOnly(() => visitor.getStore()?.request)] : [],
    auth: {
      mode: 'local',
      // ChatGPT signs its sign-in for one server. Without this address, nothing says that it means this one
      ...(site && { local: { issuer: `${site}/mcp` } }),
      login: { render: signInPage, fields: { password: { type: 'password' } } },
      authenticate: ({ fields }, { clientId }) => whoSignsIn(visitor.getStore(), clientId, fields.password),
      tokenStorage: storage ? { adapter: new CloudflareDurableObjectStorageAdapter(storage) } : 'memory',
      dcr: {
        enabled: true,
        allowedRedirectUris: [...RETURN_ADDRESSES, PAGE_APP.redirectUri],
        clients: [{ clientId: PAGE_APP.clientId, clientName: PAGE_APP.clientName, redirectUris: [PAGE_APP.redirectUri], grantTypes: ['authorization_code'] }],
      },
    },
    events: {
      ...(storage && { store: { type: 'cloudflare-durable-object', cloudflareDurableObject: storage } }),
      subscriptions: { defaultTtlMs: 60 * MINUTE, maxPerPrincipal: 10 },
      webhook: {
        allowedCallbacks: ownInboxes(site),
        // Your own computer has no public address, so letters go to localhost there: see own-inbox-only.ts
        ...(isOnThisComputer() && { unsafeAllowLocalCallbacks: true, verification: { maxAttemptsPerHost: 1_000 } }),
      },
      publishEndpoint: { enabled: true, secret: publishSecret() },
    },
    http: { entryPath: '/mcp' },
    // The same on your computer as on Cloudflare: every request stands on its own
    transport: { protocol: 'stateless-api' },
    // Rate limits count for each running copy of the Worker
    storage: { memory: 'acknowledged' },
  });
}

interface OpenServer {
  visitor: AsyncLocalStorage<Visitor>;
  handler: Promise<WebFetchHandler>;
}

// It is not a variable of this file, so that a test can start over with other settings
const shared = globalThis as { harborServer?: OpenServer };

function open() {
  if (!shared.harborServer) {
    const visitor = new AsyncLocalStorage<Visitor>();
    const handler = build(visitor).catch((error: unknown) => {
      shared.harborServer = undefined;
      throw error;
    });
    shared.harborServer = { visitor, handler };
  }
  return shared.harborServer;
}

/** Answers everything that is the server's: MCP requests, the sign-in, and events from a backend. */
export async function handleServerRequest(request: Request, visitor: Partial<Visitor> = {}): Promise<Response> {
  const missing = whatIsMissing();
  if (missing) return Response.json({ message: HOW_TO_FIX[missing] }, { status: 503 });
  const server = open();
  const { pathname, search } = new URL(request.url);
  const handler = await server.handler;
  return server.visitor.run({ request, ...visitor }, () => handler(new Request(new URL(pathname + search, originOf(request)), request)));
}
