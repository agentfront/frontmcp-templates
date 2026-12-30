import { randomUUID } from 'node:crypto';

import type { CallToolResult } from '@ai-sdk/mcp';

import { connectInProcess } from '@/lib/server-tools';
import { textOf } from '@/lib/tool-info';
import type { HeldSeats, SeatMap } from '@/theater/seat-map';

export interface Answer<Data> {
  isError: boolean;
  says: string;
  data?: Data;
}

const read = <Data>(result: CallToolResult): Answer<Data> => ({ isError: result.isError === true, says: textOf(result), data: result.structuredContent as Data | undefined });

/** An AI app in one hall. Two of them in the same hall are two people in one theater. */
export async function openApp(hall: string = randomUUID(), showsWidgets = true) {
  const client = await connectInProcess(hall, showsWidgets);
  const call = async <Data>(name: string, input: object) => read<Data>(await client.callTool({ name, arguments: { ...input } }));
  return {
    client,
    hall,
    show: (input: object = {}) => call<SeatMap>('show_seats', { showId: 'tempest', ...input }),
    hold: (seats: unknown, extra: object = {}) => call<HeldSeats>('hold_seats', { showId: 'tempest', seats, ...extra }),
    release: (code: string, extra: object = {}) => call<HeldSeats>('release_seats', { showId: 'tempest', code, ...extra }),
  };
}
