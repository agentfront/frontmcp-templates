import { publish } from '@/harbour/publish';
import { originOf } from '@/lib/origin';
import { handleServerRequest, publishSecret } from '@/mcp/server';

/** An arrival for nobody. It makes the server look for letters that did not arrive the first time, and send them again. */
export async function GET(request: Request) {
  const { CRON_SECRET } = process.env;
  if (!CRON_SECRET || request.headers.get('authorization') !== `Bearer ${CRON_SECRET}`) return new Response(null, { status: 401 });
  const nothing = { name: 'ship.arrived', data: { ship: 'Aurora', cargo: 'nothing', pier: 1 }, audience: { sub: 'nobody' } };
  await publish(originOf(request), publishSecret(), nothing, handleServerRequest);
  return Response.json({ ok: true });
}
