import 'reflect-metadata';
// FrontMCP loads this package at run time. Without this line, a deployment is missing it
import 'ioredis';

import { App, FrontMcpInstance, type WebFetchHandler } from '@frontmcp/sdk';

import { mainSecret } from '@/house/secrets';
import { explain, signInMode, whatIsMissing } from '@/house/setup';
import { atThisSite } from '@/house/site-address';
import { whoAsks, type Claims } from '@/house/who-asks';

import { editedAt } from './edited-at';
import { signIn } from './sign-in';
import { FindFullMailboxesTool } from './tools/find-full-mailboxes';
import { GetLaundryDayTool } from './tools/get-laundry-day';
import { GetMyMailTool } from './tools/get-my-mail';

@App({
  id: 'house',
  name: 'House',
  tools: [GetMyMailTool, GetLaundryDayTool, FindFullMailboxesTool],
})
class HouseApp {}

/** Who is caretaker comes from your own list, never from the key alone. */
function rolesOf({ user }: { user?: object }) {
  const claims = { ...user } as Claims;
  return { roles: whoAsks(claims)?.isCaretaker ? ['caretaker'] : [], permissions: [], claims };
}

function build(): Promise<WebFetchHandler> {
  // FrontMCP signs the keys with it
  process.env.JWT_SECRET ||= mainSecret();
  return FrontMcpInstance.createFetchHandler({
    info: { name: 'frontmcp-sign-in', version: '1.0.0' },
    apps: [HouseApp],
    auth: signIn(),
    authorities: { claimsResolver: rolesOf },
    // A question that a tool does not know is refused, not answered without a word about it
    input: { undeclaredKeys: 'fail' },
    http: { entryPath: '/mcp' },
    // The same on your computer as on Vercel: every request stands on its own
    transport: { protocol: 'stateless-api' },
    // Rate limits count per instance. Set `redis` to count them across all instances
    storage: { memory: 'acknowledged' },
  });
}

// Next.js may load this file once for each route, and all of them need the same server
const shared = globalThis as { houseServer?: { handler: Promise<WebFetchHandler>; version: number } };
const version = editedAt();

function open(): Promise<WebFetchHandler> {
  if (shared.houseServer?.version !== version) {
    const handler = build().catch((error: unknown) => {
      shared.houseServer = undefined;
      throw error;
    });
    shared.houseServer = { handler, version };
  }
  return shared.houseServer!.handler;
}

/** Answers everything that is the server's: MCP requests and the sign-in. */
export async function handleServerRequest(request: Request): Promise<Response> {
  const missing = whatIsMissing();
  if (missing) return Response.json({ message: explain(missing) }, { status: 503 });
  let handler;
  try {
    handler = await open();
  } catch (error) {
    console.error('the server could not start', (error as Error).message);
    const message = signInMode() === 'provider' ? 'The server could not reach your sign-in provider. Check SIGN_IN_PROVIDER. The log has the reason.' : 'The server could not start. The log has the reason.';
    return Response.json({ message }, { status: 503 });
  }
  return handler(atThisSite(request));
}
