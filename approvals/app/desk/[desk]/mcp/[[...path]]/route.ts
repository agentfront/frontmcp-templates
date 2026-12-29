import { isVisitorDesk } from '@/desk/access';
import { handleMcpRequest } from '@/mcp/server';

export const maxDuration = 60;

/** The MCP server of one visitor. Who knows this address can ask for refunds on that desk, and can't approve any. */
export async function GET(request: Request, { params }: { params: Promise<{ desk: string }> }) {
  const { desk } = await params;
  return isVisitorDesk(desk) ? handleMcpRequest(request, desk) : Response.json({ message: 'There is no desk here.' }, { status: 404 });
}
export const POST = GET;
export const DELETE = GET;
export const OPTIONS = GET;
