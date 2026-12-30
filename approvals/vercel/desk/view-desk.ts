import type { DeskView, RequestView } from '@/lib/desk-view';
import { tickets } from '@/mcp/tickets';

import { modeOf } from './access';
import { openDesk } from './refunds';
import type { RefundRequest } from './rules';
import { MAIN_DESK } from './store';

export const mcpPathOf = (desk: string) => (desk === MAIN_DESK ? '/mcp' : `/desk/${desk}/mcp`);

function describe(request: RefundRequest): RequestView {
  const { passenger = '', trip = '', whatHappened = '', priceCents = 0 } = tickets.find(({ id }) => id === request.ticketId) ?? {};
  return { ...request, passenger, trip, whatHappened, priceCents };
}

/** Everything the approver's browser needs to know about its desk. */
export async function viewDesk(id: string): Promise<DeskView> {
  const desk = openDesk(id);
  const requests = (await desk?.list()) ?? [];
  return { mode: modeOf(), hasStore: Boolean(desk), mcpPath: mcpPathOf(id), requests: requests.map(describe), now: Date.now() };
}
