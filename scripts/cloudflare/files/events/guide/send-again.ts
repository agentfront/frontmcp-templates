import { publish } from '@/harbor/publish';
import { siteAddress } from '@/lib/site-address';
import { handleServerRequest, publishSecret } from '@/mcp/server';

/** An arrival for nobody. It makes the server look for letters that did not arrive the first time, and send them again. */
export async function sendAgain() {
  const nothing = { name: 'ship.arrived', data: { ship: 'Aurora', cargo: 'nothing', pier: 1 }, audience: { sub: 'nobody' } };
  await publish(siteAddress() ?? 'http://localhost:3000', publishSecret(), nothing, handleServerRequest);
}
