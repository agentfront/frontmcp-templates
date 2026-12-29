import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';

import { isFromThisSite } from '@/harbor/access';
import { harborOf } from '@/harbor/cookies';
import { openHarbor } from '@/harbor/harbor';
import { isWithinLimit } from '@/harbor/limits';
import { publish } from '@/harbor/publish';
import { HOW_TO_FIX, whatIsMissing } from '@/harbor/setup';
import { viewHarbor } from '@/harbor/view-harbor';
import { originOf } from '@/lib/origin';
import { handleServerRequest, publishSecret } from '@/mcp/server';
import { SHIP_NAMES, ships } from '@/mcp/ships';

export const maxDuration = 60;

const order = z.object({ ship: z.enum(SHIP_NAMES) });

const refuse = (status: number, message: string) => NextResponse.json({ message }, { status });

/** Lets a ship in, and tells who asked about it. The cookie says whose harbor it is. */
export async function POST(request: NextRequest) {
  if (!isFromThisSite(request)) return refuse(403, 'This request came from another site.');
  const id = await harborOf(request);
  if (!id) return refuse(401, 'Only the person in this harbor can let a ship in.');
  const harbor = openHarbor(id);
  if (!harbor) return refuse(503, HOW_TO_FIX[whatIsMissing() ?? 'store']);
  const parsed = order.safeParse(await request.json().catch(() => undefined));
  if (!parsed.success) return refuse(400, `Send the name of a ship: ${SHIP_NAMES.join(', ')}.`);
  if (!(await isWithinLimit('ships', request))) return refuse(429, 'Too many ships at once. Wait a minute.');

  const ship = ships.find(({ name }) => name === parsed.data.ship)!;
  let isIn;
  try {
    isIn = await harbor.letIn(ship, ({ name, cargo, pier }) =>
      publish(originOf(request), publishSecret(), { name: 'ship.arrived', data: { ship: name, cargo, pier }, audience: { sub: id } }, handleServerRequest),
    );
  } catch (error) {
    console.error('nobody could be told', error);
    return refuse(502, `The ${ship.name} could not come in. Try again.`);
  }
  return isIn ? NextResponse.json(await viewHarbor(id)) : refuse(409, `The ${ship.name} is at its pier already.`);
}
