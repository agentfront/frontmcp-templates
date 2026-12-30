import { modeOf } from '@/desk/access';
import { MAIN_DESK } from '@/desk/store';
import { handleMcpRequest } from '@/mcp/server';

export const maxDuration = 60;

const NO_DESK = 'Every visitor of this site has an address of their own. Open its page to see yours, or set APPROVER_PASSWORD to have one desk here.';

/** The MCP server of a deployment with a password. */
export const GET = (request: Request) =>
  modeOf() === 'password' ? handleMcpRequest(request, MAIN_DESK) : Response.json({ message: NO_DESK }, { status: 404 });
export const POST = GET;
export const DELETE = GET;
export const OPTIONS = GET;
